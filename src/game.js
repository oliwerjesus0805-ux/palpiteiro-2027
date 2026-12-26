import { score } from './scoring.js';
import { fail } from './util.js';

const isId = v => typeof v === 'string' && v.length > 0 && v.length <= 80;

// Formato puro (sem banco): devolve apenas os campos aceitos.
export function cleanPrediction(type, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'Palpite inválido.');
  const one = v => v === null || v === undefined ? null : isId(v) ? v : fail(400, 'Identificador inválido.');
  if (type === 'table') {
    if (!Array.isArray(input.order) || input.order.length !== 20) fail(400, 'A tabela precisa ter 20 posições.');
    const order = input.order.map(one), used = order.filter(Boolean);
    if (new Set(used).size !== used.length) fail(400, 'Um clube não pode ocupar duas posições.');
    return { order, scorer: one(input.scorer) };
  }
  const champion = one(input.champion), vice = one(input.vice);
  if (champion && champion === vice) fail(400, 'Campeão e vice precisam ser clubes diferentes.');
  return { champion, vice };
}

export async function checkEligible(env, comp, clubs, playerIds = []) {
  if (clubs.length) {
    const { results } = await env.DB.prepare(`SELECT club_id FROM participants WHERE comp_id=? AND status='active' AND club_id IN (SELECT value FROM json_each(?))`)
      .bind(comp, JSON.stringify(clubs)).all();
    const ok = new Set(results.map(r => r.club_id)), bad = clubs.filter(c => !ok.has(c));
    if (bad.length) fail(422, 'Clube não elegível nesta competição.', { clubs: bad });
  }
  for (const id of playerIds) {
    const p = await env.DB.prepare(`SELECT 1 FROM players p JOIN participants x ON x.club_id=p.club_id AND x.comp_id='brasileirao' WHERE p.id=? AND p.active=1`).bind(id).first();
    if (!p) fail(422, 'Jogador não encontrado nos elencos da Série A.');
  }
}

export async function savePrediction(env, user, compId, body) {
  const comp = await env.DB.prepare('SELECT * FROM competitions WHERE id=? AND active=1').bind(compId).first();
  if (!comp) fail(404, 'Competição não encontrada.');
  if (Date.now() >= comp.deadline) fail(423, 'Prazo encerrado. O palpite não pode mais ser alterado.');
  const data = cleanPrediction(comp.type, body?.data);
  await checkEligible(env, compId, comp.type === 'table' ? data.order.filter(Boolean) : [data.champion, data.vice].filter(Boolean), data.scorer ? [data.scorer] : []);
  const base = Number.isInteger(body.version) ? body.version : 0, now = Date.now();
  // Prazo e versão são conferidos de novo dentro da própria gravação.
  const row = await env.DB.prepare(`INSERT INTO predictions(user_id,comp_id,data,version,updated_at)
    SELECT ?1,?2,?3,?4+1,?5 WHERE EXISTS(SELECT 1 FROM competitions WHERE id=?2 AND active=1 AND deadline>?5)
    ON CONFLICT(user_id,comp_id) DO UPDATE SET data=excluded.data, version=predictions.version+1, updated_at=excluded.updated_at
    WHERE predictions.version=?4 RETURNING version,updated_at`).bind(user.id, compId, JSON.stringify(data), base, now).first();
  if (!row) {
    const cur = await env.DB.prepare('SELECT data,version FROM predictions WHERE user_id=? AND comp_id=?').bind(user.id, compId).first();
    if (cur && cur.version !== base) fail(409, 'Palpite alterado em outro aparelho.', { data: JSON.parse(cur.data), version: cur.version });
    fail(423, 'Prazo encerrado.');
  }
  return { ...row, data };
}

export async function recalc(env, compId) {
  const res = await env.DB.prepare('SELECT * FROM results WHERE comp_id=?').bind(compId).first();
  await env.DB.prepare('DELETE FROM scores WHERE comp_id=?').bind(compId).run();
  if (res) {
    const result = JSON.parse(res.data);
    const { results: preds } = await env.DB.prepare('SELECT user_id,data FROM predictions WHERE comp_id=?').bind(compId).all();
    const rows = preds.map(p => { const s = score(compId, JSON.parse(p.data), result); return [p.user_id, s.points, JSON.stringify(s.detail)]; });
    for (let i = 0; i < rows.length; i += 2000)
      await env.DB.prepare(`INSERT INTO scores(user_id,comp_id,points,detail,official)
        SELECT json_extract(value,'$[0]'),?1,json_extract(value,'$[1]'),json_extract(value,'$[2]'),?2 FROM json_each(?3)`)
        .bind(compId, res.official, JSON.stringify(rows.slice(i, i + 2000))).run();
  }
  await env.DB.prepare(`INSERT INTO score_history(user_id,day,points)
    SELECT p.user_id,?,COALESCE((SELECT SUM(points) FROM scores s WHERE s.user_id=p.user_id),0) FROM (SELECT DISTINCT user_id FROM predictions) p WHERE 1
    ON CONFLICT(user_id,day) DO UPDATE SET points=excluded.points`).bind(new Date().toISOString().slice(0, 10)).run();
}

export async function setResult(env, compId, data, { official, manual, source }) {
  const old = await env.DB.prepare('SELECT * FROM results WHERE comp_id=?').bind(compId).first();
  // Correção manual ou resultado homologado nunca é sobrescrito pela atualização automática.
  if (!manual && old && (old.manual || old.official)) return false;
  const text = JSON.stringify(data);
  if (old && old.data === text && old.official === +official && old.manual === +manual) return false;
  await env.DB.prepare(`INSERT INTO results VALUES(?,?,?,?,?,?) ON CONFLICT(comp_id) DO UPDATE SET
    data=excluded.data,official=excluded.official,manual=excluded.manual,source=excluded.source,updated_at=excluded.updated_at`)
    .bind(compId, text, +official, +manual, source, Date.now()).run();
  await recalc(env, compId);
  return true;
}

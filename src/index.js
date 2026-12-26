import { HttpError, audit, code, equal, fail, hashPassword, json, limit, normalize, randomHex, sha } from './util.js';
import { checkEligible, recalc, savePrediction, setResult } from './game.js';
import { savePlayers, sync } from './sync.js';
import { CUP_POINTS } from './scoring.js';

const DAY = 864e5, COOKIE = '__Host-sid';
const all = async st => (await st.all()).results;
const cookie = (v, age) => `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
const email = v => typeof v === 'string' && v.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? v.trim().toLowerCase() : fail(400, 'E-mail inválido.');
const nick = v => typeof v === 'string' && /^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,18}[\p{L}\p{N}]$/u.test(v.trim()) ? v.trim() : fail(400, 'Apelido: 3 a 20 letras, números, espaço, ponto, hífen ou _.');
const key = v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v) ? v : fail(400, 'Senha em formato inválido.');
const leagueName = v => typeof v === 'string' && v.trim().length >= 3 && v.trim().length <= 40 ? v.trim() : fail(400, 'Nome da liga: 3 a 40 caracteres.');

async function startSession(env, userId) {
  const token = randomHex(32);
  await env.DB.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(await sha(token), userId, Date.now() + 30 * DAY).run();
  return cookie(token, 30 * 86400);
}
async function currentUser(env, req) {
  const token = (req.headers.get('cookie') || '').match(/(?:^|; )__Host-sid=([0-9a-f]{64})/)?.[1];
  if (!token) return null;
  return env.DB.prepare(`SELECT u.id,u.email,u.nick,u.avatar_v,u.created_at,s.hash session,EXISTS(SELECT 1 FROM owner o WHERE o.user_id=u.id) admin
    FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=? AND s.expires>? AND u.disabled=0`).bind(await sha(token), Date.now()).first();
}
const publicUser = u => ({ id: u.id, email: u.email, nick: u.nick, avatar: u.avatar_v, since: u.created_at, admin: !!u.admin });

function avatarData(v) {
  const m = typeof v === 'string' && v.length <= 60000 && v.match(/^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/]+=*)$/);
  if (!m) fail(400, 'Imagem inválida ou grande demais.');
  const head = atob(m[2].slice(0, 24));
  const ok = { png: head.startsWith('\x89PNG'), jpeg: head.startsWith('\xff\xd8\xff'), webp: head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP' }[m[1]];
  return ok ? v : fail(400, 'O arquivo não é uma imagem válida.');
}

const RANK_SQL = `SELECT u.id,u.nick,u.avatar_v avatar,COALESCE(SUM(s.points),0) pts,COALESCE(SUM(CASE WHEN s.official=1 THEN s.points END),0) official,
  COALESCE(SUM(json_extract(s.detail,'$.exact')),0) exact FROM users u LEFT JOIN scores s ON s.user_id=u.id`;
async function ranking(env, leagueId) {
  const rows = await all(leagueId
    ? env.DB.prepare(`${RANK_SQL} WHERE u.disabled=0 AND u.id IN(SELECT user_id FROM league_members WHERE league_id=?) GROUP BY u.id ORDER BY pts DESC,exact DESC,u.nick LIMIT 500`).bind(leagueId)
    : env.DB.prepare(`${RANK_SQL} WHERE u.disabled=0 AND EXISTS(SELECT 1 FROM predictions p WHERE p.user_id=u.id) GROUP BY u.id ORDER BY pts DESC,exact DESC,u.nick LIMIT 200`));
  rows.forEach((r, i) => { const p = rows[i - 1]; r.pos = p && p.pts === r.pts && p.exact === r.exact ? p.pos : i + 1; });
  return rows;
}

async function profile(env, id, viewer) {
  const u = await env.DB.prepare('SELECT id,nick,avatar_v avatar,created_at since FROM users WHERE id=? AND disabled=0').bind(id).first();
  if (!u) fail(404, 'Jogador não encontrado.');
  const [preds, scores, history, results, made] = await Promise.all([
    all(env.DB.prepare('SELECT p.comp_id,p.data,p.updated_at,c.deadline FROM predictions p JOIN competitions c ON c.id=p.comp_id WHERE p.user_id=?').bind(id)),
    all(env.DB.prepare('SELECT comp_id,points,detail,official FROM scores WHERE user_id=?').bind(id)),
    all(env.DB.prepare('SELECT day,points FROM score_history WHERE user_id=? ORDER BY day DESC LIMIT 90').bind(id)),
    all(env.DB.prepare('SELECT comp_id,data,official FROM results')),
    env.DB.prepare('SELECT COUNT(*) n FROM leagues WHERE owner_id=?').bind(id).first()]);
  const mine = viewer.id === id, now = Date.now(), predictions = {}, score = {};
  for (const p of preds) predictions[p.comp_id] = mine || now >= p.deadline ? { data: JSON.parse(p.data), at: p.updated_at } : { hidden: true };
  for (const s of scores) score[s.comp_id] = { points: s.points, official: !!s.official, detail: JSON.parse(s.detail) };
  const names = Object.keys(predictions).filter(c => !predictions[c].hidden), scorer = predictions.brasileirao?.data?.scorer;
  const player = scorer ? await env.DB.prepare('SELECT id,name,club_id club FROM players WHERE id=?').bind(scorer).first() : null;
  const b = score.brasileirao?.official ? score.brasileirao.detail : {}, cup = c => !!(score[c]?.official && score[c].detail.final);
  const achievements = {
    estreia: preds.length > 0, cartela: preds.length === 5, liga: made.n > 0,
    mosca: (b.exact || 0) >= 10, campeao: !!b.champion, g4: !!b.g4, z4: !!b.z4, artilheiro: !!b.scorer,
    ...Object.fromEntries(Object.keys(CUP_POINTS).map(c => [c, cup(c)])) };
  return { user: u, mine, predictions, score, player, history: history.reverse(), achievements, visible: names, results: Object.fromEntries(results.map(r => [r.comp_id, { ...JSON.parse(r.data), official: !!r.official }])) };
}

const routes = {
  // Público
  'GET /bootstrap': async ({ env }) => {
    const [competitions, clubs, participants, results, caches, signup] = await Promise.all([
      all(env.DB.prepare('SELECT id,name,type,season,deadline,starts,ends,slots,verified,note,source_url source,checked_at checked FROM competitions WHERE active=1 ORDER BY ord')),
      all(env.DB.prepare('SELECT id,name,abbr,place,c1,c2,c3,kit,crest FROM clubs')),
      all(env.DB.prepare('SELECT comp_id comp,club_id club,status,stage,origin FROM participants')),
      all(env.DB.prepare('SELECT comp_id comp,data,official,source,updated_at at FROM results')),
      all(env.DB.prepare('SELECT k,data,updated_at at FROM cache')),
      env.DB.prepare("SELECT v FROM settings WHERE k='signup'").first()]);
    return { now: Date.now(), signup: signup.v, competitions, clubs, participants, results: results.map(r => ({ ...r, data: JSON.parse(r.data) })), live: Object.fromEntries(caches.map(c => [c.k, { ...JSON.parse(c.data), at: c.at }])) };
  },
  'GET /avatar/:id': async ({ env, p }) => {
    const u = await env.DB.prepare('SELECT avatar FROM users WHERE id=?').bind(p.id).first();
    if (!u?.avatar) fail(404, 'Sem avatar.');
    const [head, b64] = u.avatar.split(',');
    return new Response(Uint8Array.from(atob(b64), c => c.charCodeAt(0)), { headers: { 'content-type': head.slice(5, head.indexOf(';')), 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" } });
  },
  'POST /register': async ({ env, body, ip }) => {
    await limit(env, 'reg:' + ip, 20, 3600);
    const e = email(body.email), n = nick(body.nick), k = key(body.key);
    const mode = await env.DB.prepare("SELECT v FROM settings WHERE k='signup'").first();
    if (mode.v === 'closed') fail(403, 'Cadastros encerrados.');
    if (await env.DB.prepare('SELECT 1 FROM users WHERE email=?').bind(e).first()) fail(409, 'E-mail já cadastrado.');
    if (await env.DB.prepare('SELECT 1 FROM users WHERE nick=?').bind(n).first()) fail(409, 'Apelido já em uso.');
    if (mode.v === 'invite') {
      const ok = await env.DB.prepare('UPDATE invites SET uses=uses+1 WHERE code=? AND revoked=0 AND uses<max_uses AND expires>? RETURNING code').bind(String(body.invite || '').toUpperCase(), Date.now()).first();
      if (!ok) fail(403, 'Convite inválido ou esgotado.');
    }
    const id = crypto.randomUUID(), salt = randomHex(16);
    const r = await env.DB.prepare('INSERT OR IGNORE INTO users(id,email,nick,salt,pass,created_at) VALUES(?,?,?,?,?,?)').bind(id, e, n, salt, await hashPassword(env, k, salt), Date.now()).run();
    if (!r.meta.changes) fail(409, 'E-mail ou apelido já em uso.');
    return json({ ok: true }, 201, { 'set-cookie': await startSession(env, id) });
  },
  'POST /login': async ({ env, body, ip }) => {
    const e = email(body.email), k = key(body.key);
    await limit(env, 'login:' + ip, 20, 900); await limit(env, 'login:' + await sha(e), 10, 900);
    const u = await env.DB.prepare('SELECT id,salt,pass,disabled FROM users WHERE email=?').bind(e).first();
    const h = await hashPassword(env, k, u?.salt || 'inexistente');
    if (!u || !equal(h, u.pass) || u.disabled) fail(401, 'E-mail ou senha incorretos.');
    return json({ ok: true }, 200, { 'set-cookie': await startSession(env, u.id) });
  },
  'POST /reset': async ({ env, body, ip }) => {
    const e = email(body.email), k = key(body.key);
    await limit(env, 'reset:' + ip, 10, 3600); await limit(env, 'reset:' + await sha(e), 5, 3600);
    const u = await env.DB.prepare('SELECT id,reset_hash FROM users WHERE email=? AND reset_until>?').bind(e, Date.now()).first();
    if (!u?.reset_hash || !equal(u.reset_hash, await sha(String(body.code || '').trim().toUpperCase()))) fail(403, 'Código inválido ou vencido.');
    const salt = randomHex(16);
    await env.DB.batch([env.DB.prepare('UPDATE users SET salt=?,pass=?,reset_hash=NULL,reset_until=NULL WHERE id=?').bind(salt, await hashPassword(env, k, salt), u.id), env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(u.id)]);
    return json({ ok: true }, 200, { 'set-cookie': await startSession(env, u.id) });
  },
  'GET /me': async ({ env, user }) => {
    if (!user) return { user: null };
    const preds = await all(env.DB.prepare('SELECT p.comp_id comp,p.data,p.version,p.updated_at at FROM predictions p WHERE p.user_id=?').bind(user.id));
    const predictions = Object.fromEntries(preds.map(p => [p.comp, { data: JSON.parse(p.data), version: p.version, at: p.at }]));
    const s = predictions.brasileirao?.data.scorer;
    return { user: publicUser(user), predictions, player: s ? await env.DB.prepare('SELECT id,name,club_id club,position FROM players WHERE id=?').bind(s).first() : null };
  },
  'POST /logout': async ({ env, user }) => {
    if (user) await env.DB.prepare('DELETE FROM sessions WHERE hash=?').bind(user.session).run();
    return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
  },

  // Jogador
  'PATCH /me': async ({ env, user, body }) => {
    if (body.nick !== undefined) {
      const n = nick(body.nick);
      if (await env.DB.prepare('SELECT 1 FROM users WHERE nick=? AND id<>?').bind(n, user.id).first()) fail(409, 'Apelido já em uso.');
      await env.DB.prepare('UPDATE users SET nick=? WHERE id=?').bind(n, user.id).run();
    }
    if (body.avatar !== undefined) await env.DB.prepare('UPDATE users SET avatar=?,avatar_v=? WHERE id=?').bind(body.avatar === null ? null : avatarData(body.avatar), body.avatar === null ? 0 : Date.now(), user.id).run();
    return { ok: true };
  },
  'POST /password': async ({ env, user, body }) => {
    await limit(env, 'pw:' + user.id, 5, 900);
    const u = await env.DB.prepare('SELECT salt,pass FROM users WHERE id=?').bind(user.id).first();
    if (!equal(u.pass, await hashPassword(env, key(body.current), u.salt))) fail(403, 'Senha atual incorreta.');
    const salt = randomHex(16);
    await env.DB.batch([env.DB.prepare('UPDATE users SET salt=?,pass=? WHERE id=?').bind(salt, await hashPassword(env, key(body.key), salt), user.id), env.DB.prepare('DELETE FROM sessions WHERE user_id=? AND hash<>?').bind(user.id, user.session)]);
    return { ok: true };
  },
  'GET /players': async ({ env, url }) => {
    const q = normalize((url.searchParams.get('q') || '').slice(0, 40)), club = (url.searchParams.get('club') || '').slice(0, 80);
    const [players, n] = await Promise.all([
      all(env.DB.prepare(`SELECT p.id,p.name,p.club_id club,p.position FROM players p JOIN participants x ON x.club_id=p.club_id AND x.comp_id='brasileirao'
        WHERE p.active=1 AND instr(p.search,?1)>0 AND (?2='' OR p.club_id=?2) ORDER BY CASE WHEN p.position LIKE '%Forward%' OR p.position LIKE 'Offence' OR p.position='Atacante' THEN 0 ELSE 1 END,p.name LIMIT 30`).bind(q, club)),
      env.DB.prepare('SELECT COUNT(*) n,MAX(updated_at) at FROM players WHERE active=1').first()]);
    return { players, total: n.n, at: n.at };
  },
  'PUT /predictions/:comp': async ({ env, user, p, body }) => { await limit(env, 'pred:' + user.id, 120, 60); return savePrediction(env, user, p.comp, body); },
  'GET /ranking': async ({ env }) => ({ rows: await ranking(env), at: Date.now() }),
  'GET /users/:id': async ({ env, user, p }) => profile(env, p.id, user),
  'GET /leagues': async ({ env, user }) => ({ leagues: await all(env.DB.prepare(`SELECT l.id,l.name,l.code,l.owner_id=?1 mine,(SELECT COUNT(*) FROM league_members WHERE league_id=l.id) members FROM leagues l JOIN league_members m ON m.league_id=l.id WHERE m.user_id=?1 ORDER BY m.joined_at`).bind(user.id)) }),
  'POST /leagues': async ({ env, user, body }) => {
    await limit(env, 'lg:' + user.id, 10, 3600);
    const id = crypto.randomUUID(), c = code(8), n = leagueName(body.name);
    await env.DB.batch([env.DB.prepare('INSERT INTO leagues VALUES(?,?,?,?,?)').bind(id, n, c, user.id, Date.now()), env.DB.prepare('INSERT INTO league_members VALUES(?,?,?)').bind(id, user.id, Date.now())]);
    return json({ id, code: c }, 201);
  },
  'POST /leagues/join': async ({ env, user, body }) => {
    await limit(env, 'join:' + user.id, 15, 900);
    const l = await env.DB.prepare('SELECT id,name FROM leagues WHERE code=?').bind(String(body.code || '').trim().toUpperCase()).first();
    if (!l) fail(404, 'Código de liga não encontrado.');
    const r = await env.DB.prepare('INSERT OR IGNORE INTO league_members SELECT ?1,?2,?3 WHERE (SELECT COUNT(*) FROM league_members WHERE league_id=?1)<500').bind(l.id, user.id, Date.now()).run();
    if (!r.meta.changes && !await member(env, l.id, user.id)) fail(409, 'Liga cheia.');
    return l;
  },
  'GET /leagues/:id': async ({ env, user, p }) => {
    if (!await member(env, p.id, user.id)) fail(404, 'Liga não encontrada.');
    const l = await env.DB.prepare('SELECT id,name,code,owner_id owner FROM leagues WHERE id=?').bind(p.id).first();
    return { league: l, rows: await ranking(env, p.id), at: Date.now() };
  },
  'POST /leagues/:id/rotate': async ({ env, user, p }) => {
    const c = code(8), r = await env.DB.prepare('UPDATE leagues SET code=? WHERE id=? AND owner_id=?').bind(c, p.id, user.id).run();
    return r.meta.changes ? { code: c } : fail(403, 'Só quem criou a liga pode trocar o código.');
  },
  'DELETE /leagues/:id/members/:uid': async ({ env, user, p }) => {
    const l = await env.DB.prepare('SELECT owner_id FROM leagues WHERE id=?').bind(p.id).first();
    if (!l || !await member(env, p.id, user.id)) fail(404, 'Liga não encontrada.');
    if (p.uid !== user.id && l.owner_id !== user.id) fail(403, 'Sem permissão.');
    if (p.uid === l.owner_id) {
      const next = await env.DB.prepare('SELECT user_id FROM league_members WHERE league_id=? AND user_id<>? ORDER BY joined_at LIMIT 1').bind(p.id, l.owner_id).first();
      await env.DB.prepare(next ? 'UPDATE leagues SET owner_id=?2 WHERE id=?1' : 'DELETE FROM leagues WHERE id=?1').bind(...(next ? [p.id, next.user_id] : [p.id])).run();
    }
    await env.DB.prepare('DELETE FROM league_members WHERE league_id=? AND user_id=?').bind(p.id, p.uid).run();
    return { ok: true };
  },

  // Proprietário. A única entrada é este resgate: exige o segredo do servidor e só funciona uma vez.
  'POST /owner/claim': async ({ env, user, body, ip }) => {
    await limit(env, 'claim:' + ip, 5, 3600);
    if (!env.ADMIN_SETUP_TOKEN || env.ADMIN_SETUP_TOKEN.length < 32) fail(503, 'Servidor sem ADMIN_SETUP_TOKEN configurado.');
    if (!equal(await sha(String(body.token || '')), await sha(env.ADMIN_SETUP_TOKEN))) fail(403, 'Token incorreto.');
    const r = await env.DB.prepare('INSERT OR IGNORE INTO owner VALUES(1,?)').bind(user.id).run();
    if (!r.meta.changes) fail(409, 'O proprietário já foi definido.');
    await audit(env, user.id, 'definir proprietário', user.id).run();
    return { ok: true };
  },
  'GET /admin/overview': async ({ env }) => {
    const [competitions, invites, users, log, trail, signup, leagues] = await Promise.all([
      all(env.DB.prepare('SELECT c.*,(SELECT COUNT(*) FROM predictions p WHERE p.comp_id=c.id) preds FROM competitions c ORDER BY ord')), all(env.DB.prepare('SELECT * FROM invites ORDER BY created_at DESC LIMIT 100')),
      all(env.DB.prepare('SELECT id,nick,email,disabled,created_at FROM users ORDER BY created_at DESC LIMIT 200')), all(env.DB.prepare('SELECT * FROM sync_log ORDER BY id DESC LIMIT 30')),
      all(env.DB.prepare('SELECT a.*,u.nick FROM audit a LEFT JOIN users u ON u.id=a.actor ORDER BY a.id DESC LIMIT 100')), env.DB.prepare("SELECT v FROM settings WHERE k='signup'").first(),
      all(env.DB.prepare('SELECT l.id,l.name,l.code,u.nick,(SELECT COUNT(*) FROM league_members WHERE league_id=l.id) members FROM leagues l JOIN users u ON u.id=l.owner_id ORDER BY l.created_at DESC LIMIT 100'))]);
    return { competitions, invites, users, sync: log, audit: trail, signup: signup.v, leagues, keys: { FOOTBALL_DATA_TOKEN: !!env.FOOTBALL_DATA_TOKEN, API_FOOTBALL_KEY: !!env.API_FOOTBALL_KEY } };
  },
  'PUT /admin/competitions/:id': async ({ env, user, p, body }) => {
    const old = await env.DB.prepare('SELECT deadline,active,note,verified FROM competitions WHERE id=?').bind(p.id).first();
    if (!old) fail(404, 'Competição não encontrada.');
    const n = { deadline: body.deadline ?? old.deadline, active: +(body.active ?? old.active), note: body.note === undefined ? old.note : String(body.note).slice(0, 400), verified: +(body.verified ?? old.verified) };
    if (!Number.isSafeInteger(n.deadline) || n.deadline < Date.UTC(2026, 0) || n.deadline > Date.UTC(2028, 0)) fail(400, 'Prazo inválido.');
    // Depois do prazo os palpites ficam visíveis; reabrir exige confirmação explícita.
    if (old.deadline <= Date.now() && n.deadline > Date.now() && body.confirm !== true) fail(409, 'O prazo já venceu e os palpites foram revelados. Confirme para reabrir.', { confirm: true });
    await env.DB.batch([env.DB.prepare('UPDATE competitions SET deadline=?,active=?,note=?,verified=? WHERE id=?').bind(n.deadline, n.active, n.note, n.verified, p.id), audit(env, user.id, 'editar competição', p.id, { antes: old, depois: n })]);
    return { ok: true };
  },
  'POST /admin/participants': async ({ env, user, body }) => {
    const comp = await env.DB.prepare('SELECT id,slots FROM competitions WHERE id=?').bind(String(body.comp)).first();
    if (!comp) fail(404, 'Competição não encontrada.');
    const st = [];
    let club = body.club;
    if (body.newClub) {
      const c = body.newClub, name = String(c.name || '').trim(), place = String(c.place || '').trim().slice(0, 30);
      if (name.length < 2 || name.length > 60 || !place) fail(400, 'Informe nome e UF ou país.');
      club = normalize(name + ' ' + place).replace(/ /g, '-');
      st.push(env.DB.prepare('INSERT OR IGNORE INTO clubs(id,name,abbr,place) VALUES(?,?,?,?)').bind(club, name, normalize(name).replace(/ /g, '').slice(0, 3).toUpperCase(), place));
    } else if (!await env.DB.prepare('SELECT 1 FROM clubs WHERE id=?').bind(String(club)).first()) fail(404, 'Clube não encontrado.');
    const old = await env.DB.prepare('SELECT status,stage FROM participants WHERE comp_id=? AND club_id=?').bind(comp.id, club).first();
    if (body.status === 'remove') {
      if (await env.DB.prepare('SELECT 1 FROM predictions WHERE comp_id=? AND instr(data,?)>0').bind(comp.id, `"${club}"`).first()) fail(409, 'Há palpites com este clube. Marque como eliminado em vez de remover.');
      st.push(env.DB.prepare('DELETE FROM participants WHERE comp_id=? AND club_id=?').bind(comp.id, club));
    } else {
      if (!['active', 'eliminated', 'transferred'].includes(body.status)) fail(400, 'Situação inválida.');
      const count = await env.DB.prepare('SELECT COUNT(*) n FROM participants WHERE comp_id=?').bind(comp.id).first();
      if (!old && count.n >= comp.slots) fail(409, `A competição já tem ${comp.slots} participantes.`);
      st.push(env.DB.prepare('INSERT INTO participants(comp_id,club_id,status,stage,origin) VALUES(?,?,?,?,?) ON CONFLICT DO UPDATE SET status=excluded.status,stage=COALESCE(excluded.stage,stage)').bind(comp.id, club, body.status, body.stage ? String(body.stage).slice(0, 60) : null, 'manual'));
    }
    st.push(audit(env, user.id, 'participante', `${comp.id}/${club}`, { antes: old, depois: body.status }));
    await env.DB.batch(st);
    return { ok: true, club };
  },
  'PUT /admin/results/:id': async ({ env, user, p, body }) => {
    const comp = await env.DB.prepare('SELECT * FROM competitions WHERE id=?').bind(p.id).first();
    if (!comp) fail(404, 'Competição não encontrada.');
    const old = await env.DB.prepare('SELECT data,official,manual FROM results WHERE comp_id=?').bind(p.id).first();
    if (body.clear) {
      await env.DB.prepare('DELETE FROM results WHERE comp_id=?').bind(p.id).run(); await recalc(env, p.id);
      await audit(env, user.id, 'limpar resultado', p.id, { antes: old }).run();
      return { ok: true };
    }
    const d = body.data || {}, official = body.official === true; let data;
    if (comp.type === 'table') {
      const table = Array.isArray(d.table) ? d.table : [], scorers = Array.isArray(d.scorers) ? d.scorers : [];
      if (table.length !== 20 || new Set(table).size !== 20) fail(400, 'Informe os 20 clubes sem repetição.');
      if (official && !scorers.length) fail(400, 'Informe o artilheiro para homologar.');
      if (scorers.length > 6) fail(400, 'Artilheiros demais.');
      data = { table, scorers };
    } else {
      if (!d.champion || !d.vice || d.champion === d.vice) fail(400, 'Informe campeão e vice diferentes.');
      data = { champion: d.champion, vice: d.vice };
    }
    const ids = comp.type === 'table' ? data.table : [data.champion, data.vice];
    const known = await env.DB.prepare('SELECT COUNT(*) n FROM participants WHERE comp_id=? AND club_id IN(SELECT value FROM json_each(?))').bind(p.id, JSON.stringify(ids)).first();
    if (known.n !== ids.length) fail(422, 'Há clube que não participa desta competição.');
    if (data.scorers) await checkEligible(env, p.id, [], data.scorers);
    await setResult(env, p.id, data, { official, manual: true, source: official ? 'Resultado homologado' : 'Correção manual' });
    await audit(env, user.id, official ? 'homologar resultado' : 'corrigir resultado', p.id, { antes: old, depois: data }).run();
    return { ok: true };
  },
  'POST /admin/players': async ({ env, user, body }) => {
    const name = String(body.name || '').trim(), club = String(body.club || '');
    if (name.length < 2 || name.length > 60) fail(400, 'Nome inválido.');
    await checkEligible(env, 'brasileirao', [club]);
    const id = 'man-' + normalize(name + ' ' + club).replace(/ /g, '-');
    await savePlayers(env, [{ id, name, club, position: body.position ? String(body.position).slice(0, 30) : null }], 'manual');
    await audit(env, user.id, 'cadastrar jogador', id).run();
    return { id };
  },
  'POST /admin/invites': async ({ env, user, body }) => {
    const c = code(10), uses = Math.min(Math.max(parseInt(body.uses) || 1, 1), 1000), days = Math.min(Math.max(parseInt(body.days) || 7, 1), 365);
    await env.DB.batch([env.DB.prepare('INSERT INTO invites(code,max_uses,expires,created_at) VALUES(?,?,?,?)').bind(c, uses, Date.now() + days * DAY, Date.now()), audit(env, user.id, 'criar convite', c, { uses, days })]);
    return json({ code: c }, 201);
  },
  'DELETE /admin/invites/:code': async ({ env, user, p }) => { await env.DB.batch([env.DB.prepare('UPDATE invites SET revoked=1 WHERE code=?').bind(p.code), audit(env, user.id, 'revogar convite', p.code)]); return { ok: true }; },
  'PUT /admin/signup': async ({ env, user, body }) => {
    if (!['open', 'invite', 'closed'].includes(body.mode)) fail(400, 'Modo inválido.');
    await env.DB.batch([env.DB.prepare("UPDATE settings SET v=? WHERE k='signup'").bind(body.mode), audit(env, user.id, 'modo de cadastro', body.mode)]);
    return { ok: true };
  },
  'POST /admin/leagues/:id/rotate': async ({ env, user, p }) => { const c = code(8); await env.DB.batch([env.DB.prepare('UPDATE leagues SET code=? WHERE id=?').bind(c, p.id), audit(env, user.id, 'trocar código de liga', p.id)]); return { code: c }; },
  'POST /admin/users/:id/reset': async ({ env, user, p }) => {
    const c = code(12);
    await env.DB.batch([env.DB.prepare('UPDATE users SET reset_hash=?,reset_until=? WHERE id=?').bind(await sha(c), Date.now() + DAY, p.id), audit(env, user.id, 'gerar código de senha', p.id)]);
    return { code: c };
  },
  'PUT /admin/users/:id': async ({ env, user, p, body }) => {
    if (p.id === user.id) fail(400, 'Você não pode bloquear a própria conta.');
    await env.DB.batch([env.DB.prepare('UPDATE users SET disabled=? WHERE id=?').bind(body.disabled ? 1 : 0, p.id), env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(p.id), audit(env, user.id, body.disabled ? 'bloquear jogador' : 'desbloquear jogador', p.id)]);
    return { ok: true };
  },
  'POST /admin/sync': async ({ env, user, body }) => {
    await limit(env, 'sync', 6, 600);
    const log = await sync(env, { full: true, only: body.only || undefined });
    await audit(env, user.id, 'atualizar dados', body.only || 'tudo', log).run();
    return { log };
  }
};
const member = (env, league, user) => env.DB.prepare('SELECT 1 FROM league_members WHERE league_id=? AND user_id=?').bind(league, user).first();

const OPEN = new Set(['GET /bootstrap', 'GET /avatar/:id', 'POST /register', 'POST /login', 'POST /reset', 'GET /me', 'POST /logout']);
const table = Object.entries(routes).map(([k, fn]) => {
  const [method, path] = k.split(' ');
  return { k, method, fn, re: new RegExp('^/api' + path.replace(/:(\w+)/g, '(?<$1>[\\w-]{1,80})') + '$') };
}).sort((a, b) => a.k.includes(':') - b.k.includes(':'));

async function handle(req, env) {
  const url = new URL(req.url);
  const hit = table.find(r => r.method === req.method && r.re.test(url.pathname));
  if (!hit) fail(404, 'Rota não encontrada.');
  let body = {};
  if (req.method !== 'GET') {
    if (req.headers.get('origin') !== url.origin) fail(403, 'Origem não permitida.');
    if (!(req.headers.get('content-type') || '').startsWith('application/json')) fail(415, 'Envie JSON.');
    const text = await req.text();
    if (text.length > 80000) fail(413, 'Conteúdo grande demais.');
    try { body = text ? JSON.parse(text) : {}; } catch { fail(400, 'JSON inválido.'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'JSON inválido.');
  }
  const user = await currentUser(env, req);
  if (!OPEN.has(hit.k) && !user) fail(401, 'Entre na sua conta.');
  if (hit.k.includes(' /admin/') && !user.admin) fail(403, 'Área exclusiva do proprietário.');
  const ip = await sha((req.headers.get('cf-connecting-ip') || 'local') + (env.AUTH_PEPPER || ''));
  const out = await hit.fn({ env, user, body, url, ip, p: { ...url.pathname.match(hit.re).groups } });
  return out instanceof Response ? out : json(out);
}

export default {
  async fetch(req, env) {
    try { return await handle(req, env); }
    catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.status);
      console.error(e);
      return json({ error: 'Erro interno. Tente novamente.' }, 500);
    }
  },
  async scheduled(event, env, ctx) {
    // Elencos e escudos uma vez por dia; tabela e jogos a cada 3 horas.
    ctx.waitUntil(sync(env, { full: new Date(event.scheduledTime).getUTCHours() === 6 }));
  }
};

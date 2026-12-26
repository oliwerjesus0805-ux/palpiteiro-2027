import { setResult } from './game.js';
import { normalize } from './util.js';

const SEASON = 2027;
const APIF = { paulistao: 475, 'copa-do-brasil': 73, libertadores: 13, 'sul-americana': 11 };
// Grafias usadas pelas APIs que diferem do nome cadastrado.
const ALIAS = { 'ca mineiro': 'atletico-mg', 'atletico mineiro': 'atletico-mg', 'atletico mg': 'atletico-mg', 'ca paranaense': 'athletico-pr', 'athletico paranaense': 'athletico-pr',
  'atletico paranaense': 'athletico-pr', 'rb bragantino': 'bragantino', 'bragantino sp': 'bragantino', 'red bull bragantino': 'bragantino', 'vasco da gama': 'vasco', 'cr vasco da gama': 'vasco',
  'novorizontino': 'novorizontino', 'gremio novorizontino': 'novorizontino', 'mirassol fc': 'mirassol', 'coritiba fbc': 'coritiba', 'botafogo sp': 'botafogo-sp', 'sao bernardo': 'sao-bernardo',
  'botafogo': 'botafogo-rj', 'botafogo rj': 'botafogo-rj', 'santos': 'santos', 'fluminense': 'fluminense', 'vitoria': 'vitoria', 'atletico goianiense': 'atletico-go', 'america mineiro': 'america-mg',
  'atletico nacional': 'atletico-nacional-col', 'club nacional': 'nacional-uru', 'nacional asuncion': 'nacional-par', 'ldu quito': 'ldu-quito-ecu', 'ldu de quito': 'ldu-quito-ecu', 'santa fe': 'independiente-santa-fe-col' };
const NOISE = /\b(fc|ec|sc|cr|se|fbpa|fbc|ca|ac|cd|cf|club|clube|esporte|futebol|sport club|de|do|da)\b/g;
const slim = s => normalize(s).replace(NOISE, ' ').replace(/ +/g, ' ').trim();

export function matcher(clubs) {
  const map = new Map(), add = (k, id) => map.set(k, map.has(k) && map.get(k) !== id ? null : id);
  for (const c of clubs) { add(normalize(c.name), c.id); add(normalize(c.name + ' ' + c.place), c.id); if (slim(c.name) !== normalize(c.name)) add(slim(c.name), c.id); }
  const ids = new Set(clubs.map(c => c.id));
  return (...names) => {
    for (const n of names.filter(Boolean)) {
      const a = ALIAS[normalize(n)] || ALIAS[slim(n)];
      const hit = (a && ids.has(a) && a) || map.get(normalize(n)) || map.get(slim(n));
      if (hit) return hit;
    }
    return null;
  };
}

async function api(url, headers) {
  for (let i = 0; ; i++) {
    let r;
    try { r = await fetch(url, { headers, signal: AbortSignal.timeout(12000) }); }
    catch (e) { if (i < 1) continue; throw new Error('sem resposta da API'); }
    if (r.ok) return r.json();
    if (r.status >= 500 && i < 1) continue;
    throw new Error(`HTTP ${r.status}${r.status === 429 ? ' (limite da API)' : r.status === 403 || r.status === 401 ? ' (credencial ou plano sem acesso)' : ''}`);
  }
}
const cache = (env, k, data) => env.DB.prepare('INSERT INTO cache VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at').bind(k, JSON.stringify(data), Date.now()).run();
const compClubs = async (env, comp) => (await env.DB.prepare('SELECT c.id,c.name,c.place FROM clubs c JOIN participants p ON p.club_id=c.id WHERE p.comp_id=?').bind(comp).all()).results;
const saveCrests = (env, list) => list.length && env.DB.prepare(`UPDATE clubs SET crest=(SELECT json_extract(value,'$[1]') FROM json_each(?1) WHERE json_extract(value,'$[0]')=clubs.id)
  WHERE id IN (SELECT json_extract(value,'$[0]') FROM json_each(?1))`).bind(JSON.stringify(list)).run();

export async function savePlayers(env, rows, source) {
  await env.DB.prepare(`INSERT INTO players(id,name,search,club_id,position,source,active,updated_at)
    SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]'),json_extract(value,'$[3]'),json_extract(value,'$[4]'),?2,1,?3 FROM json_each(?1) WHERE 1
    ON CONFLICT(id) DO UPDATE SET name=excluded.name,search=excluded.search,club_id=excluded.club_id,position=excluded.position,active=1,updated_at=excluded.updated_at
    WHERE name<>excluded.name OR club_id<>excluded.club_id OR active=0 OR position IS NOT excluded.position`)
    .bind(JSON.stringify(rows.map(p => [p.id, p.name, normalize(p.name), p.club, p.position || null])), source, Date.now()).run();
}

async function brasileirao(env, full) {
  if (!env.FOOTBALL_DATA_TOKEN) throw new Error('falta FOOTBALL_DATA_TOKEN');
  const h = { 'X-Auth-Token': env.FOOTBALL_DATA_TOKEN }, base = 'https://api.football-data.org/v4/competitions/BSA/';
  const match = matcher(await compClubs(env, 'brasileirao')), unknown = new Set(), notes = [];
  const find = t => match(t.shortName, t.name) || (unknown.add(t.name), null);
  if (full) {
    const { teams = [] } = await api(`${base}teams?season=${SEASON}`, h);
    const players = [], crests = [], seen = [];
    for (const t of teams) {
      const club = find(t); if (!club) continue;
      if (/^https:\/\/crests\.football-data\.org\//.test(t.crest || '')) crests.push([club, t.crest]);
      if (t.squad?.length) seen.push(club);
      for (const p of t.squad || []) players.push({ id: 'fd-' + p.id, name: p.name, club, position: p.position });
    }
    await saveCrests(env, crests);
    if (players.length) {
      await savePlayers(env, players, 'football-data.org');
      await env.DB.prepare(`UPDATE players SET active=0 WHERE source='football-data.org' AND active=1 AND club_id IN (SELECT value FROM json_each(?)) AND id NOT IN (SELECT value FROM json_each(?))`)
        .bind(JSON.stringify(seen), JSON.stringify(players.map(p => p.id))).run();
    }
    notes.push(`${players.length} jogadores`);
  }
  const st = await api(`${base}standings?season=${SEASON}`, h);
  const rows = (st.standings?.find(s => s.type === 'TOTAL')?.table || []).map(r => ({ club: find(r.team), pos: r.position, pts: r.points, j: r.playedGames, v: r.won, e: r.draw, d: r.lost, gp: r.goalsFor, gc: r.goalsAgainst }));
  const sc = await api(`${base}scorers?season=${SEASON}&limit=20`, h);
  const scorers = (sc.scorers || []).map(s => ({ id: 'fd-' + s.player.id, name: s.player.name, club: find(s.team), goals: s.goals }));
  if (unknown.size) notes.push('clubes sem correspondência: ' + [...unknown].join(', '));
  if (rows.length === 20 && rows.every(r => r.club)) {
    await cache(env, 'brasileirao', { rows, scorers, source: 'football-data.org' });
    if (rows.some(r => r.j > 0)) {
      const top = scorers[0]?.goals;
      await setResult(env, 'brasileirao', { table: rows.map(r => r.club), scorers: scorers.filter(s => top && s.goals === top).map(s => s.id) }, { official: false, manual: false, source: 'football-data.org' });
    }
  } else notes.push('tabela de 2027 ainda não disponível');
  return notes.join('; ') || 'tabela e artilheiros atualizados';
}

// Lê os jogos de um mata-mata. Só marca eliminação quando o adversário já aparece em fase posterior.
export function readKnockout(fixtures, find) {
  const isGroup = r => /group|regular|league stage|1st phase|first stage/i.test(r);
  const done = f => ['FT', 'AET', 'PEN'].includes(f.fixture.status.short);
  const games = fixtures.map(f => ({ f, round: f.league.round, at: f.fixture.timestamp, home: find(f.teams.home), away: find(f.teams.away) })).sort((a, b) => a.at - b.at);
  const last = {}; for (const g of games) for (const c of [g.home, g.away]) if (c) last[c] = g;
  const out = new Map();
  for (const g of games) {
    if (isGroup(g.round) || !g.home || !g.away || !done(g.f)) continue;
    for (const [me, opp] of [[g.home, g.away], [g.away, g.home]])
      if (last[me].round === g.round && done(last[me].f) && last[opp].at > last[me].at && last[opp].round !== g.round) out.set(me, g.round);
  }
  const fin = games.filter(g => /^final$/i.test(g.round.trim()));
  let final = null;
  if (fin.length && fin.every(g => done(g.f) && g.home && g.away)) {
    const a = fin[0].home, b = fin[0].away; let ga = 0, gb = 0;
    for (const g of fin) { const h = g.home === a; ga += h ? g.f.goals.home : g.f.goals.away; gb += h ? g.f.goals.away : g.f.goals.home; }
    if (ga === gb) { const g = fin.at(-1), p = g.f.score?.penalty || {}, h = g.home === a; ga = (h ? p.home : p.away) ?? 0; gb = (h ? p.away : p.home) ?? 0; }
    if (ga !== gb) final = ga > gb ? { champion: a, vice: b } : { champion: b, vice: a };
  }
  return { eliminated: [...out], final };
}

async function cup(env, comp) {
  if (!env.API_FOOTBALL_KEY) throw new Error('falta API_FOOTBALL_KEY');
  const r = await api(`https://v3.football.api-sports.io/fixtures?league=${APIF[comp]}&season=${SEASON}`, { 'x-apisports-key': env.API_FOOTBALL_KEY });
  const errs = Object.values(r.errors || {}); if (errs.length) throw new Error(String(errs[0]).slice(0, 200));
  if (!r.response?.length) return 'jogos de 2027 ainda não publicados pela API';
  const match = matcher(await compClubs(env, comp)), unknown = new Set(), crests = new Map();
  const find = t => {
    const id = match(t.name); if (!id) { if (t.name) unknown.add(t.name); return null; }
    if (/^https:\/\/media\.api-sports\.io\//.test(t.logo || '')) crests.set(id, t.logo);
    return id;
  };
  const { eliminated, final } = readKnockout(r.response, find);
  await saveCrests(env, [...crests]);
  if (eliminated.length) await env.DB.prepare(`UPDATE participants SET status='eliminated' WHERE comp_id=? AND status='active' AND club_id IN (SELECT value FROM json_each(?))`).bind(comp, JSON.stringify(eliminated.map(e => e[0]))).run();
  // Regulamento: quem cai na fase 3 da Libertadores entra na fase de grupos da Sul-Americana.
  const moved = comp === 'libertadores' ? eliminated.filter(([, r]) => /3rd|third|round 3|phase 3/i.test(r)).map(([c]) => c) : [];
  if (moved.length) await env.DB.batch([
    env.DB.prepare(`UPDATE participants SET status='transferred' WHERE comp_id='libertadores' AND club_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(moved)),
    env.DB.prepare(`INSERT OR IGNORE INTO participants(comp_id,club_id,stage,origin) SELECT 'sul-americana',value,'Fase de grupos','Libertadores' FROM json_each(?1)
      WHERE (SELECT COUNT(*) FROM participants WHERE comp_id='sul-americana')+json_array_length(?1)<=48 OR EXISTS(SELECT 1 FROM participants p WHERE p.comp_id='sul-americana' AND p.club_id=value)`).bind(JSON.stringify(moved))]);
  if (final) await setResult(env, comp, final, { official: false, manual: false, source: 'API-Football' });
  await cache(env, comp, { source: 'API-Football', games: r.response.length });
  return `${r.response.length} jogos; ${eliminated.length} eliminados` + (unknown.size ? '; clubes sem correspondência: ' + [...unknown].join(', ') : '');
}

export async function sync(env, { full = false, only } = {}) {
  const out = [];
  for (const [id, job] of [['brasileirao', () => brasileirao(env, full)], ...Object.keys(APIF).map(c => [c, () => cup(env, c)])]) {
    if (only && only !== id) continue;
    let ok = 1, message;
    try { message = await job(); } catch (e) { ok = 0; message = e.message; }
    out.push({ source: id, ok, message });
  }
  await env.DB.batch([
    ...out.map(o => env.DB.prepare('INSERT INTO sync_log(source,ok,message,at) VALUES(?,?,?,?)').bind(o.source, o.ok, o.message, Date.now())),
    env.DB.prepare('DELETE FROM sync_log WHERE at<?').bind(Date.now() - 30 * 864e5),
    env.DB.prepare('DELETE FROM rate WHERE reset<?').bind(Date.now()),
    env.DB.prepare('DELETE FROM sessions WHERE expires<?').bind(Date.now())]);
  return out;
}

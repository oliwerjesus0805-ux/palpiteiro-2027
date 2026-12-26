// Integrações com respostas no formato das APIs, sobre um D1 local descartável. Os dados abaixo são só de teste.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getPlatformProxy } from 'wrangler';
import { sync } from '../src/sync.js';

const dir = mkdtempSync(join(tmpdir(), 'palp-'));
execFileSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'palpiteiro', '--local', '--persist-to', dir], { env: { ...process.env, CI: '1' }, stdio: 'ignore' });
const px = await getPlatformProxy({ persist: { path: join(dir, 'v3') } }), DB = px.env.DB, real = globalThis.fetch;
after(async () => { globalThis.fetch = real; await px.dispose(); rmSync(dir, { recursive: true, force: true }); });
const one = (q, ...a) => DB.prepare(q).bind(...a).first(), env = { DB, FOOTBALL_DATA_TOKEN: 'x', API_FOOTBALL_KEY: 'x' };
const names = ['CA Paranaense', 'CA Mineiro', 'EC Bahia', 'SC Corinthians Paulista', 'Coritiba FBC', 'Cruzeiro EC', 'CR Flamengo', 'Fluminense FC', 'Fortaleza EC', 'Grêmio FBPA', 'EC Juventude', 'Mirassol FC', 'Grêmio Novorizontino', 'SE Palmeiras', 'RB Bragantino', 'Santos FC', 'São Paulo FC', 'CR Vasco da Gama', 'Vila Nova FC', 'EC Vitória'];
const short = { 'SC Corinthians Paulista': 'Corinthians' }, team = (n, i) => ({ id: i, name: n, shortName: short[n] || n, crest: `https://crests.football-data.org/${i}.png`, squad: [{ id: 100 + i, name: 'Teste ' + i, position: 'Offence' }] });
let played = 0, cup = [];
globalThis.fetch = async u => {
  u = String(u); const ok = d => new Response(JSON.stringify(d));
  if (u.includes('/teams')) return ok({ teams: names.map(team) });
  if (u.includes('/standings')) return ok({ standings: [{ type: 'TOTAL', table: names.map((n, i) => ({ position: i + 1, team: team(n, i), points: 60 - i, playedGames: played, won: 0, draw: 0, lost: 0, goalsFor: 1, goalsAgainst: 1 })) }] });
  if (u.includes('/scorers')) return ok({ scorers: [{ player: { id: 106, name: 'Teste 6' }, team: team(names[6], 6), goals: 9 }, { player: { id: 100, name: 'Teste 0' }, team: team(names[0], 0), goals: 3 }] });
  if (u.includes('api-sports')) return ok({ errors: [], response: u.includes('league=13&') ? cup : [] });
  throw new Error('host inesperado ' + u);
};
test('Brasileirão: elencos, escudos, tabela e artilheiro', async () => {
  let out = await sync(env, { full: true, only: 'brasileirao' }); assert.deepEqual([out[0].ok, out[0].message], [1, '20 jogadores']);
  assert.equal((await one('SELECT COUNT(*) n FROM players WHERE active=1')).n, 20); assert.equal((await one("SELECT crest FROM clubs WHERE id='flamengo'")).crest, 'https://crests.football-data.org/6.png');
  assert.equal(await one("SELECT 1 FROM results WHERE comp_id='brasileirao'"), null, 'sem rodada não existe resultado');
  played = 3; await sync(env, { only: 'brasileirao' }); const r = await one("SELECT data,official FROM results WHERE comp_id='brasileirao'");
  assert.equal(r.official, 0); assert.deepEqual(JSON.parse(r.data).scorers, ['fd-106']); assert.equal(JSON.parse(r.data).table[13], 'palmeiras');
});
test('correção manual não é sobrescrita', async () => {
  await DB.prepare("UPDATE results SET manual=1,data='{}' WHERE comp_id='brasileirao'").run(); await sync(env, { only: 'brasileirao' });
  assert.equal((await one("SELECT data FROM results WHERE comp_id='brasileirao'")).data, '{}');
});
test('Libertadores: eliminado na fase 3 vai para a Sul-Americana', async () => {
  const g = (round, t, h, a, x, y, s = 'FT') => ({ fixture: { status: { short: s }, timestamp: t }, league: { round }, teams: { home: { name: h, logo: 'https://media.api-sports.io/1.png' }, away: { name: a } }, goals: { home: x, away: y } });
  cup = [g('2nd Round', 1, 'Everton', 'Santos', 0, 1), g('3rd Round', 2, 'Santos', 'Aucas', 1, 0), g('3rd Round', 3, 'Aucas', 'Santos', 2, 0), g('Group Stage - 1', 9, 'Aucas', 'Flamengo', null, null, 'NS')];
  const out = await sync(env, { only: 'libertadores' }); assert.equal(out[0].ok, 1, out[0].message);
  assert.equal((await one("SELECT status FROM participants WHERE comp_id='libertadores' AND club_id='santos'")).status, 'transferred');
  assert.equal((await one("SELECT status FROM participants WHERE comp_id='sul-americana' AND club_id='santos'")).status, 'active');
  assert.equal((await one("SELECT status FROM participants WHERE comp_id='libertadores' AND club_id='everton-chi'")).status, 'eliminated');
});
test('falha da API vira registro, sem derrubar nada', async () => {
  const f = globalThis.fetch; globalThis.fetch = async () => new Response('{}', { status: 429 }); const out = await sync(env, { only: 'paulistao' }); globalThis.fetch = f;
  assert.equal(out[0].ok, 0); assert.match(out[0].message, /limite da API/); assert.ok(await one("SELECT 1 FROM sync_log WHERE ok=0 AND source='paulistao'"));
});

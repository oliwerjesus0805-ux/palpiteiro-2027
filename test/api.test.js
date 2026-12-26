// Sobe o Worker com um banco descartável e exercita a API de ponta a ponta.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 8799, BASE = `http://localhost:${PORT}`, dir = mkdtempSync(join(tmpdir(), 'palp-')), TOKEN = randomBytes(32).toString('hex');
let srv; const key = () => randomBytes(32).toString('hex');
class User { constructor() { this.cookie = ''; } async req(method, path, body, headers = {}) { const r = await fetch(BASE + '/api' + path, { method, headers: { origin: BASE, cookie: this.cookie, ...(method !== 'GET' ? { 'content-type': 'application/json' } : {}), ...headers }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) }); const c = r.headers.get('set-cookie'); if (c) { this.raw = c; this.cookie = c.split(';')[0]; } return { status: r.status, body: await r.json().catch(() => null) }; } }
const [owner, ana, bia, anon] = [new User(), new User(), new User(), new User()], K = { owner: key(), ana: key(), bia: key() };
let boot, order;

before(async () => {
  execFileSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'palpiteiro', '--local', '--persist-to', dir], { env: { ...process.env, CI: '1' }, stdio: 'ignore' });
  srv = spawn('npx', ['wrangler', 'dev', '--port', PORT, '--persist-to', dir, '--var', `AUTH_PEPPER:${key()}`, '--var', `ADMIN_SETUP_TOKEN:${TOKEN}`, '--show-interactive-dev-session=false'], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 80; i++) { try { if ((await fetch(BASE + '/api/bootstrap')).ok) break; } catch {} await new Promise(r => setTimeout(r, 500)); }
  boot = (await anon.req('GET', '/bootstrap')).body; order = boot.participants.filter(p => p.comp === 'brasileirao').map(p => p.club);
}, { timeout: 60000 });
after(() => { try { process.kill(-srv.pid); } catch {} rmSync(dir, { recursive: true, force: true }); });

test('cadastro, cookie seguro e login', async () => {
  for (const [u, n] of [[owner, 'owner'], [ana, 'ana'], [bia, 'bia']]) assert.equal((await u.req('POST', '/register', { email: n + '@teste.dev', nick: n + ' 27', key: K[n] })).status, 201);
  assert.match(ana.raw, /HttpOnly; Secure; SameSite=Lax/);
  assert.equal((await anon.req('POST', '/register', { email: 'ANA@teste.dev', nick: 'outra', key: key() })).status, 409);
  assert.equal((await anon.req('POST', '/register', { email: 'x@teste.dev', nick: 'ANA 27', key: key() })).status, 409);
  assert.equal((await anon.req('POST', '/login', { email: 'ana@teste.dev', key: key() })).status, 401);
  assert.equal((await anon.req('POST', '/login', { email: 'nao@teste.dev', key: key() })).status, 401);
  const phone = new User(); assert.equal((await phone.req('POST', '/login', { email: 'ana@teste.dev', key: K.ana })).status, 200);
  const me = (await phone.req('GET', '/me')).body.user; assert.equal(me.nick, 'ana 27'); assert.equal(me.admin, false); assert.ok(!('pass' in me));
});
test('acesso negado sem sessão, de outra origem e a áreas do proprietário', async () => {
  assert.equal((await anon.req('GET', '/ranking')).status, 401);
  assert.equal((await ana.req('POST', '/leagues', { name: 'Falsa' }, { origin: 'https://mal.example' })).status, 403);
  assert.equal((await ana.req('POST', '/leagues', { name: 'Falsa' }, { 'content-type': 'text/plain' })).status, 415);
  for (const [m, p] of [['GET', '/admin/overview'], ['PUT', '/admin/results/libertadores'], ['PUT', '/admin/competitions/brasileirao'], ['POST', '/admin/invites'], ['POST', '/admin/sync']]) assert.equal((await ana.req(m, p, {})).status, 403, p);
  assert.equal((await ana.req('POST', '/register', { email: 'adm@teste.dev', nick: 'adm', key: key(), admin: true, role: 'owner' })).status, 201);
  const fake = new User(); fake.cookie = ana.cookie; assert.equal((await fake.req('GET', '/admin/overview')).status, 403);
  await ana.req('POST', '/login', { email: 'ana@teste.dev', key: K.ana });
});
test('só o dono do token vira proprietário, uma única vez', async () => {
  assert.equal((await ana.req('POST', '/owner/claim', { token: 'errado' })).status, 403);
  assert.equal((await owner.req('POST', '/owner/claim', { token: TOKEN })).status, 200);
  assert.equal((await ana.req('POST', '/owner/claim', { token: TOKEN })).status, 409);
  assert.equal((await owner.req('GET', '/admin/overview')).status, 200);
});
test('palpite: validação no servidor e persistência', async () => {
  const put = (u, c, data, version = 0) => u.req('PUT', '/predictions/' + c, { data, version });
  const dup = [...order]; dup[1] = dup[0]; assert.equal((await put(ana, 'brasileirao', { order: dup })).status, 400);
  const alien = [...order]; alien[0] = 'botafogo-rj'; assert.equal((await put(ana, 'brasileirao', { order: alien })).status, 422);
  assert.equal((await put(ana, 'brasileirao', { order, scorer: 'inventado' })).status, 422);
  assert.equal((await put(ana, 'libertadores', { champion: 'palmeiras', vice: 'palmeiras' })).status, 400);
  assert.equal((await put(ana, 'libertadores', { champion: 'palmeiras', vice: 'corinthians' })).status, 422);
  assert.equal((await put(ana, 'paulistao', { champion: 'flamengo', vice: 'santos' })).status, 422);
  assert.equal((await put(ana, 'brasileirao', { order, points: 155 })).body.version, 1);
  const phone = new User(); await phone.req('POST', '/login', { email: 'ana@teste.dev', key: K.ana });
  assert.deepEqual((await phone.req('GET', '/me')).body.predictions.brasileirao.data.order, order);
  assert.equal((await put(phone, 'brasileirao', { order }, 1)).body.version, 2);
  assert.equal((await put(ana, 'brasileirao', { order }, 1)).status, 409);
  assert.equal((await put(ana, 'libertadores', { champion: 'palmeiras', vice: 'boca-juniors-arg' })).status, 200);
  assert.equal((await put(bia, 'libertadores', { champion: 'boca-juniors-arg', vice: 'palmeiras' })).status, 200);
  assert.equal((await put(bia, 'brasileirao', { order: [order[1], order[0], ...order.slice(2)] })).status, 200);
});
test('ligas: convite por código, membros e permissões', async () => {
  const l = (await ana.req('POST', '/leagues', { name: 'Liga do Bairro' })).body;
  assert.equal((await bia.req('GET', '/leagues/' + l.id)).status, 404);
  assert.equal((await bia.req('POST', '/leagues/join', { code: 'ZZZZZZZZ' })).status, 404);
  assert.equal((await bia.req('POST', '/leagues/join', { code: l.code.toLowerCase() })).status, 200);
  assert.equal((await bia.req('GET', '/leagues/' + l.id)).body.rows.length, 2);
  assert.equal((await bia.req('POST', `/leagues/${l.id}/rotate`)).status, 403);
  const c = (await ana.req('POST', `/leagues/${l.id}/rotate`)).body.code; assert.notEqual(c, l.code);
  assert.equal((await owner.req('POST', '/leagues/join', { code: l.code })).status, 404);
  const meAna = (await ana.req('GET', '/me')).body.user.id; assert.equal((await bia.req('DELETE', `/leagues/${l.id}/members/${meAna}`)).status, 403);
});
test('palpites secretos até o prazo e bloqueio depois', async () => {
  const id = (await ana.req('GET', '/me')).body.user.id;
  assert.deepEqual((await bia.req('GET', '/users/' + id)).body.predictions.libertadores, { hidden: true });
  for (const c of ['libertadores', 'brasileirao']) assert.equal((await owner.req('PUT', '/admin/competitions/' + c, { deadline: Date.now() - 1000 })).status, 200);
  assert.equal((await ana.req('PUT', '/predictions/libertadores', { data: { champion: 'flamengo', vice: null }, version: 1 })).status, 423);
  assert.equal((await bia.req('GET', '/users/' + id)).body.predictions.libertadores.data.champion, 'palmeiras');
  assert.equal((await owner.req('PUT', '/admin/competitions/libertadores', { deadline: Date.now() + 9e6 })).status, 409);
});
test('pontos calculados no servidor: provisório, definitivo e correção', async () => {
  const id = (await ana.req('GET', '/me')).body.user.id, get = async () => (await ana.req('GET', '/users/' + id)).body;
  const p = (await owner.req('POST', '/admin/players', { name: 'Jogador de Teste', club: order[0] })).body.id;
  assert.equal((await owner.req('PUT', '/admin/results/brasileirao', { official: false, data: { table: order, scorers: [p] } })).status, 200);
  let s = await get(); assert.equal(s.score.brasileirao.points, 90); assert.equal(s.score.brasileirao.official, false); assert.equal(s.achievements.campeao, false);
  await owner.req('PUT', '/admin/results/brasileirao', { official: true, data: { table: order, scorers: [p] } });
  await owner.req('PUT', '/admin/results/libertadores', { official: true, data: { champion: 'palmeiras', vice: 'boca-juniors-arg' } });
  s = await get(); assert.equal(s.score.brasileirao.official, true); assert.equal(s.score.libertadores.points, 10); assert.ok(s.achievements.campeao && s.achievements.libertadores);
  const rows = (await bia.req('GET', '/ranking')).body.rows; assert.deepEqual(rows.map(r => [r.nick, r.pts, r.pos]), [['ana 27', 100, 1], ['bia 27', 79, 2]]);
  assert.equal((await owner.req('PUT', '/admin/results/libertadores', { official: true, data: { champion: 'corinthians', vice: 'palmeiras' } })).status, 422);
  await owner.req('PUT', '/admin/results/libertadores', { official: true, data: { champion: 'boca-juniors-arg', vice: 'palmeiras' } });
  assert.equal((await get()).score.libertadores.points, 0);
  const a = (await owner.req('GET', '/admin/overview')).body.audit; assert.ok(a.some(x => x.action === 'homologar resultado' && x.detail.includes('antes')));
});
test('eliminado não pode ser escolhido; sincronização sem credencial falha com aviso', async () => {
  await owner.req('POST', '/admin/participants', { comp: 'paulistao', club: 'santos', status: 'eliminated' });
  assert.equal((await ana.req('PUT', '/predictions/paulistao', { data: { champion: 'santos', vice: null } })).status, 422);
  const { log } = (await owner.req('POST', '/admin/sync')).body; assert.ok(log.length === 5 && log.every(l => !l.ok && l.message.startsWith('falta ')));
});
test('convites, redefinição de senha e bloqueio de conta', async () => {
  await owner.req('PUT', '/admin/signup', { mode: 'invite' });
  const u = new User(); assert.equal((await u.req('POST', '/register', { email: 'c@teste.dev', nick: 'caio', key: key() })).status, 403);
  const { code } = (await owner.req('POST', '/admin/invites', { uses: 1, days: 1 })).body;
  assert.equal((await u.req('POST', '/register', { email: 'c@teste.dev', nick: 'caio', key: key(), invite: code })).status, 201);
  const id = (await bia.req('GET', '/me')).body.user.id, r = (await owner.req('POST', `/admin/users/${id}/reset`)).body.code, nk = key(), b2 = new User();
  assert.equal((await b2.req('POST', '/reset', { email: 'bia@teste.dev', code: r, key: nk })).status, 200);
  assert.equal((await bia.req('GET', '/ranking')).status, 401);
  assert.equal((await b2.req('POST', '/reset', { email: 'bia@teste.dev', code: r, key: nk })).status, 403);
  await owner.req('PUT', '/admin/users/' + id, { disabled: true }); assert.equal((await b2.req('GET', '/ranking')).status, 401);
});
test('avatar aceita só imagem de verdade', async () => {
  assert.equal((await ana.req('PATCH', '/me', { avatar: 'data:image/svg+xml;base64,PHN2Zz4=' })).status, 400);
  assert.equal((await ana.req('PATCH', '/me', { avatar: 'data:image/png;base64,PHN2Zz48L3N2Zz4=' })).status, 400);
  assert.equal((await ana.req('PATCH', '/me', { avatar: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' })).status, 200);
});
test('força bruta é limitada', async () => { let last; for (let i = 0; i < 12; i++) last = (await anon.req('POST', '/login', { email: 'alvo@teste.dev', key: key() })).status; assert.equal(last, 429); });

const enc = new TextEncoder();
export class HttpError extends Error { constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra; } }
export const fail = (status, msg, extra) => { throw new HttpError(status, msg, extra); };
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
export const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const randomHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const code = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x & 31]).join('');

export function equal(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// O navegador já aplica PBKDF2 com 310 mil iterações. Aqui entram sal próprio, pepper secreto e nova derivação,
// de modo que o banco sozinho não basta para testar senhas e o custo cabe no plano gratuito.
export async function hashPassword(env, key, salt) {
  if (!env.AUTH_PEPPER || env.AUTH_PEPPER.length < 32) fail(503, 'Servidor sem AUTH_PEPPER configurado.');
  const mac = await crypto.subtle.importKey('raw', enc.encode(env.AUTH_PEPPER), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const peppered = await crypto.subtle.sign('HMAC', mac, enc.encode(key));
  const base = await crypto.subtle.importKey('raw', peppered, 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 10000 }, base, 256));
}

export async function limit(env, key, max, seconds) {
  const now = Date.now();
  const row = await env.DB.prepare(`INSERT INTO rate(k,n,reset) VALUES(?1,1,?2)
    ON CONFLICT(k) DO UPDATE SET n=CASE WHEN reset<?3 THEN 1 ELSE n+1 END, reset=CASE WHEN reset<?3 THEN ?2 ELSE reset END RETURNING n`)
    .bind(key, now + seconds * 1000, now).first();
  if (row.n > max) fail(429, 'Muitas tentativas. Aguarde um pouco e tente de novo.');
}

export const audit = (env, actor, action, target, detail) =>
  env.DB.prepare('INSERT INTO audit(actor,action,target,detail,at) VALUES(?,?,?,?,?)')
    .bind(actor, action, target, detail === undefined ? null : JSON.stringify(detail), Date.now());

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const root = document.documentElement, main = $('#main');
if (navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2) root.classList.add('lite');
const calm = () => root.classList.contains('lite') || matchMedia('(prefers-reduced-motion:reduce)').matches;
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const S = { data: null, me: null, preds: {}, player: null, skew: 0, club: new Map() };
const now = () => Date.now() + S.skew;
const comp = id => S.data.competitions.find(c => c.id === id);
const closed = id => now() >= comp(id).deadline;
const eligible = id => S.data.participants.filter(p => p.comp === id);
const result = id => S.data.results.find(r => r.comp === id);
const dt = (t, o = { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) => new Date(t).toLocaleString('pt-BR', o).replace('.', '');
const left = t => { const m = Math.max(0, Math.floor((t - now()) / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24; return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}min` : `${m % 60}min`; };

export async function api(method, path, body) {
  let r;
  try { r = await fetch('/api' + path, { method, credentials: 'same-origin', headers: body || method !== 'GET' ? { 'content-type': 'application/json' } : {}, body: method === 'GET' ? undefined : JSON.stringify(body || {}) }); }
  catch { throw Object.assign(new Error('Sem conexão. Vamos tentar de novo.'), { offline: true }); }
  const d = await r.json().catch(() => ({ error: 'Resposta inesperada do servidor.' }));
  if (r.status === 401 && S.me) { S.me = null; go('/entrar'); }
  if (!r.ok) throw Object.assign(new Error(d.error), { status: r.status, data: d });
  return d;
}
export const toast = (m, bad) => { const t = document.createElement('div'); t.className = 'toast' + (bad ? ' ko' : ''); t.textContent = m; $('#toasts').append(t); setTimeout(() => t.remove(), 3800); };
const oops = e => toast(e.message, true);
const confetti = c => !calm() && import('./fx.js').then(m => m.confetti(c));

// Escudo desenhado com as cores do clube; o oficial só entra quando a API licenciada fornece a imagem.
const ink = c => { if (!c) return '#fff'; const n = parseInt(c.slice(1), 16); return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 > 150 ? '#0b0f0d' : '#fff'; };
export function shieldSvg(id) {
  const c = S.club.get(id); if (!c) return '';
  const a = c.c1 || '#33443a', b = c.c2 || '#1b2620', d = c.c3 || b, P = 'M4 6 32 1l28 5v27c0 16-13 25-28 31C17 58 4 49 4 33z';
  const k = { stripes: [0, 2, 4].map(i => `<path fill="${b}" d="M${14 + i * 9} 0h9v64h-9z"/>`).join(''), hoops: [0, 1, 2].map(i => `<path fill="${b}" d="M0 ${11 + i * 20}h64v10H0z"/>`).join(''), sash: `<path fill="${b}" d="M0 6 14 0l50 46v18z"/>`, half: `<path fill="${b}" d="M32 0h32v64H32z"/>`,
    tri: `<path fill="${d}" d="M22 0h20v64H22z"/><path fill="${b}" d="M42 0h22v64H42z"/>`, trih: `<path fill="${d}" d="M0 20h64v22H0z"/><path fill="${b}" d="M0 42h64v22H0z"/>`, plain: '' }[c.kit] ?? `<path fill="${b}" d="M0 0h64v12H0z"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 66" class="sh"><clipPath id="k"><path d="${P}"/></clipPath><g clip-path="url(#k)"><path fill="${a}" d="M0 0h64v66H0z"/>${k}<path fill="#0b0f0d" d="M0 24h64v18H0z"/></g><path d="${P}" fill="none" stroke="#fff" stroke-width="2.5"/><text x="32" y="38.5" font-family="Arial Narrow,Arial,sans-serif" font-weight="900" font-size="15" text-anchor="middle" fill="#fff">${esc(c.abbr)}</text></svg>`;
}
const uri = new Map();
export const crest = id => { const c = S.club.get(id); if (!c) return ''; if (!uri.has(id)) uri.set(id, 'data:image/svg+xml,' + encodeURIComponent(shieldSvg(id))); return `<span class="crest"><img class="sh" alt="" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" src="${esc(c.crest || uri.get(id))}" data-f="${esc(id)}"></span>`; };
document.addEventListener('error', e => { const i = e.target; if (i.dataset?.f && i.src !== uri.get(i.dataset.f)) i.src = uri.get(i.dataset.f); }, true);
export const name = id => esc(S.club.get(id)?.name || 'A definir');
const vars = id => { const c = S.club.get(id) || {}; return `--c1:${c.c1 || '#33443a'};--c2:${c.c2 || '#1b2620'};--c3:${c.c3 || c.c2 || '#1b2620'}`; };
const avatar = u => u.avatar ? `<img class="av" alt="" src="/api/avatar/${u.id}?v=${u.avatar}">` : `<span class="av" aria-hidden="true">${esc(u.nick[0].toUpperCase())}</span>`;
const cup = c => `<svg class="none" viewBox="0 0 64 70" fill="none" stroke="${c}" stroke-width="2.5" aria-hidden="true"><path d="M18 6h28v18c0 11-6 18-14 18S18 35 18 24zM18 11H7c0 12 4 18 13 19M46 11h11c0 12-4 18-13 19M32 42v12M22 64h20l-3-10H25z"/></svg>`;

/* ---------- Rotas ---------- */
const TABS = [['/', 'Início'], ['/brasileirao', 'Brasileirão', 'Tabela'], ['/copas', 'Copas'], ['/ranking', 'Ranking'], ['/ligas', 'Ligas']];
let stop = [], token = 0;
export const onLeave = f => stop.push(f);
const every = (ms, f) => { const i = setInterval(() => document.hidden || f(), ms); onLeave(() => clearInterval(i)); };
export function go(path, replace) { history[replace ? 'replaceState' : 'pushState'](null, '', path); return route(); }
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="/"]');
  if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0 && !a.target) { e.preventDefault(); go(a.getAttribute('href')); }
});
addEventListener('popstate', () => route());

function chrome() {
  const p = location.pathname, on = h => h === '/' ? p === '/' : p.startsWith(h) || (h === '/copas' && p.startsWith('/copa')) || (h === '/ligas' && p.startsWith('/liga'));
  const links = i => TABS.map(t => `<a href="${t[0]}"${on(t[0]) ? ' aria-current="page"' : ''}>${t[i] || t[1]}</a>`).join('');
  $('#top').innerHTML = `<div class="bar"><a class="logo" href="/">PALPITEIRO <b>2027</b></a>${S.me ? `<nav class="links" aria-label="Principal">${links(1)}${S.me.admin ? `<a href="/admin"${p === '/admin' ? ' aria-current="page"' : ''}>Admin</a>` : ''}</nav><a class="me" href="/perfil" aria-label="Meu perfil">${avatar(S.me)}<span>${esc(S.me.nick)}</span></a>` : ''}</div>`;
  $('#tabs').innerHTML = S.me ? links(2) : '';
}
const VIEWS = [
  [/^\/entrar$/, auth], [/^\/$/, home], [/^\/brasileirao$/, table], [/^\/copas$/, cups], [/^\/copa\/([\w-]+)$/, final], [/^\/ranking$/, rank], [/^\/ligas$/, leagues],
  [/^\/liga\/([\w-]+)$/, league], [/^\/convite\/([\w-]+)$/, join], [/^\/perfil$/, () => person(S.me.id)], [/^\/jogador\/([\w-]+)$/, person], [/^\/admin$/, () => import('./admin.js').then(m => m.default({ $, $$, esc, S, api, toast, go, main, name, dt, dialog, load }))]];
async function route() {
  const my = ++token; await flush(); stop.forEach(f => f()); stop = [];
  const p = location.pathname;
  if (!S.me && p !== '/entrar') { if (p !== '/') sessionStorage.next = p; return go('/entrar', true); }
  if (S.me && p === '/entrar') return go(sessionStorage.next || '/', true);
  const [re, view] = VIEWS.find(v => v[0].test(p)) || [/$/, () => { main.innerHTML = '<h1>Fora de jogo</h1><p class="mut">Esta página não existe.</p><p><a class="btn" href="/">Voltar ao início</a></p>'; }];
  chrome();
  const run = async () => { try { await view(...p.match(re).slice(1)); } catch (e) { if (my === token) main.innerHTML = `<h2>Não deu para carregar</h2><p class="mut">${esc(e.message)}</p><button class="btn" data-retry>Tentar de novo</button>`, $('[data-retry]')?.addEventListener('click', route); } };
  if (document.startViewTransition && !calm() && document.visibilityState === 'visible') { const v = document.startViewTransition(run); v.ready.catch(() => {}); v.finished.catch(() => {}); await v.updateCallbackDone.catch(() => {}); } else await run();
  if (my === token) { scrollTo(0, 0); document.title = ($('h1,h2')?.textContent.trim() || 'Início') + ' | Palpiteiro 2027'; }
}
export function dialog(html) { const d = $('#dlg'); d.innerHTML = html; d.onclick = e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); }; d.showModal(); return d; }

/* ---------- Entrada ---------- */
async function derive(email, pass) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('palpiteiro2027:' + email.trim().toLowerCase()), iterations: 310000 }, k, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function auth() {
  let mode = sessionStorage.next?.startsWith('/convite') ? 'register' : 'login';
  main.innerHTML = `<div class="stadium" aria-hidden="true"><div class="pitch"><svg viewBox="0 0 700 700"><path d="M50 30h600v640H50zM50 350h600M190 30v110h320V30M270 30v45h160V30M190 670V560h320v110"/><circle cx="350" cy="350" r="75"/></svg></div><i class="beam"></i><i class="beam"></i><canvas></canvas></div>
  <section class="gate"><div><h1><span>Crave</span><span>a tabela</span><span><b>de 2027</b></span></h1><p class="lead">Monte o Brasileirão do 1º ao 20º, aponte os finalistas de quatro copas e dispute 155 pontos com seus amigos.</p></div><form class="panel stack" novalidate></form></section>`;
  if (!calm()) import('./fx.js').then(m => $('.stadium canvas') && m.particles($('.stadium canvas')));
  const f = $('form');
  const draw = () => {
    const reg = mode === 'register', rst = mode === 'reset';
    f.innerHTML = `<h2>${reg ? 'Criar conta' : rst ? 'Nova senha' : 'Entrar'}</h2>
    <label>E-mail<input name="email" type="email" autocomplete="email" required></label>
    ${reg ? '<label>Apelido<input name="nick" autocomplete="nickname" maxlength="20" required></label>' : ''}
    ${rst ? '<label>Código recebido do administrador<input name="code" autocomplete="one-time-code" required></label>' : ''}
    <label>${rst ? 'Nova senha' : 'Senha'}<input name="pass" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" required>${mode === 'login' ? '' : '<small>Pelo menos 10 caracteres.</small>'}</label>
    ${reg && S.data.signup === 'invite' ? '<label>Convite<input name="invite" autocapitalize="characters" required></label>' : ''}
    <p class="err" role="alert"></p><button class="btn">${reg ? 'Criar conta' : rst ? 'Trocar senha' : 'Entrar'}</button>
    <div class="row sp">${reg ? '<button type="button" class="txt" data-m="login">Já tenho conta</button>' : S.data.signup === 'closed' ? '' : '<button type="button" class="txt" data-m="register">Criar conta</button>'}${rst ? '<button type="button" class="txt" data-m="login">Voltar</button>' : reg ? '' : '<button type="button" class="txt" data-m="reset">Esqueci a senha</button>'}</div>`;
    $$('[data-m]', f).forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); $('input', f).focus(); });
  }; draw();
  f.onsubmit = async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f)), err = $('.err', f), b = $('.btn', f); err.textContent = '';
    if (!d.email || !d.pass) return err.textContent = 'Preencha e-mail e senha.';
    if (mode !== 'login' && d.pass.length < 10) return err.textContent = 'A senha precisa de pelo menos 10 caracteres.';
    b.disabled = true;
    try { const { pass, ...rest } = d; await api('POST', '/' + mode, { ...rest, key: await derive(d.email, pass) }); await loadMe(); const n = sessionStorage.next || '/'; sessionStorage.removeItem('next'); go(n, true); }
    catch (x) { err.textContent = x.message; b.disabled = false; }
  };
}

/* ---------- Início ---------- */
const RULES = [['Cada posição exata', 3], ['Campeão brasileiro', 5], ['G4 completo', 15], ['Z4 completo', 10], ['Artilheiro', 25], ['Final do Paulistão', 5], ['Final da Copa do Brasil', 15], ['Final da Libertadores', 10], ['Final da Sul-Americana', 10]];
const progress = id => { const d = S.preds[id]?.data; if (!d) return 0; return d.order ? (d.order.filter(Boolean).length + !!d.scorer) / 21 : (!!d.champion + !!d.vice) / 2; };
async function home() {
  const [p, r] = await Promise.all([api('GET', '/users/' + S.me.id), api('GET', '/ranking')]);
  const me = r.rows.find(x => x.id === S.me.id), pts = Object.values(p.score).reduce((a, s) => a + s.points, 0), open = S.data.competitions.filter(c => !closed(c.id)).sort((a, b) => a.deadline - b.deadline)[0];
  const allOff = S.data.competitions.every(c => result(c.id)?.official);
  main.innerHTML = `<h1 class="sr">Início</h1><section class="board"><div class="pts num" aria-label="${pts} pontos">${pts}</div><div class="stack"><span class="of">de 155 pontos</span><dl><div><dt>Posição geral</dt><dd class="num">${me && S.data.results.length ? me.pos + 'º' : '–'}</dd></div><div><dt>Pontuação</dt><dd>${S.data.results.length ? allOff ? 'Definitiva' : 'Provisória' : 'Aguardando'}</dd></div>${open ? `<div><dt>Próximo prazo</dt><dd class="num" data-cd="${open.deadline}">${left(open.deadline)}</dd></div>` : ''}</dl></div>${open ? `<a class="btn" href="${href(open.id)}">Palpitar: ${esc(open.name)}</a>` : ''}</section>
  <div class="comps">${S.data.competitions.map(c => row(c, p.score[c.id])).join('')}</div>
  <div class="cols"><section><h2>Brasileirão ao vivo</h2><div id="live"></div></section><section><h2>Como pontua</h2><table class="tbl">${RULES.map(x => `<tr><td>${x[0]}</td><td class="n"><b>${x[1]}</b></td></tr>`).join('')}</table><p class="mut sm" style="margin-top:12px">Nas finais, campeão e vice precisam estar na ordem certa. G4 e Z4 valem em qualquer ordem. Os bônus somam até 155 pontos.</p></section></div>`;
  live($('#live')); every(3e4, () => $$('[data-cd]').forEach(x => x.textContent = left(+x.dataset.cd)));
}
const href = id => id === 'brasileirao' ? '/brasileirao' : '/copa/' + id;
const row = (c, s) => { const k = closed(c.id), p = progress(c.id); return `<a class="comp" href="${href(c.id)}" style="--p:${p}"><h3>${esc(c.name)}</h3><span class="when">${k ? 'Encerrado' : 'Fecha em ' + left(c.deadline)}<small>${k ? (s ? s.official ? 'Pontuação definitiva' : 'Pontuação provisória' : 'Aguardando resultado') : p === 1 ? 'Palpite completo' : p ? 'Palpite incompleto' : 'Sem palpite'}</small></span><span class="pt num">${s ? s.points : Math.round(p * 100) + '%'}</span></a>`; };
function live(el) {
  const l = S.data.live.brasileirao;
  if (!l) { el.innerHTML = '<p class="note" style="margin-top:14px">A classificação aparece aqui quando a fonte de dados publicar a temporada 2027. O campeonato começa em 27 de janeiro.</p>'; return; }
  const old = now() - l.at > 864e5;
  el.innerHTML = `<p class="mut sm">Fonte: ${esc(l.source)}. Atualizado em ${dt(l.at)}.${old ? ' <b class="gold">Dados podem estar desatualizados.</b>' : ''}</p><div class="scroll"><table class="tbl num"><tr><th>#</th><th></th><th>Clube</th><th class="n">P</th><th class="n">J</th><th class="n">V</th><th class="n">SG</th></tr>${l.rows.map((r, i) => `<tr><td class="${i < 4 ? 'green' : i > 15 ? 'red' : ''}">${r.pos}</td><td>${crest(r.club)}</td><td>${name(r.club)}</td><td class="n"><b>${r.pts}</b></td><td class="n">${r.j}</td><td class="n">${r.v}</td><td class="n">${r.gp - r.gc}</td></tr>`).join('')}</table></div>${l.scorers?.length ? `<h3 style="margin:20px 0 6px">Artilheiros</h3><table class="tbl">${l.scorers.slice(0, 5).map(s => `<tr><td>${esc(s.name)}</td><td class="mut">${name(s.club)}</td><td class="n"><b>${s.goals}</b></td></tr>`).join('')}</table>` : ''}`;
}

/* ---------- Salvamento automático ---------- */
const Q = {}; const dkey = id => `rascunho:${S.me.id}:${id}`;
function status(id, t, c) { const e = $(`[data-save="${id}"]`); if (e) { e.textContent = t; e.className = 'save ' + (c || ''); } }
function queue(id, data) {
  const q = Q[id] ||= {}; q.data = data; q.dirty = true; try { localStorage[dkey(id)] = JSON.stringify({ data, version: S.preds[id]?.version || 0 }); } catch {}
  S.preds[id] = { ...S.preds[id], data, version: S.preds[id]?.version || 0 }; status(id, 'Salvando'); clearTimeout(q.t); q.t = setTimeout(() => push(id), 600);
}
async function push(id) {
  const q = Q[id]; if (!q?.dirty) return q?.busy; if (q.busy) { await q.busy; return push(id); }
  clearTimeout(q.t); q.dirty = false;
  q.busy = (async () => {
    try { const r = await api('PUT', '/predictions/' + id, { data: q.data, version: S.preds[id].version }); S.preds[id].version = r.version; S.preds[id].at = r.updated_at; if (!q.dirty) localStorage.removeItem(dkey(id)); status(id, 'Salvo às ' + dt(r.updated_at, { hour: '2-digit', minute: '2-digit' }), 'ok'); }
    catch (e) {
      if (e.offline || e.status >= 500 || e.status === 429) { q.dirty = true; status(id, 'Sem conexão. Tentando de novo', 'ko'); q.t = setTimeout(() => push(id), 5000); return; }
      localStorage.removeItem(dkey(id)); q.dirty = false; oops(e); status(id, 'Não salvo', 'ko');
      if (e.status === 409) { S.preds[id] = { data: e.data.data, version: e.data.version }; route(); } else { await loadMe().catch(() => {}); route(); }
    } finally { q.busy = null; }
  })(); return q.busy;
}
const flush = () => Promise.race([Promise.all(Object.keys(Q).filter(id => Q[id].dirty || Q[id].busy).map(push)), new Promise(r => setTimeout(r, 2500))]);
addEventListener('beforeunload', e => { if (Object.values(Q).some(q => q.dirty || q.busy)) e.preventDefault(); });
const saved = id => { const p = S.preds[id]; return closed(id) ? '<span class="save">Palpites encerrados</span>' : `<span class="save ${p?.at ? 'ok' : ''}" data-save="${id}" role="status">${p?.at ? 'Salvo às ' + dt(p.at, { hour: '2-digit', minute: '2-digit' }) : 'Salva sozinho'}</span>`; };

/* ---------- Brasileirão ---------- */
function table() {
  const id = 'brasileirao', lock = closed(id), res = result(id), ids = eligible(id).map(p => p.club).sort((a, b) => S.club.get(a).name.localeCompare(S.club.get(b).name));
  let order = [...(S.preds[id]?.data.order || Array(20).fill(null))], scorer = S.preds[id]?.data.scorer || null, sel = null, wasFull = order.every(Boolean);
  main.innerHTML = `<div class="hd"><div><h1>Brasileirão</h1><p class="mut">${lock ? 'Prazo encerrado em ' : 'Fecha em '}${dt(comp(id).deadline)}</p></div><div class="row">${saved(id)}${lock ? '' : '<button class="btn alt s" id="clr">Limpar</button>'}</div></div>
  <div class="play"${lock ? ' style="grid-template-columns:minmax(0,1fr)"' : ''}>${lock ? '' : '<aside class="pool"><h3>Clubes</h3><p class="mut sm">Toque para ocupar a próxima vaga ou arraste até a posição.</p><div class="tiles"></div></aside>'}
  <section><ol class="slots" aria-label="Sua classificação"></ol><section class="scorer"><h2>Artilheiro <span class="gold">25</span></h2><div id="sc"></div></section></section></div>`;
  const ol = $('.slots'), pool = $('.pool');
  const zone = i => i === 0 ? 'ch' : i < 4 ? 'g4' : i > 15 ? 'z4' : '', label = i => i === 0 ? 'Campeão' : i < 4 ? 'G4' : i > 15 ? 'Rebaixado' : '';
  const data = () => ({ order, scorer });
  function draw(fresh) {
    const from = new Map($$('[data-club]', main).map(e => [e.dataset.club, e.getBoundingClientRect()]));
    ol.innerHTML = order.map((c, i) => { const k = c && S.club.get(c), hit = res && c && res.data.table?.[i] === c;
      return `<li class="slot ${c ? 'full' : 'empty'}${sel === i ? ' sel' : ''}${fresh && fresh === c ? ' in' : ''}" data-i="${i}" data-z="${zone(i)}"${c ? ` data-club="${c}" style="${vars(c)}"` : ''}><span class="pos num">${i + 1}</span>${c ? `<i class="kit ${k.kit || 'plain'}"></i>${crest(c)}<span class="nm">${name(c)}</span>${lock ? `<b class="${hit ? 'green' : 'mut'}">${res ? hit ? '+3' : (res.data.table.indexOf(c) + 1 + 'º') : ''}</b>` : `<span class="ctl"><button class="up" aria-label="Subir ${name(c)}">▲</button><button class="dn" aria-label="Descer ${name(c)}">▼</button><button class="rm" aria-label="Remover ${name(c)}">✕</button><button class="grip" aria-label="Arrastar ${name(c)}. Use as setas para mover.">⋮⋮</button></span>`}` : `<span></span><span class="nm">${label(i) || 'Vaga livre'}</span>`}</li>`; }).join('');
    if (pool) { const rest = ids.filter(c => !order.includes(c)); pool.classList.toggle('done', !rest.length); $('.tiles', pool).innerHTML = rest.map(c => `<button class="tile" data-club="${c}" style="${vars(c)}" aria-label="Colocar ${name(c)} na ${order.indexOf(null) + 1}ª posição" title="${name(c)}">${crest(c)}</button>`).join('') || '<p class="green" style="grid-column:1/-1">Tabela completa.</p>'; }
    if (!calm()) $$('[data-club]', main).forEach(e => { const a = from.get(e.dataset.club); if (!a || e.dataset.club === fresh) return; const b = e.getBoundingClientRect(), x = a.left - b.left, y = a.top - b.top; if ((x || y) && Math.abs(y) < innerHeight) e.animate([{ transform: `translate3d(${x}px,${y}px,0)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.25,1)' }); });
  }
  function commit(fresh) {
    queue(id, data()); draw(fresh); const full = order.every(Boolean);
    if (full && !wasFull) { const c = S.club.get(order[0]); confetti([c.c1, c.c2, '#f5c64f', '#2bff77'].filter(x => x && x !== '#111111')); toast('Tabela completa'); } wasFull = full;
  }
  function place(club, to) {
    const from = order.indexOf(club); if (from === to) return draw();
    if (from >= 0) { if (!order[to]) { order[from] = null; order[to] = club; } else { order.splice(from, 1); order.splice(to, 0, club); } }
    else { if (order[to]) { let n = -1; for (let d = 1; d < 20 && n < 0; d++) n = order[to + d] === null ? to + d : order[to - d] === null ? to - d : -1; order.splice(n, 1); order.splice(to, 0, club); } else order[to] = club; }
    sel = null; commit(club);
  }
  draw(); if (!lock) {
    $('#clr').onclick = () => { if (order.some(Boolean) && confirm('Limpar toda a tabela?')) { order = Array(20).fill(null); wasFull = false; commit(); } };
    let mute = 0;
    main.onclick = e => {
      if (Date.now() < mute) return;
      const t = e.target.closest('.tile'), s = e.target.closest('.slot');
      if (t) return place(t.dataset.club, sel !== null ? sel : order.indexOf(null));
      if (!s) return; const i = +s.dataset.i, c = order[i];
      if (e.target.closest('.rm')) { order[i] = null; wasFull = false; sel = null; return commit(); }
      if (e.target.closest('.up')) return i && place(c, i - 1); if (e.target.closest('.dn')) return i < 19 && place(c, i + 1);
      if (sel === null || sel === i) { sel = sel === i ? null : i; return draw(); }
      if (!order[sel] && !c) { sel = i; return draw(); }
      [order[sel], order[i]] = [c, order[sel]]; sel = null; commit();
    };
    onLeave(() => main.onclick = null);
    ol.onkeydown = e => { const s = e.target.closest('.slot.full'), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!s || !d || !e.target.closest('.grip')) return; e.preventDefault(); const i = +s.dataset.i, to = i + d; if (to < 0 || to > 19) return; const c = order[i]; place(c, to); $(`[data-club="${c}"] .grip`).focus(); toastless(`${S.club.get(c).name}: ${to + 1}º`); };
    const toastless = t => { $('[data-save]').setAttribute('aria-label', t); };
    // Arrasto por ponteiro: mesma lógica para mouse, toque e caneta.
    const down = e => {
      const el = e.target.closest('.tile,.slot.full'); if (!el || e.button || (e.pointerType !== 'mouse' && el.classList.contains('slot') && !e.target.closest('.grip')) || e.target.closest('.rm,.up,.dn')) return;
      const club = el.dataset.club, x0 = e.clientX, y0 = e.clientY; let g, over = null, x = x0, y = y0, px = x0, raf;
      const tick = () => { const edge = 90, v = y < edge ? y - edge : y > innerHeight - edge ? y - innerHeight + edge : 0; if (v) scrollBy(0, v / 6); g.style.transform = `translate3d(${x}px,${y}px,0) rotate(${Math.max(-18, Math.min(18, (x - px) * 1.5))}deg) scale(1.12)`; px += (x - px) * .25;
        const hit = $$('.slot', ol).find(s => { const r = s.getBoundingClientRect(); return y >= r.top && y <= r.bottom && x >= r.left - 20 && x <= r.right + 20; }); if (hit !== over) { over?.classList.remove('over'); hit?.classList.add('over'); over = hit; } raf = requestAnimationFrame(tick); };
      const move = m => { if (m.pointerId !== e.pointerId) return; x = m.clientX; y = m.clientY; if (!g && Math.hypot(x - x0, y - y0) > 7) { g = document.createElement('div'); g.className = 'ghost'; g.innerHTML = crest(club); document.body.append(g); el.classList.add('lift'); tick(); } if (g) m.preventDefault(); };
      const end = u => { if (u.pointerId !== e.pointerId) return; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); cancelAnimationFrame(raf); if (!g) return; g.remove(); el.classList.remove('lift'); over?.classList.remove('over'); mute = Date.now() + 80; if (u.type === 'pointerup' && over) place(club, +over.dataset.i); };
      addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    };
    main.addEventListener('pointerdown', down); main.ondragstart = () => false; onLeave(() => { main.removeEventListener('pointerdown', down); main.ondragstart = null; });
  }
  const sc = $('#sc');
  function drawScorer() {
    const p = scorer && S.player;
    sc.innerHTML = (p ? `<div class="pick">${crest(p.club)}<div style="flex:1"><b class="d" style="font-size:1.9rem">${esc(p.name)}</b><div class="mut">${name(p.club)}</div></div>${lock ? res?.data.scorers?.length ? `<b class="${res.data.scorers.includes(p.id) ? 'green' : 'mut'}">${res.data.scorers.includes(p.id) ? '+25' : '0'}</b>` : '' : '<button class="txt" id="nosc">Trocar</button>'}</div>` : lock ? '<p class="mut">Sem palpite.</p>' : '<label style="margin-top:12px">Buscar jogador da Série A<input id="q" type="search" autocomplete="off" placeholder="Nome do jogador"></label><div class="res"></div>');
    if ($('#nosc')) $('#nosc').onclick = () => { scorer = null; S.player = null; queue(id, data()); drawScorer(); $('#q').focus(); };
    if (!$('#q')) return; let t, n = 0;
    const find = async () => { const my = ++n, r = await api('GET', '/players?q=' + encodeURIComponent($('#q').value)).catch(oops); const box = $('.res', sc); if (!r || my !== n || !box) return;
      box.innerHTML = !r.total ? '<p class="note">Os elencos de 2027 ainda não foram carregados. Assim que a fonte de dados for ligada, a busca funciona aqui.</p>' : r.players.map((p, i) => `<button class="pl" data-n="${i}">${crest(p.club)}<b>${esc(p.name)}</b><span class="mut sm">${name(p.club)}</span></button>`).join('') || '<p class="mut">Nenhum jogador com esse nome.</p>';
      $$('.pl', box).forEach(b => b.onclick = () => { S.player = r.players[b.dataset.n]; scorer = S.player.id; queue(id, data()); drawScorer(); }); };
    $('#q').oninput = () => { clearTimeout(t); t = setTimeout(find, 220); }; find();
  } drawScorer();
}

/* ---------- Copas ---------- */
function cups() { main.innerHTML = `<h1 style="margin-bottom:20px">Copas</h1><div class="comps">${S.data.competitions.filter(c => c.type === 'final').map(c => row(c)).join('')}</div>`; }
function final(id) {
  const c = comp(id); if (!c || c.type !== 'final') throw new Error('Competição não encontrada.');
  const lock = closed(id), res = result(id), all = eligible(id).filter(p => S.club.has(p.club)); let d = { champion: null, vice: null, ...S.preds[id]?.data }, slot = d.champion ? 'vice' : 'champion';
  main.innerHTML = `<div class="hd"><div><h1>${esc(c.name)}</h1><p class="mut">${lock ? 'Prazo encerrado em ' : 'Fecha em '}${dt(c.deadline)}. Final certa vale ${{ paulistao: 5, 'copa-do-brasil': 15 }[id] || 10} pontos.</p></div>${saved(id)}</div><div class="final"></div>${res ? `<p class="note" style="margin-bottom:22px">${res.official ? 'Resultado oficial' : 'Resultado provisório'}: <b>${name(res.data.champion)}</b> campeão, <b>${name(res.data.vice)}</b> vice.</p>` : ''}
  <div class="row sp" style="margin-bottom:12px"><h2>${all.length === c.slots ? '' : all.length + ' de '}${c.slots} clubes</h2>${lock ? '' : '<input id="q" type="search" placeholder="Buscar clube, estado ou país" aria-label="Buscar clube" style="max-width:320px">'}</div>${c.note ? `<p class="note sm">${esc(c.note)}</p>` : ''}<div id="list"></div><p class="mut sm" style="margin-top:22px">Lista conferida em ${dt(c.checked + 'T12:00', { day: '2-digit', month: '2-digit', year: 'numeric' })}. <a href="${esc(c.source)}" target="_blank" rel="noopener">Ver fonte oficial</a></p>`;
  const fin = $('.final'), list = $('#list');
  function draw(fresh) {
    fin.innerHTML = [['champion', 'Campeão', '#f5c64f'], ['vice', 'Vice', '#ccd6da']].map(([k, l, col]) => `<button class="side ${k === 'champion' ? 'c' : ''}${fresh === k ? ' in' : ''}" data-s="${k}" ${lock ? 'disabled' : ''} aria-pressed="${!lock && slot === k}" style="${d[k] ? vars(d[k]) : ''}"><span class="lb">${l}</span>${d[k] ? crest(d[k]) + `<span class="nm">${name(d[k])}</span>` : cup(col) + `<span class="mut">${lock ? 'Sem palpite' : 'Escolha na lista'}</span>`}</button>`).join('');
    $$('.side', fin).forEach(b => b.onclick = () => { if (slot === b.dataset.s && d[slot]) { d[slot] = null; queue(id, { ...d }); } slot = b.dataset.s; draw(); });
    $$('.cl', list).forEach(b => { const on = b.dataset.c === d.champion || b.dataset.c === d.vice; b.classList.toggle('on', on); b.disabled = lock || on || b.dataset.x === '1'; });
  }
  function grid(q = '') {
    const f = fold(q), ok = all.filter(p => { const k = S.club.get(p.club); return !f || fold(`${k.name} ${k.place} ${PLACE[k.place] || ''}`).includes(f); }), g = {};
    ok.forEach(p => (g[id === 'copa-do-brasil' ? p.stage : p.status !== 'active' ? 'Fora da disputa' : p.stage || ''] ||= []).push(p));
    const rk = s => /grupos/.test(s) ? 0 : s === 'Fora da disputa' ? 9 : 8 - (parseInt(s.match(/\d/)?.[0]) || 0);
    list.innerHTML = Object.entries(g).sort((a, b) => rk(a[0]) - rk(b[0])).map(([s, ps]) => `${s ? `<h3 class="grp">${esc(s)}</h3>` : ''}<div class="grid">${ps.sort((a, b) => S.club.get(a.club).name.localeCompare(S.club.get(b.club).name)).map(p => `<button class="cl" data-c="${p.club}" data-x="${+(p.status !== 'active')}" style="${vars(p.club)}">${crest(p.club)}<span><b>${name(p.club)}</b><small>${esc(PLACE[S.club.get(p.club).place] || S.club.get(p.club).place)}${p.status === 'eliminated' ? ', eliminado' : p.status === 'transferred' ? ', foi para a Sul-Americana' : ''}</small></span></button>`).join('')}</div>`).join('') + (all.length < c.slots && !f ? `<h3 class="grp">Vagas abertas</h3><div class="grid">${'<div class="tbd">A definir</div>'.repeat(c.slots - all.length)}</div>` : '') || '<p class="mut">Nenhum clube encontrado nesta competição.</p>';
    $$('.cl', list).forEach(b => b.onclick = () => { const k = slot; d[k] = b.dataset.c; slot = k === 'champion' ? 'vice' : 'champion'; queue(id, { ...d }); draw(k); if (d.champion && d.vice) confetti(); fin.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' }); });
    draw();
  }
  if ($('#q')) $('#q').oninput = e => grid(e.target.value); grid();
}
const PLACE = { ARG: 'Argentina', BOL: 'Bolívia', CHI: 'Chile', COL: 'Colômbia', ECU: 'Equador', PAR: 'Paraguai', PER: 'Peru', URU: 'Uruguai', VEN: 'Venezuela' };

/* ---------- Ranking e ligas ---------- */
const M = ['#f5c64f', '#ccd6da', '#d08a52'];
function board(rows) {
  const scored = rows.some(r => r.pts), top = scored ? rows.slice(0, 3) : [];
  return `${top.length === 3 ? `<div class="podium">${[1, 0, 2].map(i => `<a class="pod" href="/jogador/${top[i].id}" style="--m:${M[i]};--h:${[170, 120, 84][i]}px">${avatar(top[i])}<span class="nk">${esc(top[i].nick)}</span><b class="num">${top[i].pts} pts</b><span class="stp">${top[i].pos}</span></a>`).join('')}</div>` : ''}
  <div>${rows.map(r => `<a class="rk${r.id === S.me.id ? ' you' : ''}" href="/jogador/${r.id}"><span class="p num">${scored ? r.pos + 'º' : '–'}</span>${avatar(r)}<b>${esc(r.nick)}</b><span class="v num">${r.pts}</span></a>`).join('') || '<p class="mut">Ninguém palpitou ainda.</p>'}</div>`;
}
const state = () => { const r = S.data.results; return !r.length ? 'Os pontos começam a contar com os primeiros resultados.' : S.data.competitions.every(c => result(c.id)?.official) ? 'Pontuação definitiva.' : 'Pontuação provisória: muda conforme os resultados.'; };
async function rank() {
  const load1 = () => api('GET', '/ranking'), r = await load1();
  main.innerHTML = `<div class="hd"><div><h1>Ranking</h1><p class="mut">${state()}</p></div><button class="btn alt s" id="sh">Compartilhar</button></div><div id="b">${board(r.rows)}</div>`;
  if (r.rows[0]?.id === S.me.id && r.rows[0].pts) confetti(['#f5c64f', '#fff']);
  $('#sh').onclick = share; let last = JSON.stringify(r.rows);
  every(3e4, async () => { const n = await load1().catch(() => 0), j = n && JSON.stringify(n.rows); if (j && j !== last && $('#b')) { last = j; $('#b').innerHTML = board(n.rows); } });
}
async function leagues() {
  const { leagues: l } = await api('GET', '/leagues');
  main.innerHTML = `<h1 style="margin-bottom:20px">Ligas</h1><div class="cols" style="margin-top:0"><section>${l.map(x => `<a class="comp" href="/liga/${x.id}" style="grid-template-columns:1fr auto"><h3>${esc(x.name)}</h3><span class="when">${x.members} ${x.members === 1 ? 'jogador' : 'jogadores'}</span></a>`).join('') || '<p class="mut">Você ainda não está em nenhuma liga. Crie uma e mande o código para os amigos.</p>'}</section>
  <section class="stack"><form class="panel stack" id="j"><h2>Entrar</h2><label>Código da liga<input name="code" maxlength="8" autocapitalize="characters" autocomplete="off" required></label><button class="btn">Entrar na liga</button></form><form class="panel stack" id="n"><h2>Criar</h2><label>Nome da liga<input name="name" minlength="3" maxlength="40" required></label><button class="btn alt">Criar liga</button></form></section></div>`;
  $('#j').onsubmit = e => { e.preventDefault(); join(e.target.code.value.trim()); };
  $('#n').onsubmit = e => { e.preventDefault(); api('POST', '/leagues', { name: e.target.name.value }).then(r => go('/liga/' + r.id)).catch(oops); };
}
async function join(code) { sessionStorage.removeItem('next'); try { const l = await api('POST', '/leagues/join', { code }); toast('Você entrou na liga ' + l.name); go('/liga/' + l.id, true); } catch (e) { oops(e); go('/ligas', true); } }
async function league(id) {
  const get = () => api('GET', '/leagues/' + id), r = await get(), l = r.league, own = l.owner === S.me.id;
  main.innerHTML = `<div class="hd"><div><h1>${esc(l.name)}</h1><p class="mut">${state()}</p></div></div><div class="panel row sp" style="margin-bottom:28px"><div><span class="mut sm">Código de entrada</span><div class="code" id="code">${esc(l.code)}</div></div><div class="row"><button class="btn s" id="inv">Convidar</button>${own ? '<button class="btn alt s" id="rot">Trocar código</button>' : ''}<button class="btn bad s" id="out">Sair</button></div></div><div id="b">${board(r.rows)}</div>${own && r.rows.length > 1 ? `<details style="margin-top:24px"><summary class="txt">Remover jogador</summary><div class="row" style="margin-top:10px">${r.rows.filter(x => x.id !== S.me.id).map(x => `<button class="btn alt s" data-k="${x.id}">${esc(x.nick)}</button>`).join('')}</div></details>` : ''}`;
  $('#inv').onclick = async () => { const url = `${location.origin}/convite/${$('#code').textContent}`, text = `Entre na liga ${l.name} no Palpiteiro 2027`; try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(url); toast('Link copiado'); } } catch (e) { if (e.name !== 'AbortError') dialog(`<h3>Link do convite</h3><p style="overflow-wrap:anywhere;margin:14px 0">${esc(url)}</p><button class="btn" data-x>Fechar</button>`); } };
  if (own) $('#rot').onclick = () => confirm('O código atual deixa de funcionar. Trocar?') && api('POST', `/leagues/${id}/rotate`).then(x => { $('#code').textContent = x.code; toast('Código trocado'); }).catch(oops);
  $('#out').onclick = () => confirm(own && r.rows.length === 1 ? 'Você é o único jogador. A liga será apagada. Sair?' : 'Sair desta liga?') && api('DELETE', `/leagues/${id}/members/${S.me.id}`).then(() => go('/ligas')).catch(oops);
  $$('[data-k]').forEach(b => b.onclick = () => confirm(`Remover ${b.textContent}?`) && api('DELETE', `/leagues/${id}/members/${b.dataset.k}`).then(route).catch(oops));
  let last = JSON.stringify(r.rows); every(3e4, async () => { const n = await get().catch(() => 0), j = n && JSON.stringify(n.rows); if (j && j !== last && $('#b')) { last = j; $('#b').innerHTML = board(n.rows); } });
}

/* ---------- Perfil e comparação ---------- */
const ACH = { estreia: ['Estreia', 'Primeiro palpite salvo'], cartela: ['Cartela cheia', 'Palpite nas cinco competições'], liga: ['Dono da bola', 'Criou uma liga'], mosca: ['Na mosca', '10 posições exatas no Brasileirão'], campeao: ['Profeta', 'Acertou o campeão brasileiro'], g4: ['G4 perfeito', 'Os quatro primeiros'], z4: ['Z4 perfeito', 'Os quatro rebaixados'], artilheiro: ['Faro de gol', 'Acertou o artilheiro'], paulistao: ['Rei do estado', 'Final do Paulistão'], 'copa-do-brasil': ['Copeiro', 'Final da Copa do Brasil'], libertadores: ['Libertador', 'Final da Libertadores'], 'sul-americana': ['Sul-americano', 'Final da Sul-Americana'] };
async function person(id) {
  const mine = id === S.me.id, [p, m] = await Promise.all([api('GET', '/users/' + id), mine ? null : api('GET', '/users/' + S.me.id)]);
  const pts = x => Object.values(x.score).reduce((a, s) => a + s.points, 0), b = p.score.brasileirao?.detail, h = p.history, max = Math.max(10, ...h.map(x => x.points));
  const scored = Object.values(p.score).length, poss = scored ? Object.keys(p.score).reduce((a, c) => a + ({ brasileirao: 115, paulistao: 5, 'copa-do-brasil': 15 }[c] || 10), 0) : 0;
  main.innerHTML = `<div class="ph">${avatar(p.user)}<div style="flex:1;min-width:200px"><h1 style="font-size:clamp(2.6rem,7vw,4.6rem)">${esc(p.user.nick)}</h1><p class="mut">No jogo desde ${dt(p.user.since, { day: '2-digit', month: 'long', year: 'numeric' })}</p></div>${mine ? '<button class="btn s" id="sh">Compartilhar</button><button class="btn alt s" id="ed">Editar perfil</button><button class="btn alt s" id="lo">Sair</button>' + (S.me.admin ? '<a class="btn alt s" href="/admin">Admin</a>' : '') : ''}</div>
  <section class="board" style="grid-template-columns:auto 1fr"><div class="pts num">${pts(p)}</div><dl><div><dt>Posições exatas</dt><dd class="num">${b ? b.exact : '–'}</dd></div><div><dt>Aproveitamento</dt><dd class="num">${poss ? Math.round(pts(p) / poss * 100) + '%' : '–'}</dd></div><div><dt>Palpites</dt><dd class="num">${Object.keys(p.predictions).length} de 5</dd></div></dl></section>
  <div class="cols"><section class="stack">${S.data.competitions.map(c => versus(c, p, m)).join('')}</section><section class="stack"><div><h2>Histórico</h2>${h.length > 1 ? `<svg class="hist" viewBox="0 0 400 150" preserveAspectRatio="none" role="img" aria-label="Pontos por dia, de ${h[0].points} a ${h.at(-1).points}"><polyline points="${h.map((x, i) => `${i / (h.length - 1) * 396 + 2},${145 - x.points / max * 135}`).join(' ')}" fill="none" stroke="#2bff77" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><p class="row sp mut sm"><span>${h[0].day.split('-').reverse().slice(0, 2).join('/')}</span><span>${h.at(-1).day.split('-').reverse().slice(0, 2).join('/')}</span></p>` : '<p class="mut">A evolução aparece depois das primeiras rodadas.</p>'}</div>
  <div><h2 style="margin-bottom:12px">Conquistas</h2><ul class="ach">${Object.entries(ACH).map(([k, a]) => `<li class="${p.achievements[k] ? 'on' : ''}"><b>${a[0]}</b>${a[1]}${p.achievements[k] ? '' : '<span class="sr">, bloqueada</span>'}</li>`).join('')}</ul></div></section></div>`;
  if (!mine) return;
  $('#sh').onclick = share; $('#lo').onclick = () => flush().then(() => api('POST', '/logout')).then(() => { S.me = null; S.preds = {}; S.player = null; go('/entrar'); }).catch(oops); $('#ed').onclick = edit;
}
function versus(c, p, m) {
  const a = p.predictions[c.id], b = m?.predictions[c.id], s = p.score[c.id], r = p.results[c.id]; const head = `<div class="row sp"><h3>${esc(c.name)}</h3>${s ? `<b>${s.points} pts <span class="mut">${s.official ? 'definitivos' : 'provisórios'}</span></b>` : ''}</div>`;
  if (!a) return `<div>${head}<p class="mut">Sem palpite.</p></div>`; if (a.hidden) return `<div>${head}<p class="mut">Palpite secreto até ${dt(c.deadline)}.</p></div>`;
  const cell = (id, o, hit) => `<div class="c${m && id && id === o ? ' eq' : ''}${hit ? ' hit' : ''}">${id ? crest(id) : ''}<span>${id ? name(id) : '–'}</span></div>`, T = r?.table || (r?.champion ? [r.champion, r.vice] : []);
  const x = a.data.order || [a.data.champion, a.data.vice], y = b?.data ? b.data.order || [b.data.champion, b.data.vice] : [];
  const g = `<div class="vs"${m ? '' : ' style="grid-template-columns:44px 1fr"'}>${m ? `<span></span><b>${esc(p.user.nick)}</b><b>Você</b>` : ''}${x.map((v, i) => `<b class="num mut">${i + 1}º</b>${cell(v, y[i], v && T[i] === v)}${m ? cell(y[i], v, y[i] && T[i] === y[i]) : ''}`).join('')}</div>${a.data.order ? `<p class="mut" style="margin-top:8px">Artilheiro: <b>${p.player ? esc(p.player.name) : 'sem palpite'}</b>${m ? `. Você: <b>${m.player ? esc(m.player.name) : 'sem palpite'}</b>` : ''}</p>` : ''}`;
  return `<div>${head}<div style="margin-top:8px">${g}</div></div>`;
}
function edit() {
  let av; const d = dialog(`<form class="stack"><h2>Perfil</h2><label>Apelido<input name="nick" value="${esc(S.me.nick)}" maxlength="20"></label><label>Avatar<input name="file" type="file" accept="image/*"></label>${S.me.avatar ? '<label class="row"><input type="checkbox" name="del"> Remover avatar</label>' : ''}<button class="btn">Salvar</button></form><hr style="border-color:var(--line);margin:22px 0"><form class="stack"><h3>Trocar senha</h3><label>Senha atual<input name="cur" type="password" autocomplete="current-password"></label><label>Nova senha<input name="pw" type="password" minlength="10" autocomplete="new-password"></label><div class="row sp"><button class="btn alt">Trocar senha</button><button type="button" class="txt" data-x>Fechar</button></div></form>`);
  const [f, g] = $$('form', d);
  f.file.onchange = async () => { try { const b = await createImageBitmap(f.file.files[0]), n = 160, c = Object.assign(document.createElement('canvas'), { width: n, height: n }), s = Math.min(b.width, b.height); c.getContext('2d').drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, n, n); av = c.toDataURL('image/webp', .82); if (!av.startsWith('data:image/webp')) av = c.toDataURL('image/jpeg', .82); } catch { toast('Não foi possível ler essa imagem.', true); } };
  f.onsubmit = async e => { e.preventDefault(); try { await api('PATCH', '/me', { nick: f.nick.value, ...(f.del?.checked ? { avatar: null } : av ? { avatar: av } : {}) }); await loadMe(); d.close(); toast('Perfil salvo'); route(); } catch (x) { oops(x); } };
  g.onsubmit = async e => { e.preventDefault(); if (g.pw.value.length < 10) return toast('A senha precisa de pelo menos 10 caracteres.', true); try { await api('POST', '/password', { current: await derive(S.me.email, g.cur.value), key: await derive(S.me.email, g.pw.value) }); d.close(); toast('Senha trocada. Outros aparelhos foram desconectados.'); } catch (x) { oops(x); } };
}
async function share() {
  try {
    const [{ shareImage }, p, r] = await Promise.all([import('./share.js'), api('GET', '/users/' + S.me.id), api('GET', '/ranking')]), me = r.rows.find(x => x.id === S.me.id);
    const lines = S.data.competitions.map(c => { const k = closed(c.id), d = p.predictions[c.id]?.data, s = p.score[c.id], cl = k && d ? (d.order ? [d.order[0]] : [d.champion, d.vice]).filter(Boolean) : []; return { name: c.name, clubs: cl, points: s ? s.points : '', hit: s?.points > 0 && s.official, text: !k ? 'Palpite secreto até o prazo' : cl.length ? cl.map(x => S.club.get(x).name).join(' x ') : 'Sem palpite' }; });
    const blob = await shareImage({ nick: S.me.nick, points: Object.values(p.score).reduce((a, s) => a + s.points, 0), pos: S.data.results.length ? me?.pos : null, lines, shield: shieldSvg }), file = new File([blob], 'palpiteiro-2027.png', { type: 'image/png' }), url = URL.createObjectURL(blob);
    const can = navigator.canShare?.({ files: [file] }), d = dialog(`<img src="${url}" alt="Imagem com seus pontos"><div class="row" style="margin-top:16px">${can ? '<button class="btn" id="go">Compartilhar</button>' : ''}<a class="btn ${can ? 'alt' : ''}" href="${url}" download="palpiteiro-2027.png">Baixar imagem</a><button class="txt" data-x>Fechar</button></div>`);
    d.onclose = () => { URL.revokeObjectURL(url); d.onclose = null; }; if (can) $('#go').onclick = () => navigator.share({ files: [file] }).catch(() => {});
  } catch (e) { oops(e); }
}

/* ---------- Partida ---------- */
export async function load() { const d = await api('GET', '/bootstrap'); S.skew = d.now - Date.now(); S.data = d; S.club = new Map(d.clubs.map(c => [c.id, c])); }
async function loadMe() {
  const r = await api('GET', '/me'); S.me = r.user; S.preds = r.predictions || {}; S.player = r.player || null; if (!S.me) return;
  for (const c of S.data.competitions) { let x; try { x = JSON.parse(localStorage[dkey(c.id)]); } catch { continue; } if (closed(c.id) || x.version !== (S.preds[c.id]?.version || 0)) localStorage.removeItem(dkey(c.id)); else if (x.data.scorer === (S.preds[c.id]?.data.scorer ?? null) || !x.data.scorer) queue(c.id, x.data); }
}
// Ao voltar para o app, busca o que mudou em outro aparelho.
let seen = Date.now();
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { seen = Date.now(); flush(); return; } if (!S.me || Date.now() - seen < 15000 || $('#dlg').open || Object.values(Q).some(q => q.dirty || q.busy)) return;
  const old = JSON.stringify(S.preds); try { await load(); await loadMe(); } catch { return; } if (!S.me || JSON.stringify(S.preds) !== old || /^\/(ranking|liga\/|)$/.test(location.pathname)) route();
});
(async function start() { try { await load(); await loadMe(); await route(); } catch (e) { main.innerHTML = `<h2>Sem conexão com o servidor</h2><p class="mut">${esc(e.message)}</p><button class="btn">Tentar de novo</button>`; $('.btn').onclick = () => location.reload(); } })();

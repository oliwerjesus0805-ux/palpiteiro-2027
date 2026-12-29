import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const raiz = import.meta.dirname;
const lerDados = () => JSON.parse(readFileSync(resolve(raiz, 'dados.json'), 'utf8'));

// Os dados do negócio moram em dados.json. No HTML, {{chave}} vira o valor. Os contatos se decidem aqui: com número de
// WhatsApp, os botões abrem a conversa com a mensagem pronta; sem número, ligam para o telefone.
function chaves() {
  const d = lerDados();
  const zap = d.whatsapp.replace(/\D/g, '');
  const linkZap = (texto) => `https://wa.me/${zap}?text=${encodeURIComponent(texto)}`;
  const maps = 'https://www.google.com/maps/';
  const lugar = encodeURIComponent('Pet House, R. Sete de Setembro, 439 D, Presidente Médici, Chapecó, SC');
  return {
    ...d,
    zap,
    site: `https://${d.dominio}`,
    ano: String(new Date().getFullYear()),
    contato_href: zap ? linkZap(`Olá, ${d.nome}! Vim pelo site e quero uma informação.`) : `tel:${d.telefone}`,
    contato_alvo: zap ? 'target="_blank" rel="noopener"' : '',
    contato_rotulo: zap ? 'WhatsApp' : 'Ligar',
    contato_frase: zap ? 'Chamar no WhatsApp' : `Ligar para ${d.telefone_exibido}`,
    contato_meio: zap ? 'pelo WhatsApp' : 'pelo telefone',
    form_botao: zap ? 'Abrir no WhatsApp' : 'Montar pedido',
    rota: `${maps}dir/?api=1&amp;destination=${lugar}`,
    google: `${maps}search/?api=1&amp;query=${lugar}`,
    _valor: (servico) => (zap ? linkZap(`Olá, ${d.nome}! Quero consultar o valor de: ${servico}.`) : `tel:${d.telefone}`),
  };
}

// Uma seção por arquivo: <!-- @secao hero --> vira o conteúdo de src/sections/hero.html
const MARCA = /<!--\s*@secao\s+([\w-]+)\s*-->/g;
const inclui = (html) => html.replace(MARCA, (_, nome) => inclui(readFileSync(resolve(raiz, `src/sections/${nome}.html`), 'utf8')));
function preenche(html) {
  const c = chaves();
  return html
    .replace(/\{\{valor:([^}]+)\}\}/g, (_, s) => c._valor(s))
    .replace(/\{\{(\w+)\}\}/g, (_, k) => {
      if (!(k in c)) throw new Error(`dados.json: falta a chave "${k}"`);
      return c[k];
    });
}

const site = () => ({
  name: 'site',
  transformIndexHtml: { order: 'pre', handler: (html) => preenche(inclui(html)) },
  handleHotUpdate({ file, server }) {
    if ((file.includes('/src/sections/') && file.endsWith('.html')) || file.endsWith('dados.json')) server.ws.send({ type: 'full-reload' });
  },
  // Depois do build: sitemap, robots e os cabeçalhos de segurança, em dois formatos de hospedagem.
  closeBundle() {
    const sai = (nome, texto) => writeFileSync(resolve(raiz, 'dist', nome), texto);
    const { site: base } = chaves();
    const paginas = ['', 'privacidade.html', 'termos.html'];
    sai('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paginas.map((p) => `  <url><loc>${base}/${p}</loc></url>`).join('\n')}\n</urlset>\n`);
    sai('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`);
    // o CSP libera só o script embutido do <head>, pela impressão digital dele
    const html = readFileSync(resolve(raiz, 'dist/index.html'), 'utf8');
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
    const csp = `default-src 'self'; script-src 'self' ${scripts.join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`;
    const cab = {
      'Content-Security-Policy': csp,
      'Strict-Transport-Security': 'max-age=31536000',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    };
    // Cloudflare Pages e Netlify
    sai('_headers', `/*\n${Object.entries(cab).map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
    // Apache (Hostinger, HostGator, Locaweb e parecidas)
    sai('.htaccess', `ErrorDocument 404 /404.html\nOptions -Indexes\n<IfModule mod_rewrite.c>\nRewriteEngine On\nRewriteCond %{HTTPS} off\nRewriteCond %{HTTP:X-Forwarded-Proto} !https\nRewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]\n</IfModule>\n<IfModule mod_headers.c>\n${Object.entries(cab).map(([k, v]) => `Header always set ${k} "${v}"`).join('\n')}\n</IfModule>\n`);
  },
});

export default defineConfig({
  plugins: [site()],
  // base relativa: o dist/ abre em qualquer pasta da hospedagem, não só na raiz do domínio
  base: './',
  build: {
    target: 'es2022',
    rollupOptions: { input: Object.fromEntries(['index', 'privacidade', 'termos', '404'].map((p) => [p, resolve(raiz, `${p}.html`)])) },
  },
});

// Botão "Copiar endereço" e a cópia usada pelo pedido de horário.
export async function copiarTexto(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch { /* sem permissão ou sem HTTPS: tenta o jeito antigo */ }
  const area = document.createElement('textarea');
  area.value = texto;
  area.style.cssText = 'position:fixed;top:0;left:-9999px';
  document.body.append(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  return ok;
}

// troca o texto do botão por 2,2 s e avisa o leitor de tela
export function confirmaCopia(botao, aviso, ok) {
  const original = (botao.dataset.original ??= botao.textContent);
  const texto = ok ? 'Copiado' : 'Não deu para copiar';
  botao.textContent = texto;
  if (aviso) aviso.textContent = texto;
  clearTimeout(botao._volta);
  botao._volta = setTimeout(() => { botao.textContent = original; }, 2200);
}

export function copiar() {
  const botao = document.querySelector('[data-copiar-endereco]');
  const endereco = document.querySelector('[data-endereco]');
  if (!botao || !endereco) return;
  const aviso = document.querySelector('[data-copiar-aviso]');
  botao.addEventListener('click', async () => {
    confirmaCopia(botao, aviso, await copiarTexto(endereco.innerText.replace(/\s*\n\s*/g, ', ')));
  });
}

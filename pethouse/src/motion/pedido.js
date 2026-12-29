// Pedido de horário: valida os campos e monta a mensagem aqui no aparelho. Com número de WhatsApp em dados.json, abre a
// conversa com a mensagem pronta; sem número, mostra a mensagem para copiar ou ligar. Nada vai para servidor.
import { copiarTexto, confirmaCopia } from './copiar.js';

const doisDigitos = (n) => String(n).padStart(2, '0');
const hoje = () => { // a data de Chapecó, não a do fuso do aparelho
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return `${p.year}-${doisDigitos(p.month)}-${doisDigitos(p.day)}`;
};
const VAZIO = {
  tutor: 'Escreva seu nome.', pet: 'Escreva o nome do pet.', especie: 'Escolha a espécie.',
  servico: 'Escolha o serviço.', data: 'Escolha uma data.', turno: 'Escolha o turno.',
};

export function pedido() {
  const form = document.querySelector('[data-pedido]');
  if (!form) return;
  form.noValidate = true; // as mensagens são as nossas, ao lado de cada campo
  const campos = Object.keys(VAZIO).map((nome) => form.elements[nome]);
  const pronto = form.querySelector('[data-pronto]');
  const mensagem = form.querySelector('[data-mensagem]');
  const aviso = form.querySelector('[data-pedido-aviso]');
  form.elements.data.min = hoje();

  function erroDe(campo) {
    if (!campo.value.trim()) return campo.validity.badInput ? 'Confira a data.' : VAZIO[campo.name];
    if (campo.name === 'data' && campo.value < hoje()) return 'Escolha de hoje em diante.';
    return '';
  }
  function confere(campo) {
    const erro = erroDe(campo);
    const p = document.getElementById(`${campo.id}-erro`);
    p.textContent = erro;
    p.hidden = !erro;
    if (erro) campo.setAttribute('aria-invalid', 'true'); else campo.removeAttribute('aria-invalid');
    return !erro;
  }
  campos.forEach((c) => {
    c.addEventListener('change', () => { confere(c); pronto.hidden = true; });
    c.addEventListener('input', () => { if (c.hasAttribute('aria-invalid')) confere(c); pronto.hidden = true; });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ruins = campos.filter((c) => !confere(c));
    if (ruins.length) {
      aviso.textContent = ruins.length === 1 ? 'Falta corrigir 1 campo.' : `Falta corrigir ${ruins.length} campos.`;
      ruins[0].focus();
      return;
    }
    const v = Object.fromEntries(campos.map((c) => [c.name, c.value.trim().replace(/\s+/g, ' ')]));
    const texto = [
      `Olá, ${form.dataset.nome}! Quero pedir um horário.`,
      `Tutor: ${v.tutor}`, `Pet: ${v.pet} (${v.especie.toLowerCase()})`, `Serviço: ${v.servico}`,
      `Data: ${v.data.split('-').reverse().join('/')}`, `Turno: ${v.turno.toLowerCase()}`,
      'Aguardo a confirmação.',
    ].join('\n');
    mensagem.textContent = texto;
    pronto.hidden = false;
    aviso.textContent = '';
    if (form.dataset.zap) window.open(`https://wa.me/${form.dataset.zap}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
    pronto.focus({ preventScroll: true });
    pronto.scrollIntoView({ block: 'nearest' });
  });
  form.querySelector('[data-copiar-mensagem]').addEventListener('click', async (e) => {
    const botao = e.currentTarget;
    confirmaCopia(botao, aviso, await copiarTexto(mensagem.textContent));
  });
}

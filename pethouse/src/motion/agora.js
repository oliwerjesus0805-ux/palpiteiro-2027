// A hora de Chapecó ao vivo na barra ("Agora, 03:12"): a casa não fecha, então está sempre aberta.
export function agora() {
  const alvos = document.querySelectorAll('[data-agora]');
  if (!alvos.length) return;
  const formato = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
  const pinta = () => alvos.forEach((el) => { el.textContent = `${formato.format(new Date())} e aberto`; });
  pinta();
  setInterval(pinta, 10000);
}

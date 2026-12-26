// Regras de pontuação. Funções puras, usadas somente no servidor.
export const CUP_POINTS = { paulistao: 5, 'copa-do-brasil': 15, libertadores: 10, 'sul-americana': 10 };
export const MAX = 155;

const sameSet = (a, b) => a.length === b.length && a.every(x => x && b.includes(x));

export function scoreTable(pred, result) {
  const order = pred?.order || [], table = result?.table || [];
  const d = { exact: 0, champion: false, g4: false, z4: false, scorer: false };
  if (table.length === 20) {
    d.exact = table.filter((c, i) => c && order[i] === c).length;
    d.champion = !!order[0] && order[0] === table[0];
    d.g4 = sameSet(order.slice(0, 4), table.slice(0, 4));
    d.z4 = order.length === 20 && sameSet(order.slice(16), table.slice(16));
  }
  d.scorer = !!pred?.scorer && (result?.scorers || []).includes(pred.scorer);
  return { points: d.exact * 3 + d.champion * 5 + d.g4 * 15 + d.z4 * 10 + d.scorer * 25, detail: d };
}

export function scoreCup(comp, pred, result) {
  const hit = !!(pred?.champion && pred?.vice && result?.champion && result?.vice
    && pred.champion === result.champion && pred.vice === result.vice);
  return { points: hit ? CUP_POINTS[comp] : 0, detail: { final: hit } };
}

export const score = (comp, pred, result) =>
  comp === 'brasileirao' ? scoreTable(pred, result) : scoreCup(comp, pred, result);

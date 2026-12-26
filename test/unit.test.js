import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { score, scoreCup, scoreTable, MAX } from '../src/scoring.js';
import { cleanPrediction } from '../src/game.js';
import { matcher, readKnockout } from '../src/sync.js';

const T = Array.from({ length: 20 }, (_, i) => 'c' + i), R = { table: T, scorers: ['p1'] };
test('máximo é 155', () => {
  const cup = { champion: 'a', vice: 'b' };
  const total = score('brasileirao', { order: T, scorer: 'p1' }, R).points + ['paulistao', 'copa-do-brasil', 'libertadores', 'sul-americana'].reduce((s, c) => s + scoreCup(c, cup, cup).points, 0);
  assert.equal(total, 155); assert.equal(MAX, 155);
});
test('G4 e Z4 valem em qualquer ordem', () => {
  const o = [...T]; [o[0], o[1], o[2], o[3]] = [o[3], o[0], o[1], o[2]]; o.splice(16, 4, T[19], T[16], T[17], T[18]);
  const s = scoreTable({ order: o }, R); assert.deepEqual(s.detail, { exact: 12, champion: false, g4: true, z4: true, scorer: false }); assert.equal(s.points, 61);
});
test('campeão soma posição e bônus', () => { const o = Array(20).fill(null); o[0] = 'c0'; assert.equal(scoreTable({ order: o }, R).points, 8); });
test('vagas vazias e sem resultado não pontuam', () => { assert.equal(scoreTable({ order: Array(20).fill(null), scorer: null }, R).points, 0); assert.equal(scoreTable({ order: T }, null).points, 0); });
test('final exige a ordem certa', () => { const r = { champion: 'a', vice: 'b' }; assert.equal(scoreCup('libertadores', { champion: 'b', vice: 'a' }, r).points, 0); assert.equal(scoreCup('copa-do-brasil', r, r).points, 15); assert.equal(scoreCup('paulistao', { champion: null, vice: null }, { champion: null, vice: null }).points, 0); });
test('artilharia empatada aceita qualquer um dos líderes', () => assert.equal(scoreTable({ order: Array(20).fill(null), scorer: 'x' }, { table: T, scorers: ['p', 'x'] }).points, 25));
test('formato do palpite', () => {
  assert.throws(() => cleanPrediction('table', { order: ['a', 'a', ...Array(18).fill(null)] }), /duas posições/);
  assert.throws(() => cleanPrediction('table', { order: [] }), /20 posições/);
  assert.throws(() => cleanPrediction('final', { champion: 'a', vice: 'a' }), /diferentes/);
  assert.deepEqual(cleanPrediction('final', { champion: 'a', vice: null, points: 999 }), { champion: 'a', vice: null });
});
test('correspondência de nomes das APIs', () => {
  const m = matcher([{ id: 'atletico-mg', name: 'Atlético-MG', place: 'MG' }, { id: 'athletico-pr', name: 'Athletico-PR', place: 'PR' }, { id: 'bragantino', name: 'RB Bragantino', place: 'SP' }, { id: 'botafogo-sp', name: 'Botafogo', place: 'SP' }, { id: 'botafogo-pb', name: 'Botafogo', place: 'PB' }, { id: 'gremio', name: 'Grêmio', place: 'RS' }]);
  assert.equal(m('Mineiro', 'CA Mineiro'), 'atletico-mg'); assert.equal(m('CA Paranaense'), 'athletico-pr'); assert.equal(m('Grêmio FBPA'), 'gremio'); assert.equal(m('RB Bragantino'), 'bragantino');
  assert.equal(m('Botafogo'), null); assert.equal(m('Botafogo SP'), 'botafogo-sp'); assert.equal(m('Real Madrid'), null);
});
test('mata-mata: eliminação e final com pênaltis', () => {
  const g = (round, t, h, a, gh, ga, st = 'FT', pen) => ({ fixture: { status: { short: st }, timestamp: t }, league: { round }, teams: { home: { name: h }, away: { name: a } }, goals: { home: gh, away: ga }, score: { penalty: pen } });
  const semi = [g('Semi-finals', 1, 'a', 'c', 2, 0), g('Semi-finals', 2, 'c', 'a', 1, 0), g('Semi-finals', 1, 'b', 'd', 1, 0)], find = t => t.name;
  assert.deepEqual(readKnockout(semi, find), { eliminated: [], final: null });
  const r = readKnockout([...semi, g('Final', 5, 'a', 'b', 1, 0), g('Final', 6, 'b', 'a', 1, 0, 'PEN', { home: 4, away: 2 })], find);
  assert.deepEqual(r.final, { champion: 'b', vice: 'a' }); assert.deepEqual(r.eliminated.map(e => e[0]).sort(), ['c', 'd']);
  assert.equal(readKnockout([g('Final', 5, 'a', 'b', 1, 0), g('Final', 6, 'b', 'a', null, null, 'NS')], find).final, null);
});
test('participantes: totais e independência entre competições', () => {
  const sql = readFileSync(new URL('../migrations/0002_participants_2027.sql', import.meta.url), 'utf8'), n = c => [...sql.matchAll(new RegExp(`\\('${c}','([a-z0-9-]+)',`, 'g'))].map(m => m[1]);
  const lists = Object.fromEntries(['brasileirao', 'paulistao', 'copa-do-brasil', 'libertadores', 'sul-americana'].map(c => [c, n(c)]));
  assert.deepEqual(Object.values(lists).map(l => l.length), [20, 16, 128, 47, 44]);
  for (const l of Object.values(lists)) assert.equal(new Set(l).size, l.length);
  assert.ok(lists.brasileirao.every(c => lists['copa-do-brasil'].includes(c)));
  assert.ok(!lists.libertadores.some(c => lists['sul-americana'].includes(c)));
  assert.ok(!lists.brasileirao.includes('internacional-rs') && !lists.brasileirao.includes('botafogo-rj'));
});

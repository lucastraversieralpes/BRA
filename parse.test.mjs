import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBulletin } from './parse.mjs';
import { demoXml } from './exemple-fictif.mjs';
const xml = demoXml({ id: 7, nom: 'Chartreuse' }, 0);
test('lit un bulletin à deux niveaux', () => {
  const b = parseBulletin(xml, 7);
  assert.equal(b.max, 3);
  assert.deepEqual(b.niveaux.map(n => [n.niveau, n.lieu]), [[2, '<1800'], [3, '>1800']]);
});
test('refuse un autre massif ou un XML tronqué', () => {
  assert.throws(() => parseBulletin(xml, 8));
  assert.throws(() => parseBulletin(xml.slice(0, -40), 7));
});
test('ne suppose jamais un niveau de risque', () => {
  assert.equal(parseBulletin(xml.replace('RISQUEMAXI="3"', 'RISQUEMAXI="-1"'), 7).max, null);
});
test("lit la météo et l'historique de l'enneigement", () => {
  const b = parseBulletin(xml, 7), e = b.vent.echeances[0];
  assert.deepEqual([e.temps, e.pluieNeige, e.merNuages], [81, 1100, null]);
  assert.deepEqual(b.historique.map(j => j.niveaux), [[{ alti: 1500, nord: 50, sud: null }], [{ alti: 1500, nord: 40, sud: null }]]);
});

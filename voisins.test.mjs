import test from 'node:test';
import assert from 'node:assert/strict';
import { SOURCES, chargerVoisins, lireBulletin, texte } from './voisins.mjs';

const bulletin = (dangerRatings, plus = {}) => ({ publicationTime: '2026-01-10T16:00:00Z', validTime: { startTime: '2026-01-10T23:00:00Z', endTime: '2026-01-11T23:00:00Z' }, regions: [{ regionID: 'IT-23-AO-20', name: 'X' }], dangerRatings, ...plus });

test('deux tranches de part et d’autre de la limite de la forêt', () => {
  const b = lireBulletin(bulletin([{ mainValue: 'considerable', elevation: { lowerBound: 'treeline' }, validTimePeriod: 'all_day' }, { mainValue: 'low', elevation: { upperBound: 'treeline' }, validTimePeriod: 'all_day' }]));
  assert.equal(b.max, 3);
  assert.deepEqual(b.niveaux.map(n => [n.lieu, n.niveau]), [['<forêt', 1], ['>forêt', 3]]);
  assert.equal(b.simple, true);
  assert.equal(b.altitude, null);
});

test('le maximum tient compte de la hausse de l’après-midi', () => {
  const b = lireBulletin(bulletin([{ mainValue: 'low', validTimePeriod: 'earlier' }, { mainValue: 'high', validTimePeriod: 'later' }]));
  assert.equal(b.max, 4);
  assert.deepEqual(b.niveaux, [{ lieu: '', niveau: 1, evolution: '4' }]);
});

test('des altitudes différentes matin et après-midi ne sont pas dessinées en deux tranches', () => {
  const b = lireBulletin(bulletin([{ mainValue: 'moderate', elevation: { lowerBound: '2000' }, validTimePeriod: 'earlier' }, { mainValue: 'considerable', elevation: { upperBound: '2600' }, validTimePeriod: 'later' }]));
  assert.equal(b.simple, false);
  assert.equal(b.niveaux.find(n => n.lieu === '<2600').moment, "l'après-midi");
});

test('un niveau absent ou inconnu n’est jamais remplacé', () => {
  assert.equal(lireBulletin(bulletin([{ mainValue: 'no_rating', validTimePeriod: 'all_day' }])).max, null);
  assert.equal(lireBulletin(bulletin([])).niveaux[0].niveau, null);
});

test('une validité finissant à minuit reste au bon jour', () => {
  const b = lireBulletin(bulletin([]));
  assert.equal(b.validite, '2026-01-11T23:59');
  assert.equal(b.finDeJournee, true);
});

test('le HTML des textes est retiré', () => assert.equal(texte('<h2>A</h2><ul><li>1&nbsp;m</li></ul>x &lt;b&gt;<br/>y'), 'A\n- 1 m\nx <b>\ny'));

test('une source en panne ne bloque pas les autres', async () => {
  const r = await chargerVoisins(async url => { if (!url.includes('IT-23')) throw new Error('panne'); return JSON.stringify({ bulletins: [bulletin([{ mainValue: 'low', validTimePeriod: 'all_day' }])] }); });
  assert.deepEqual(r.parZone, { 'IT-23-AO-20': 0 });
  assert.ok(SOURCES.length > 1);
});

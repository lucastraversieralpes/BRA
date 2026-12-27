// Fabrique voisins.json : zones d'avalanche suisses et italiennes, fond de carte et stations.
// Usage : node donnees/voisins-source.mjs zones.geojson pays.geojson noms-fr.json slf.json ski_areas.csv ski_areas.geojson
// - zones.geojson : micro-régions CH et IT de https://gitlab.com/eaws/eaws-regions (CC0), simplifiées avec
//   mapshaper -clean -simplify visvalingam weighted interval=350 keep-shapes
// - noms-fr.json : public/micro-regions_names/fr.json du même dépôt ; slf.json : https://aws.slf.ch/api/bulletin/caaml/v5/fr/json (noms suisses)
// - pays.geojson : pays de Natural Earth (domaine public, paquet npm world-atlas), simplifiés avec interval=700
// - ski_areas.* : https://openskimap.org, © contributeurs OpenStreetMap (ODbL)
import { readFileSync, writeFileSync } from 'node:fs';
const [zones, pays, noms, slf, csv, ski] = process.argv.slice(2).map(f => readFileSync(f, 'utf8'));
const GROUPES = { 'CH-1': 'Alpes vaudoises, fribourgeoises et bernoises', 'CH-2': 'Suisse centrale', 'CH-3': 'Est du versant nord et Liechtenstein', 'CH-4': 'Valais', 'CH-5': 'Nord et centre des Grisons', 'CH-6': 'Tessin et Moesano', 'CH-7': 'Engadine et sud des Grisons', 'CH-8': 'Jura suisse',
  'IT-23': "Vallée d'Aoste", 'IT-21': 'Piémont', 'IT-25': 'Lombardie', 'IT-32-BZ': 'Haut-Adige', 'IT-32-TN': 'Trentin', 'IT-34': 'Vénétie', 'IT-36': 'Frioul-Vénétie julienne' };
const NOMS = { 'IT-21-TO-05': 'Alpes Grées, frontière', 'IT-21-TO-04': 'Alpes Grées', 'IT-21-VB-01': 'Alpes Pennines, frontière', 'IT-25-LC-01': 'Préalpes de Lecco', 'IT-25-PV-01': 'Apennin de Pavie', 'IT-32-TN-03': 'Bondone et Stivo', 'IT-32-TN-06': 'Folgaria - Lavarone' };
const nomsFr = { ...JSON.parse(noms), ...Object.fromEntries(JSON.parse(slf).bulletins.flatMap(b => b.regions.map(r => [r.regionID, r.name]))), ...NOMS };
const polys = g => g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates];
const dans = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const contient = (p, g) => polys(g).some(q => dans(p[0], p[1], q[0]) && !q.slice(1).some(t => dans(p[0], p[1], t)));
const points = g => ({ Point: () => [g.coordinates], Polygon: () => g.coordinates[0], MultiPolygon: () => g.coordinates.flatMap(p => p[0]), GeometryCollection: () => g.geometries.flatMap(points) })[g.type]?.() ?? [];

// CH-9 est le Plateau, hors des bulletins d'avalanche.
const regions = JSON.parse(zones).features.filter(f => !f.properties.id.startsWith('CH-9')).map(({ properties: { id }, geometry }) => {
  const groupe = Object.keys(GROUPES).find(k => id.startsWith(k));
  return { id, nom: nomsFr[id], groupe: GROUPES[groupe], ordre: Object.keys(GROUPES).indexOf(groupe), pays: id.slice(0, 2).toLowerCase(), stations: [], geometry };
}).sort((a, b) => a.ordre - b.ordre || a.id.localeCompare(b.id));
for (const r of regions) if (!r.nom || !r.groupe) throw new Error(`Zone sans nom ou sans groupe : ${r.id}`);

const lignes = [...csv.matchAll(/(?:"((?:[^"]|"")*)"|([^,\r\n]*))(,|\r?\n|$)/g)], table = [[]];
for (const [, a, b, fin] of lignes) { table.at(-1).push(a?.replace(/""/g, '"') ?? b); if (fin !== ',') table.push([]); }
const [tete, ...corps] = table, geo = new Map(JSON.parse(ski).features.map(f => [f.properties.id, f.geometry]));
let total = 0;
for (const c of corps) {
  const s = Object.fromEntries(tete.map((k, i) => [k, c[i]]));
  if (!/Switzerland|Italy|Liechtenstein/.test(s.countries ?? '') || s.has_downhill !== 'yes' || s.status !== 'operating' || !s.name.trim() || !(+s.lift_count >= 2) || s.name.startsWith('Kranjska Gora')) continue;
  const P = points(geo.get(s.id)), parts = regions.map(r => [r, P.filter(p => contient(p, r.geometry)).length / P.length]).filter(x => x[1] >= .05);
  for (const [r] of parts) { r.stations.push({ nom: s.name.split(', ')[0], bas: +s.min_elevation_m, haut: +s.max_elevation_m, ...(parts.length > 1 && { partiel: true }) }); total++; }
}
for (const r of regions) { r.stations.sort((a, b) => a.nom.localeCompare(b.nom, 'fr')); r.contours = polys(r.geometry).map(p => p[0]); delete r.geometry; delete r.ordre; }
const fond = JSON.parse(pays).features.flatMap(f => polys(f.geometry).map(p => p[0]));
writeFileSync(new URL('voisins.json', import.meta.url), JSON.stringify({ fond, regions }).replace(/\{"id"/g, '\n{"id"'));
console.log(regions.length, 'zones,', total, 'rattachements de stations');

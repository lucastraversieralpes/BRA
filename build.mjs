// node build.mjs : récupère les bulletins et les PDF officiels, puis fabrique le site dans public/.
// Les bulletins suisses et italiens, sans clé, sont lus par voisins.mjs.
// Clé : variable METEOFRANCE_API_KEY. Dans Claude, le secret réseau l'ajoute lui-même et la variable reste vide.
import { copyFile, readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { parseBulletin } from './parse.mjs';
import { SOURCES, chargerVoisins } from './voisins.mjs';

const here = new URL('./', import.meta.url), out = new URL('public/', here);
const API = 'https://public-api.meteofrance.fr/public/DPBRA/v1/massif/BRA', key = process.env.METEOFRANCE_API_KEY;
const lire = f => readFile(new URL(f, here), 'utf8');

async function get(id, format, essai = 1) {
  try {
    const r = await fetch(`${API}?id-massif=${id}&format=${format}`, { headers: key ? { apikey: key } : {}, signal: AbortSignal.timeout(30000) });
    if (r.status === 401 || r.status === 403) throw Object.assign(new Error(`HTTP ${r.status} : clé METEOFRANCE_API_KEY absente, expirée ou refusée`), { fatal: true });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  } catch (e) {
    if (e.fatal || essai === 4) throw e;
    await new Promise(ok => setTimeout(ok, essai * 2000));
    return get(id, format, essai + 1);
  }
}

const NOMS = { 40: 'Cinto-Rotondo', 41: 'Renoso-Incudine', 12: 'Grandes-Rousses', 20: 'Embrunais-Parpaillon', 22: 'Haut-Var Haut-Verdon', 65: 'Aspe-Ossau', 67: 'Aure-Louron', 70: 'Haute-Ariège', 72: 'Orlu Saint-Barthélemy', 73: 'Capcir-Puymorens', 74: 'Cerdagne-Canigou', 64: 'Pays basque' };
const [X0, X1, Y0, Y1, W] = [-5.3, 9.75, 41.25, 51.2, 1000], C = Math.cos(46.5 * Math.PI / 180), SC = W / ((X1 - X0) * C);
const P = ([x, y]) => [+((x - X0) * C * SC).toFixed(2), +((Y1 - y) * SC).toFixed(2)];
const VILLES = [['Annecy', 6.13, 45.9, 'alpes'], ['Chambéry', 5.92, 45.57, 'alpes'], ['Grenoble', 5.72, 45.19, 'alpes'], ['Gap', 6.08, 44.56, 'alpes'], ['Briançon', 6.64, 44.9, 'alpes'], ['Digne', 6.23, 44.09, 'alpes'],
  ['Pau', -.37, 43.3, 'pyrenees'], ['Tarbes', .08, 43.23, 'pyrenees'], ['Foix', 1.6, 42.97, 'pyrenees'], ['Ajaccio', 8.74, 41.93, 'corse'], ['Bastia', 9.45, 42.7, 'corse'], ['Corte', 9.15, 42.31, 'corse'],
  ['Lausanne', 6.63, 46.52, 'suisse'], ['Berne', 7.45, 46.95, 'suisse'], ['Lucerne', 8.31, 47.05, 'suisse'], ['Sion', 7.36, 46.23, 'suisse'], ['Coire', 9.53, 46.85, 'suisse'], ['Lugano', 8.95, 46.01, 'suisse'],
  ['Turin', 7.68, 45.07, 'italie'], ['Aoste', 7.32, 45.74, 'italie'], ['Milan', 9.19, 45.46, 'italie'], ['Bolzano', 11.35, 46.5, 'italie'], ['Trente', 11.12, 46.07, 'italie'], ['Vérone', 10.99, 45.44, 'italie'], ['Udine', 13.24, 46.06, 'italie']];
const fr = JSON.parse(await lire('donnees/france.json')).departements;
const voisins = JSON.parse(await lire('donnees/voisins.json'));
const chemin = (r, d) => 'M' + r.map(q => P(q).map(v => +v.toFixed(d)).join(' ')).join('L') + 'Z';
const france = { h: Math.round((Y1 - Y0) * SC), d: fr.map(r => 'M' + r.map(q => P(q).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z').join(''), fond: voisins.fond.map(r => chemin(r, 1)).join(''), villes: VILLES.map(([n, x, y, z]) => [n, ...P([x, y]), z]) };

const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '-');
const stations = JSON.parse(await lire('donnees/stations.json'));
const geo = JSON.parse(await lire('donnees/massifs.geojson')).features;
await rm(out, { recursive: true, force: true });
await mkdir(new URL('pdf/', out), { recursive: true });

// Étiquette : point intérieur le plus éloigné des bords, avec cette distance.
function etiquette(R) {
  const all = R.flat(), xs = all.map(q => q[0]), ys = all.map(q => q[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const seg = (x, y, [a, b], [c, d]) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); };
  let marge = 0, c;
  for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) {
    const x = x0 + i * (x1 - x0) / 30, y = y0 + j * (y1 - y0) / 30;
    let inn = false, dist = 1e9;
    for (const r of R) for (let a = 0, b = r.length - 1; a < r.length; b = a++) { if ((r[a][1] > y) !== (r[b][1] > y) && x < (r[b][0] - r[a][0]) * (y - r[a][1]) / (r[b][1] - r[a][1]) + r[a][0]) inn = !inn; dist = Math.min(dist, seg(x, y, r[a], r[b])); }
    if (inn && dist > marge) { marge = dist; c = [+x.toFixed(1), +y.toFixed(1)]; }
  }
  return { c, marge };
}

async function massif(f) {
  const p = f.properties, id = p.code, region = p.mountain, k = region === 'Corse' ? 'corse' : region === 'Pyrénées' ? 'pyrenees' : 'alpes';
  const rings = f.geometry.coordinates.flat();
  const m = { id, nom: NOMS[id] || p.title, region, carte: k, bas: p.ele_min, haut: p.ele_max, stations: stations[id] || [],
    d: rings.map(r => 'M' + r.map(q => P(q).join(' ')).join('L') + 'Z').join('') };
  m.c = etiquette(rings.map(r => r.map(P))).c;
  let b;
  try { b = parseBulletin((await get(id, 'xml')).toString('utf8'), id); } catch (e) { console.error(`${m.nom} : ${e.message}`); return { ...m, indisponible: true }; }
  let pdf = null;
  try {
    const p = await get(id, 'pdf');
    if (p.subarray(0, 5).toString() !== '%PDF-') throw new Error('contenu inattendu');
    pdf = `pdf/${slug(m.nom)}.pdf`;
    await writeFile(new URL(pdf, out), p);
    pdf += `?v=${b.redige.replace(/\D/g, '')}`;
  } catch (e) { console.error(`PDF ${m.nom} : ${e.message}`); }
  return { ...m, ...b, pdf };
}

// Trois massifs à la fois : 70 appels en tout, sous la limite de 100 par minute.
const massifs = [], file = [...geo];
await Promise.all([1, 2, 3].map(async () => { for (let f; (f = file.shift());) massifs.push(await massif(f)); }));
// L'API coupe parfois la connexion : on reprend les massifs incomplets après une pause.
for (let passe = 0; passe < 3 && massifs.some(m => !m.pdf); passe++) {
  await new Promise(r => setTimeout(r, 20000));
  for (const [i, m] of massifs.entries()) if (!m.pdf) massifs[i] = await massif(geo.find(f => f.properties.code === m.id));
}

async function getVoisin(url, essai = 1) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'risque-avalanche-site/1.0' }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.text();
  } catch (e) {
    if (essai === 4) throw e;
    await new Promise(ok => setTimeout(ok, essai * 3000));
    return getVoisin(url, essai + 1);
  }
}
const { bulletins, parZone } = await chargerVoisins(getVoisin);
const zones = voisins.regions.map(({ contours, ...r }) => {
  const { c, marge } = etiquette(contours.map(q => q.map(P)));
  return { ...r, c, marge, d: contours.map(q => chemin(q, 2)).join(''), b: parZone[r.id] ?? null, source: SOURCES.findIndex(s => r.id.startsWith(s.prefixe)) };
});
// Beaucoup de zones sont petites : un losange tous les 40 pixels environ, les plus grandes zones d'abord.
for (const pays of ['ch', 'it']) {
  const Z = zones.filter(z => z.pays === pays), xs = Z.flatMap(z => z.d.match(/[\d.]+(?= )/g).map(Number)), ecart = (Math.max(...xs) - Math.min(...xs)) / 14, gardes = [];
  for (const z of [...Z].sort((a, b) => (a.b === null) - (b.b === null) || b.marge - a.marge)) if (z.b !== null && gardes.every(g => Math.hypot(g.c[0] - z.c[0], g.c[1] - z.c[1]) > ecart)) { gardes.push(z); z.pic = true; }
}
for (const z of zones) delete z.marge;

const ok = massifs.filter(m => !m.indisponible).length;
if (!ok) { console.error('Aucun bulletin reçu : le site en ligne est conservé.'); process.exit(1); }
const ordre = ['Alpes du Nord', 'Alpes du Sud', 'Pyrénées', 'Corse'];
massifs.sort((a, b) => ordre.indexOf(a.region) - ordre.indexOf(b.region) || a.id - b.id);

let html = await lire('site/index.html');
for (const [k, f] of [['__CSS__', 'style.css'], ['__APP__', 'app.js'], ['__GUIDE__', 'guide.html']]) { const t = await lire('site/' + f); html = html.replace(k, () => t); }
html = html.replace('__FONT__', (await readFile(new URL('site/figtree.woff2', here))).toString('base64'));
html = html.replace('__DATA__', () => JSON.stringify({ genere: new Date().toISOString(), france, massifs, voisins: { zones, bulletins, sources: SOURCES.map(({ nom, site, officiel, pdf }) => ({ nom, site, officiel, pdf })) } }).replace(/</g, '\\u003c'));
await writeFile(new URL('index.html', out), html);
for (const f of ['logo.svg', 'logo-180.png']) await copyFile(new URL('site/' + f, here), new URL(f, out));
console.log(`${ok}/${massifs.length} bulletins, ${massifs.filter(m => m.pdf).length} PDF, ${zones.filter(z => z.b !== null).length}/${zones.length} zones suisses et italiennes`);

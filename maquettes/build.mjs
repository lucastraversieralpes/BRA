// NODE_USE_ENV_PROXY=1 node maquettes/build.mjs : trois maquettes dans un seul fichier, avec les vrais bulletins.
import { readFile, writeFile } from 'node:fs/promises';
import { parseBulletin } from '../parse.mjs';
const here = new URL('./', import.meta.url), API = 'https://public-api.meteofrance.fr/public/DPBRA/v1/', key = process.env.METEOFRANCE_API_KEY;
const get = async p => { const r = await fetch(API + p, { headers: key ? { apikey: key } : {}, signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error(`${p} HTTP ${r.status}`); return r.text(); };
const stations = JSON.parse(await readFile(new URL('../stations.json', here), 'utf8'));
const geo = JSON.parse(await get('liste-massifs')).features;
const NOMS = { 40: 'Cinto-Rotondo', 41: 'Renoso-Incudine', 12: 'Grandes-Rousses', 20: 'Embrunais-Parpaillon', 22: 'Haut-Var Haut-Verdon', 65: 'Aspe-Ossau', 67: 'Aure-Louron', 70: 'Haute-Ariège', 72: 'Orlu Saint-Barthélemy', 73: 'Capcir-Puymorens', 74: 'Cerdagne-Canigou', 64: 'Pays basque' };
const CARTES = { alpes: [5.15, 7.75, 43.75, 46.45, 640], pyrenees: [-1.55, 2.65, 42.25, 43.25, 900], corse: [8.5, 9.5, 41.6, 42.65, 260] };
const VILLES = { alpes: [['Annecy', 6.13, 45.9], ['Chambéry', 5.92, 45.57], ['Grenoble', 5.72, 45.19], ['Gap', 6.08, 44.56], ['Briançon', 6.64, 44.9], ['Nice', 7.27, 43.8], ['Digne', 6.23, 44.09]], pyrenees: [['Pau', -.37, 43.2], ['Tarbes', .08, 43.2], ['Foix', 1.6, 42.97]], corse: [['Ajaccio', 8.74, 41.93], ['Corte', 9.15, 42.31]] };
const proj = {}, cartes = {};
for (const [k, [x0, x1, y0, y1, w]] of Object.entries(CARTES)) {
  const c = Math.cos((y0 + y1) / 2 * Math.PI / 180), s = w / ((x1 - x0) * c);
  proj[k] = ([x, y]) => [+((x - x0) * c * s).toFixed(1), +((y1 - y) * s).toFixed(1)];
  cartes[k] = { w, h: Math.round((y1 - y0) * s), villes: VILLES[k].map(([n, x, y]) => [n, ...proj[k]([x, y])]) };
}
const massifs = await Promise.all(geo.map(async f => {
  const p = f.properties, id = p.code, region = p.mountain, k = region === 'Corse' ? 'corse' : region === 'Pyrénées' ? 'pyrenees' : 'alpes';
  const rings = f.geometry.coordinates.flat();
  const m = { id, nom: NOMS[id] || p.title, region, carte: k, bas: p.ele_min, haut: p.ele_max, stations: stations[id] || [],
    d: rings.map(r => 'M' + r.map(q => proj[k](q).join(' ')).join('L') + 'Z').join('') };
  // Étiquette : point intérieur le plus éloigné des bords.
  const R = rings.map(r => r.map(proj[k])), all = R.flat(), xs = all.map(q => q[0]), ys = all.map(q => q[1]);
  const seg = (x, y, [a, b], [c, d]) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); };
  let best = 0;
  for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) {
    const x = Math.min(...xs) + i * (Math.max(...xs) - Math.min(...xs)) / 30, y = Math.min(...ys) + j * (Math.max(...ys) - Math.min(...ys)) / 30;
    let inn = false, dist = 1e9;
    for (const r of R) for (let a = 0, b = r.length - 1; a < r.length; b = a++) { if ((r[a][1] > y) !== (r[b][1] > y) && x < (r[b][0] - r[a][0]) * (y - r[a][1]) / (r[b][1] - r[a][1]) + r[a][0]) inn = !inn; dist = Math.min(dist, seg(x, y, r[a], r[b])); }
    if (inn && dist > best) { best = dist; m.c = [Math.round(x), Math.round(y)]; }
  }
  try { return { ...m, ...parseBulletin(await get(`massif/BRA?id-massif=${id}&format=xml`), id) }; } catch (e) { console.error(m.nom, e.message); return { ...m, indisponible: true }; }
}));
const ordre = ['Alpes du Nord', 'Alpes du Sud', 'Pyrénées', 'Corse'];
massifs.sort((a, b) => ordre.indexOf(a.region) - ordre.indexOf(b.region) || a.id - b.id);
let html = await readFile(new URL('index.html', here), 'utf8');
for (const [k, f] of [['__CSS__', 'style.css'], ['__APP__', 'app.js'], ['__GUIDE__', 'guide.html']]) { const t = await readFile(new URL(f, here), 'utf8'); html = html.replace(k, () => t); }
html = html.replace('__DATA__', () => JSON.stringify({ genere: new Date().toISOString(), cartes, massifs }).replace(/</g, '\\u003c'));
const pdf = await fetch(API + 'massif/BRA?id-massif=3&format=pdf', { headers: key ? { apikey: key } : {} });
if (!pdf.ok) throw new Error('PDF HTTP ' + pdf.status);
html = html.replace('__PDF__', Buffer.from(await pdf.arrayBuffer()).toString('base64'));
await writeFile(process.argv[2], html);
console.log(massifs.filter(m => !m.indisponible).length + '/' + massifs.length, Math.round(html.length / 1024) + ' Ko');

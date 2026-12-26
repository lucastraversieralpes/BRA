// NODE_USE_ENV_PROXY=1 node maquettes/build.mjs : trois maquettes dans un seul fichier, avec les vrais bulletins.
import { readFile, writeFile } from 'node:fs/promises';
import { parseBulletin } from '../parse.mjs';
const here = new URL('./', import.meta.url), API = 'https://public-api.meteofrance.fr/public/DPBRA/v1/', key = process.env.METEOFRANCE_API_KEY;
const get = async (p, n = 1) => { try { return await get1(p); } catch (e) { if (n === 4) throw e; await new Promise(r => setTimeout(r, n * 1500)); return get(p, n + 1); } };
const get1 = async p => { const r = await fetch(API + p, { headers: key ? { apikey: key } : {}, signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error(`${p} HTTP ${r.status}`); return r.text(); };
const stations = JSON.parse(await readFile(new URL('../stations.json', here), 'utf8'));
const geo = JSON.parse(await get('liste-massifs')).features;
const NOMS = { 40: 'Cinto-Rotondo', 41: 'Renoso-Incudine', 12: 'Grandes-Rousses', 20: 'Embrunais-Parpaillon', 22: 'Haut-Var Haut-Verdon', 65: 'Aspe-Ossau', 67: 'Aure-Louron', 70: 'Haute-Ariège', 72: 'Orlu Saint-Barthélemy', 73: 'Capcir-Puymorens', 74: 'Cerdagne-Canigou', 64: 'Pays basque' };
const [X0, X1, Y0, Y1, W] = [-5.3, 9.75, 41.25, 51.2, 1000], C = Math.cos(46.5 * Math.PI / 180), SC = W / ((X1 - X0) * C);
const P = ([x, y]) => [+((x - X0) * C * SC).toFixed(2), +((Y1 - y) * SC).toFixed(2)];
const VILLES = [['Paris', 2.35, 48.86, 'france'], ['Lyon', 4.84, 45.76, 'france'], ['Marseille', 5.37, 43.3, 'france'], ['Toulouse', 1.44, 43.6, 'france'], ['Bordeaux', -.58, 44.84, 'france'], ['Nantes', -1.55, 47.22, 'france'], ['Lille', 3.06, 50.63, 'france'], ['Strasbourg', 7.75, 48.58, 'france'],
  ['Annecy', 6.13, 45.9, 'alpes'], ['Chambéry', 5.92, 45.57, 'alpes'], ['Grenoble', 5.72, 45.19, 'alpes'], ['Gap', 6.08, 44.56, 'alpes'], ['Briançon', 6.64, 44.9, 'alpes'], ['Nice', 7.27, 43.7, 'alpes'], ['Digne', 6.23, 44.09, 'alpes'],
  ['Pau', -.37, 43.3, 'pyrenees'], ['Tarbes', .08, 43.23, 'pyrenees'], ['Foix', 1.6, 42.97, 'pyrenees'], ['Perpignan', 2.9, 42.69, 'pyrenees'], ['Ajaccio', 8.74, 41.93, 'corse'], ['Bastia', 9.45, 42.7, 'corse'], ['Corte', 9.15, 42.31, 'corse']];
const fr = JSON.parse(await readFile(new URL('../donnees/france.json', here), 'utf8')).departements;
const france = { h: Math.round((Y1 - Y0) * SC), d: fr.map(r => 'M' + r.map(q => P(q).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z').join(''), villes: VILLES.map(([n, x, y, z]) => [n, ...P([x, y]), z]) };
const massifs = await Promise.all(geo.map(async f => {
  const p = f.properties, id = p.code, region = p.mountain, k = region === 'Corse' ? 'corse' : region === 'Pyrénées' ? 'pyrenees' : 'alpes';
  const rings = f.geometry.coordinates.flat();
  const m = { id, nom: NOMS[id] || p.title, region, carte: k, bas: p.ele_min, haut: p.ele_max, stations: stations[id] || [],
    d: rings.map(r => 'M' + r.map(q => P(q).join(' ')).join('L') + 'Z').join('') };
  // Étiquette : point intérieur le plus éloigné des bords.
  const R = rings.map(r => r.map(P)), all = R.flat(), xs = all.map(q => q[0]), ys = all.map(q => q[1]);
  const seg = (x, y, [a, b], [c, d]) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); };
  let best = 0;
  for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) {
    const x = Math.min(...xs) + i * (Math.max(...xs) - Math.min(...xs)) / 30, y = Math.min(...ys) + j * (Math.max(...ys) - Math.min(...ys)) / 30;
    let inn = false, dist = 1e9;
    for (const r of R) for (let a = 0, b = r.length - 1; a < r.length; b = a++) { if ((r[a][1] > y) !== (r[b][1] > y) && x < (r[b][0] - r[a][0]) * (y - r[a][1]) / (r[b][1] - r[a][1]) + r[a][0]) inn = !inn; dist = Math.min(dist, seg(x, y, r[a], r[b])); }
    if (inn && dist > best) { best = dist; m.c = [+x.toFixed(1), +y.toFixed(1)]; }
  }
  try { return { ...m, ...parseBulletin(await get(`massif/BRA?id-massif=${id}&format=xml`), id) }; } catch (e) { console.error(m.nom, e.message); return { ...m, indisponible: true }; }
}));
const ordre = ['Alpes du Nord', 'Alpes du Sud', 'Pyrénées', 'Corse'];
massifs.sort((a, b) => ordre.indexOf(a.region) - ordre.indexOf(b.region) || a.id - b.id);
let html = await readFile(new URL('index.html', here), 'utf8');
for (const [k, f] of [['__CSS__', 'style.css'], ['__APP__', 'app.js'], ['__GUIDE__', 'guide.html']]) { const t = await readFile(new URL(f, here), 'utf8'); html = html.replace(k, () => t); }
html = html.replace('__DATA__', () => JSON.stringify({ genere: new Date().toISOString(), france, massifs }).replace(/</g, '\\u003c'));
const pdf = await fetch(API + 'massif/BRA?id-massif=3&format=pdf', { headers: key ? { apikey: key } : {} });
if (!pdf.ok) throw new Error('PDF HTTP ' + pdf.status);
html = html.replace('__PDF__', Buffer.from(await pdf.arrayBuffer()).toString('base64'));
await writeFile(process.argv[2], html);
console.log(massifs.filter(m => !m.indisponible).length + '/' + massifs.length, Math.round(html.length / 1024) + ' Ko');

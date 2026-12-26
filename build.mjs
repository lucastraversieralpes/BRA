// node build.mjs --demo  : page avec données fictives
// node build.mjs         : page avec les vrais bulletins
// Clé : variable METEOFRANCE_API_KEY. Dans Claude, le secret réseau l'ajoute lui-même et la variable reste vide.
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { MASSIFS } from './massifs.mjs';
import { parseBulletin } from './parse.mjs';
import { demoXml } from './demo.mjs';

const API = 'https://public-api.meteofrance.fr/public/DPBRA/v1/massif/BRA';
const demo = process.argv.includes('--demo');
const here = new URL('./', import.meta.url);

async function fetchXml(id, essai = 1) {
  try { return await get(id); } catch (e) {
    if (essai === 3 || /HTTP 40[13]/.test(e.message)) throw e;
    await new Promise(r => setTimeout(r, essai * 3000));
    return fetchXml(id, essai + 1);
  }
}

async function get(id) {
  const key = process.env.METEOFRANCE_API_KEY;
  const r = await fetch(`${API}?id-massif=${id}&format=xml`, {
    headers: key ? { apikey: key } : {}, signal: AbortSignal.timeout(20000),
  });
  if (r.status === 401 || r.status === 403) throw new Error(`HTTP ${r.status} : clé METEOFRANCE_API_KEY absente, expirée ou refusée`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}

const bulletins = [];
let ok = 0;
for (const [i, m] of MASSIFS.entries()) {
  try {
    bulletins.push({ ...m, ...parseBulletin(demo ? demoXml(m, i) : await fetchXml(m.id), m.id) });
    ok++;
  } catch (e) {
    console.error(`${m.nom} : ${e.message}`);
    bulletins.push({ ...m, indisponible: true });
  }
}
if (!ok) { console.error('Aucun bulletin reçu : la page existante est conservée.'); process.exit(1); }

const data = JSON.stringify({ demo, genere: new Date().toISOString(), bulletins }).replace(/</g, '\\u003c');
const html = (await readFile(new URL('template.html', here), 'utf8')).replace('__DATA__', () => data);
const dir = new URL(demo ? 'apercu/' : 'public/', here);
await mkdir(dir, { recursive: true });
await writeFile(new URL('index.tmp', dir), html);
await rename(new URL('index.tmp', dir), new URL('index.html', dir));
console.log(`${ok}/${MASSIFS.length} bulletins`);

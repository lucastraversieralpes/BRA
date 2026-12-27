// Lecture des bulletins suisses (SLF) et italiens (AINEVA, Euregio), tous au format européen CAAML v6 JSON.
const AINEVA = r => `https://bollettini.aineva.it/albina_files/latest/${r}`;
export const SOURCES = [
  { prefixe: 'CH-', url: 'https://aws.slf.ch/api/bulletin/caaml/v5/fr/json', nom: 'Institut pour l’étude de la neige et des avalanches SLF', site: 'https://www.slf.ch', officiel: 'https://aws.slf.ch/api/bulletin/document/full/fr', pdf: true },
  ...[['IT-21', 'Arpa Piemonte'], ['IT-23', 'Région autonome Vallée d’Aoste'], ['IT-25', 'Arpa Lombardia'], ['IT-34', 'Arpa Veneto'], ['IT-36', 'Protezione civile, Friuli Venezia Giulia']]
    .map(([r, nom]) => ({ prefixe: r, url: AINEVA(r) + '_fr_CAAMLv6.json', nom: `${nom}, via AINEVA`, site: 'https://bollettini.aineva.it', officiel: AINEVA(r) + '_fr.pdf', pdf: true })),
  ...[['IT-32-BZ', 'Bolzano'], ['IT-32-TN', 'Trente']]
    .map(([r, nom]) => ({ prefixe: r, url: 'https://avalanche.report/bulletins/latest/EUREGIO_fr_CAAMLv6.json', nom: `Service de prévision des avalanches de la Province autonome de ${nom}`, site: 'https://avalanche.report', officiel: `https://avalanche.report/bulletin/latest?region=${r}`, pdf: false })),
];

// Un niveau inconnu devient null : le site affiche « non communiqué », jamais une valeur supposée.
const NIVEAUX = { low: 1, moderate: 2, considerable: 3, high: 4, very_high: 5 };
const niveau = v => NIVEAUX[v] ?? null;
const SITUATIONS = { new_snow: 1, wind_slab: 2, persistent_weak_layers: 3, wet_snow: 4, gliding_snow: 5, no_distinct_avalanche_problem: 6 };
const ORIENTATIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const texte = h => (h ?? '').replace(/<li>/gi, '\n- ').replace(/<\/?(?:br|p|h\d|ul|ol|div)\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, '')
  .replace(/&(?:#(\d+)|(\w+));/g, (m, n, e) => n ? String.fromCodePoint(+n) : ENTITES[e] ?? m)
  .replace(/[^\S\n]+/g, ' ').replace(/ ?\n\s*/g, '\n').trim();

// Heure locale (la même en France, en Suisse et en Italie), au format des bulletins de Météo-France.
const heure = iso => { const d = new Date(iso); if (isNaN(d)) throw new Error(`date invalide : ${iso}`); return d.toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).replace(' ', 'T').slice(0, 16); };
const uniques = l => [...new Set(l.filter(Boolean))];
const lieu = e => { const [s, v] = e?.lowerBound ? ['>', e.lowerBound] : e?.upperBound ? ['<', e.upperBound] : ['', '']; return s + (v === 'treeline' ? 'forêt' : v); };

export function lireBulletin(b) {
  const risques = b.dangerRatings ?? [], problemes = b.avalancheProblems ?? [], ch = b.customData?.CH;
  const max = Math.max(0, ...risques.map(r => niveau(r.mainValue) ?? 0)) || null;
  // Par tranche d'altitude : niveau du matin (ou de la journée), puis évolution l'après-midi.
  const tranches = new Map();
  for (const r of risques) {
    const l = lieu(r.elevation), t = tranches.get(l) ?? {};
    t[r.validTimePeriod === 'later' ? 'soir' : 'matin'] = niveau(r.mainValue);
    tranches.set(l, t);
  }
  const niveaux = [...tranches].map(([l, t]) => ({ lieu: l, niveau: 'matin' in t ? t.matin : t.soir, evolution: 'matin' in t && t.soir && t.soir !== t.matin ? String(t.soir) : '', ...(!('matin' in t) && { moment: "l'après-midi" }) }))
    .sort((x, y) => (x.lieu[0] === '>') - (y.lieu[0] === '>'));
  const limites = uniques(niveaux.map(n => n.lieu.slice(1)));
  // La coupe ne sait dessiner que deux tranches de part et d'autre d'une même altitude.
  const simple = niveaux.length === 2 && limites.length === 1 && niveaux.every(n => !n.moment);
  // Pentes : celles des problèmes au niveau le plus élevé (Suisse), sinon celles de tous les problèmes.
  const forts = problemes.filter(p => niveau(p.dangerRatingValue) === max), exposes = uniques((forts.length ? forts : problemes).flatMap(p => p.aspects ?? []));
  const parTitre = (ch?.aggregation ?? []).map(a => {
    const P = problemes.filter(p => a.problemIDs?.includes(p.customData?.CH?.problemID));
    return { titre: a.title, zone: uniques(P.map(p => p.customData.CH.coreZoneText)).join('\n'), texte: uniques(P.map(p => texte(p.comment))).join('\n') };
  });
  // Le SLF donne la neige fraîche à deux altitudes, qui changent selon la région : on garde la plus haute.
  const haut = Math.max(0, ...(ch?.weather ?? []).flatMap(w => (w.newSnow ?? []).map(n => n.elevationM)));
  const fin = heure(b.validTime.endTime), minuit = fin.endsWith('T00:00');
  const validite = minuit ? heure(new Date(new Date(b.validTime.endTime) - 6e4)) : fin;
  return {
    redige: heure(b.publicationTime ?? b.validTime.startTime), validite, finDeJournee: minuit,
    max, niveaux: niveaux.length ? niveaux : [{ lieu: '', niveau: null, evolution: '' }], simple, altitude: simple && /^\d+$/.test(limites[0]) ? +limites[0] : null,
    pentes: exposes.length ? Object.fromEntries(ORIENTATIONS.map(o => [o, exposes.includes(o)])) : null,
    situations: uniques(problemes.map(p => SITUATIONS[p.problemType])),
    zone: uniques(parTitre.map(a => a.zone))[0] ?? '',
    danger: parTitre.length ? parTitre : [{ titre: texte(b.avalancheActivity?.highlights), zone: '', texte: uniques([texte(b.avalancheActivity?.comment), ...problemes.map(p => texte(p.comment))]).join('\n') }].filter(d => d.titre || d.texte),
    manteau: texte(b.snowpackStructure?.comment), meteo: texte(b.weatherForecast?.comment),
    tendance: uniques((b.tendency ?? []).flatMap(t => [texte(t.highlights), texte(t.comment)])).join('\n'),
    semaine: (ch?.dangerRatingEvolution ?? []).filter(e => e.date < validite.slice(0, 10)).map(e => ({ date: e.date, niveau: niveau(e.dangerRating?.mainValue) })).sort((x, y) => x.date.localeCompare(y.date)).slice(-6),
    fraiche: { alti: haut, jours: (ch?.weather ?? []).flatMap(w => { const n = w.newSnow?.find(s => s.elevationM === haut); return n ? [{ date: heure(w.period.end).slice(0, 10), min: n.snowCm, max: n.snowCm, prevu: new Date(w.period.end) > new Date(b.publicationTime) }] : []; }) },
  };
}

// Un bulletin peut couvrir plusieurs zones : renvoie { bulletins, parZone: { 'IT-23-AO-20': indice } }.
export async function chargerVoisins(get) {
  const bulletins = [], parZone = {}, fichiers = new Map();
  for (const s of SOURCES) {
    try {
      if (!fichiers.has(s.url)) fichiers.set(s.url, JSON.parse(await get(s.url)));
      for (const b of fichiers.get(s.url).bulletins) {
        const zones = b.regions.map(r => r.regionID).filter(z => z.startsWith(s.prefixe));
        if (!zones.length) continue;
        try { const lu = lireBulletin(b); for (const z of zones) parZone[z] = bulletins.length; bulletins.push(lu); } catch (e) { console.error(`${zones.join(', ')} : ${e.message}`); }
      }
    } catch (e) { console.error(`${s.nom} : ${e.message}`); fichiers.set(s.url, { bulletins: [] }); }
  }
  return { bulletins, parZone };
}

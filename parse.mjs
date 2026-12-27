// Lecture du XML « Bulletin Risque Avalanche » de Météo-France.
const decode = s => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

export function parseXml(xml) {
  const root = { name: '#root', attrs: {}, children: [], text: '' };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<\/([\w:.-]+)\s*>|<([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)|</g;
  for (const m of xml.replace(/^\uFEFF/, '').matchAll(re)) {
    const top = stack.at(-1);
    if (m[1] !== undefined) top.text += m[1];
    else if (m[2]) {
      if (stack.length < 2 || top.name !== m[2]) throw new Error(`XML invalide : </${m[2]}> inattendu`);
      stack.pop();
    } else if (m[3]) {
      const node = { name: m[3], attrs: {}, children: [], text: '' };
      for (const a of m[4].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) node.attrs[a[1]] = decode(a[2] ?? a[3]);
      top.children.push(node);
      if (!m[5]) stack.push(node);
    } else if (m[6] !== undefined) top.text += decode(m[6]);
    else if (m[0] === '<') throw new Error('XML invalide');
  }
  if (stack.length !== 1) throw new Error('XML tronqué');
  return root;
}

const child = (n, name) => n?.children.find(c => c.name === name);
const text = n => (n?.text ?? '').trim();
const num = v => (v == null || String(v).trim() === '' || !Number.isFinite(+v) ? null : +v);
// Un niveau absent ou hors de 1-5 devient null : le site affiche alors « non communiqué », jamais une valeur supposée.
const level = v => { const n = num(v); return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null; };

export function parseBulletin(xml, expectedId) {
  const b = child(parseXml(xml), 'BULLETINS_NEIGE_AVALANCHE');
  if (!b) throw new Error('élément BULLETINS_NEIGE_AVALANCHE absent');
  if (+b.attrs.ID !== +expectedId) throw new Error(`massif ${b.attrs.ID} reçu au lieu de ${expectedId}`);
  const c = child(b, 'CARTOUCHERISQUE'), r = child(c, 'RISQUE')?.attrs;
  if (!r) throw new Error('risque absent');
  const validite = b.attrs.DATEVALIDITE || text(child(b, 'DateValidite'));
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(validite)) throw new Error('date de validité absente');
  const niveaux = [1, 2].map(i => ({
    niveau: level(r[`RISQUE${i}`]), evolution: (r[`EVOLURISQUE${i}`] ?? '').trim(), lieu: (r[`LOC${i}`] ?? '').trim(),
  })).filter((x, i) => i === 0 || x.niveau);
  const p = child(c, 'PENTE')?.attrs;
  const e = child(b, 'ENNEIGEMENT'), nf = child(b, 'NEIGEFRAICHE'), me = child(b, 'METEO');
  const pos = v => { const n = num(v); return n === null || n < 0 ? null : n; };
  const list = (n, name) => (n?.children ?? []).filter(c => c.name === name).map(c => c.attrs);
  const sat = child(child(b, 'STABILITE'), 'SitAvalTyp')?.attrs;
  return {
    redige: b.attrs.DATEBULLETIN || '', validite,
    max: level(r.RISQUEMAXI), niveaux, altitude: num(r.ALTITUDE), commentaire: (r.COMMENTAIRE ?? '').trim(),
    j2: level(r.RISQUEMAXIJ2), dateJ2: (r.DATE_RISQUE_J2 ?? '').slice(0, 10), commentaireJ2: text(child(c, 'CommentaireRisqueJ2')),
    pentes: p ? Object.fromEntries(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map(k => [k, p[k] === 'true'])) : null,
    pentesTexte: (p?.COMMENTAIRE ?? '').trim(),
    accidentel: text(child(c, 'ACCIDENTEL')), naturel: text(child(c, 'NATUREL')), resume: text(child(c, 'RESUME')), avis: text(child(c, 'AVIS')),
    stabilite: text(child(child(b, 'STABILITE'), 'TEXTE')), qualite: text(child(child(b, 'QUALITE'), 'TEXTE')),
    meteo: text(child(child(b, 'METEO'), 'COMMENTAIRE')),
    neige: (e?.children ?? []).filter(n => n.name === 'NIVEAU')
      .map(n => ({ alti: num(n.attrs.ALTI), nord: num(n.attrs.N), sud: num(n.attrs.S) })).filter(n => n.alti !== null),
    titre: text(child(child(b, 'STABILITE'), 'TITRE')), detail: text(child(child(b, 'STABILITE'), 'TEXTESANSTITRE')),
    situations: [sat?.SAT1, sat?.SAT2].map(num).filter(n => n >= 1 && n <= 6),
    limites: { nord: pos(e?.attrs.LimiteNord), sud: pos(e?.attrs.LimiteSud) },
    fraiche: { alti: num(nf?.attrs.ALTITUDESS), jours: list(nf, 'NEIGE24H').map(a => ({ date: a.DATE.slice(0, 10), min: pos(a.SS24Min), max: pos(a.SS24Max) })) },
    vent: { bas: num(me?.attrs.ALTITUDEVENT1), haut: num(me?.attrs.ALTITUDEVENT2), echeances: list(me, 'ECHEANCE').map(a => ({ date: a.DATE.slice(0, 16), f1: pos(a.FF1), d1: a.DD1, f2: pos(a.FF2), d2: a.DD2, iso: pos(a.ISO0), temps: num(a.TEMPSSENSIBLE), pluieNeige: pos(a.PLUIENEIGE), merNuages: pos(a.MERNUAGES) })) },
    historique: (child(child(b, 'BSH'), 'ENNEIGEMENTS')?.children ?? []).filter(n => n.name === 'ENNEIGEMENT').map(n => ({ date: n.attrs.DATE.slice(0, 10),
      niveaux: list(n, 'NIVEAU').map(a => ({ alti: num(a.ALTI), nord: pos(a.N), sud: pos(a.S) })) })),
    semaine: list(child(child(b, 'BSH'), 'RISQUES'), 'RISQUE').map(a => ({ date: a.DATE.slice(0, 10), niveau: level(a.RISQUEMAXI) })),
  };
}

// Fabrique un bulletin FICTIF au format Météo-France, pour les tests seulement.
export function demoXml({ id, nom }, i) {
  const day = d => new Date(Date.now() + d * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  const [lo, hi, evo] = [[2, 3, ''], [1, 2, ''], [3, 4, ''], [2, '', ''], [2, 3, '3']][i % 5];
  const max = Math.max(lo, hi || 0, +evo || 0), alt = 1800 + (i % 4) * 200, f = `Texte fictif pour ${nom}.`;
  const n = i % 2 ? ['N', 'NE', 'E'] : ['N', 'NE', 'NW', 'W'];
  const pentes = ['NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'N'].map(k => `${k}="${n.includes(k)}"`).join(' ');
  return `<?xml version="1.0" encoding="UTF-8"?>
<BULLETINS_NEIGE_AVALANCHE TYPEBULLETIN="BRA" ID="${id}" MASSIF="${nom}" DATEBULLETIN="${day(0)}T16:00:00" DATEVALIDITE="${day(1)}T18:00:00">
<CARTOUCHERISQUE>
<RISQUE RISQUE1="${lo}" EVOLURISQUE1="${evo}" LOC1="${hi ? '&lt;' + alt : ''}" ALTITUDE="${hi ? alt : ''}" RISQUE2="${hi}" EVOLURISQUE2="" LOC2="${hi ? '&gt;' + alt : ''}" RISQUEMAXI="${max}" COMMENTAIRE="" RISQUEMAXIJ2="${Math.max(1, max - 1)}"/>
<PENTE ${pentes} COMMENTAIRE=""/>
<ACCIDENTEL><![CDATA[${f} Ici figurera le risque de déclenchement au passage d'un skieur ou d'un randonneur.]]></ACCIDENTEL>
<NATUREL><![CDATA[${f} Ici figurera le risque de départs spontanés.]]></NATUREL>
<CommentaireRisqueJ2>${f} Ici figurera la tendance pour le jour suivant.</CommentaireRisqueJ2>
</CARTOUCHERISQUE>
<STABILITE><TEXTE><![CDATA[${f} Ici figurera l'analyse de la stabilité du manteau neigeux.

Les paragraphes du bulletin sont conservés.]]></TEXTE></STABILITE>
<QUALITE><TEXTE>${f} Ici figurera la qualité de la neige &amp; son évolution.</TEXTE></QUALITE>
<ENNEIGEMENT>${[1500, 2000, 2500].map((a, k) => `<NIVEAU ALTI="${a}" N="${40 + 45 * k + i * 3}" S="${15 + 40 * k + i * 2}"/>`).join('')}</ENNEIGEMENT>
<METEO ALTITUDEVENT1="2000" ALTITUDEVENT2="3000"><COMMENTAIRE>${f} Ici figurera l'aperçu météo.</COMMENTAIRE><ECHEANCE DATE="${day(1)}T12:00:00" FF1="25" DD1="SO" FF2="90" DD2="NO" ISO0="1800" PLUIENEIGE="1100" TEMPSSENSIBLE="81" MERNUAGES="-1"/></METEO>
<BSH><ENNEIGEMENTS>${[-1, 0].map(d => `<ENNEIGEMENT DATE="${day(d)}T00:00:00" LimiteSud="1200" LimiteNord="1100"><NIVEAU ALTI="1500" N="${40 - d * 10}" S="-1"/></ENNEIGEMENT>`).join('')}</ENNEIGEMENTS></BSH>
</BULLETINS_NEIGE_AVALANCHE>`;
}

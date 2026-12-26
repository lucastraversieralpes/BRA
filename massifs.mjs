// Identifiants officiels Météo-France. Pour élargir : ajouter des lignes ici.
export const MASSIFS = [
  [1, 'Chablais'], [2, 'Aravis'], [3, 'Mont-Blanc'], [4, 'Bauges'], [5, 'Beaufortain'],
  [6, 'Haute-Tarentaise'], [7, 'Chartreuse'], [8, 'Belledonne'], [9, 'Maurienne'], [10, 'Vanoise'],
  [11, 'Haute-Maurienne'], [12, 'Grandes-Rousses'], [14, 'Vercors'], [15, 'Oisans'],
].map(([id, nom]) => ({ id, nom, region: 'Alpes du Nord' }));

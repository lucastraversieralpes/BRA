"""Fabrique stations.json : domaines skiables OpenSkiMap/OpenStreetMap (ODbL) situés dans les contours officiels des massifs.
Usage : python3 donnees/stations-source.py ski_areas.csv ski_areas.geojson liste-massifs.geojson"""
import csv, json, sys
SKIP = {'Les Portes du Soleil', 'Evasion Mont Blanc', 'Paradiski', 'Les Trois Vallées', 'Espace Haute Maurienne Vanoise', 'Espace Diamant',
  'Le Grand Domaine', 'Espace Lumière', 'Domaine Skiable Chamrousse', 'Val Thorens - Orelle', 'Claviere', 'Champéry – Les Crosets – Champoussin – Morgins',
  'Montriond', 'Domaine Autrans - Méaudre', 'La Poya (Chamonix)', 'Les Chosalets (Chamonix)', 'Vormaine', 'Le Tourchet (Chamonix)', 'Colline des Bains'}
NOMS = {'Le Grand Massif': 'Grand Massif (Flaine, Samoëns, Morillon, Les Carroz, Sixt)', 'Les Sybelles': 'Les Sybelles (La Toussuire, Le Corbier, Saint-Sorlin)',
  'Galibier-Thabor': 'Valloire - Valmeinier', 'Forêt Blanche : Vars/Risoul': 'Vars - Risoul', "Alpe d'Huez Grand Domaine": "Alpe d'Huez",
  'Font-Romeu Pyrénées 2000, Font-Romeu': 'Font-Romeu - Pyrénées 2000', 'Les Angles, Els Angles': 'Les Angles', 'Chaillol, Chalhòl': 'Chaillol',
  'La Pierre Saint-Martin, San Martingo Harria': 'La Pierre Saint-Martin', 'Domaine Skiable Saint-Léger-Les-Mélèzes': 'Saint-Léger-les-Mélèzes',
  'Le Sauze 1400 / Le Super-Sauze 1700': 'Le Sauze - Super-Sauze', 'Domaine skiable Valberg': 'Valberg', 'Pra-Loup 1600': 'Pra-Loup',
  'Saint François Longchamp': 'Saint-François-Longchamp', "Station d'Asco-Stagnu": 'Asco', 'Laye': 'Laye-en-Champsaur', 'Les Portes du Mont-Blanc': 'La Giettaz - Combloux (Portes du Mont-Blanc)',
  'Sappey-en-Chartreuse': 'Le Sappey-en-Chartreuse', 'Guzet-Neige': 'Guzet', 'Goulier-Neige': 'Goulier', 'Col de Turini/\u200bCamp d\'Argent': "Turini - Camp d'Argent"}
massifs = json.load(open(sys.argv[3]))['features']
geo = {f['properties']['id']: f['geometry'] for f in json.load(open(sys.argv[2]))['features']}
def inring(x, y, r):
    c = False; j = len(r) - 1
    for i in range(len(r)):
        (a, b), (d, e) = r[i][:2], r[j][:2]
        if (b > y) != (e > y) and x < (d - a) * (y - b) / (e - b) + a: c = not c
        j = i
    return c
def polys(g): return g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
def inside(p, g): return any(inring(*p[:2], q[0]) and not any(inring(*p[:2], h) for h in q[1:]) for q in polys(g))
def pts(g):
    c = g.get('coordinates')
    return {'Point': lambda: [c], 'Polygon': lambda: c[0], 'MultiPolygon': lambda: [q for p in c for q in p[0]],
            'GeometryCollection': lambda: [q for h in g['geometries'] for q in pts(h)]}.get(g['type'], lambda: [])()
out = {}
for r in csv.DictReader(open(sys.argv[1])):
    if 'France' not in r['countries'] or r['has_downhill'] != 'yes' or r['status'] != 'operating' or r['name'] in SKIP: continue
    if not r['name'].strip() or not r['lift_count'] or int(r['lift_count']) < 2: continue
    P = pts(geo[r['id']])
    part = {m['properties']['code']: sum(inside(p, m['geometry']) for p in P) / len(P) for m in massifs}
    part = {k: v for k, v in part.items() if v >= .05}
    nom = NOMS.get(r['name'], r['name'])
    for k, v in part.items():
        s = {'nom': nom, 'bas': int(r['min_elevation_m']), 'haut': int(r['max_elevation_m']),
             'lat': round((min(p[1] for p in P) + max(p[1] for p in P)) / 2, 3), 'lon': round((min(p[0] for p in P) + max(p[0] for p in P)) / 2, 3)}
        if len(part) > 1: s['partiel'] = True
        out.setdefault(k, {}).setdefault(nom, s)
json.dump({k: sorted(v.values(), key=lambda s: s['nom']) for k, v in sorted(out.items())}, open('donnees/stations.json', 'w'), ensure_ascii=False, indent=1)
print({k: len(v) for k, v in sorted(out.items())}, sum(map(len, out.values())))

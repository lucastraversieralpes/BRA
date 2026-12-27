# Risque d'avalanche

Site indépendant qui présente les bulletins d'estimation du risque d'avalanche (BRA) de Météo-France pour les Alpes, les Pyrénées et la Corse, et les bulletins officiels de la Suisse et des Alpes italiennes. Seuls les bulletins officiels font foi.

## Fonctionnement

`build.mjs` récupère les bulletins et leurs PDF officiels, puis fabrique le site dans `public/` à partir des fichiers de `site/`. GitHub Actions le relance plusieurs fois par jour et publie la page sur GitHub Pages. La clé d'API n'est jamais dans le code ni dans la page.

Si aucun bulletin n'est reçu, le site déjà en ligne est conservé. Un bulletin dont la validité est dépassée est signalé en rouge.

## Installation

1. Settings > Secrets and variables > Actions > New repository secret : nom `METEOFRANCE_API_KEY`, valeur : la clé « API Key » du portail Météo-France.
2. Settings > Pages > Source : GitHub Actions. C'est cette étape qui permet la mise en ligne.
3. Actions > Mettre à jour les bulletins > Run workflow.

GitHub suspend les tâches planifiées d'un dépôt public après 60 jours sans activité. Pour les relancer : Actions > Mettre à jour les bulletins > Enable workflow.

## Développement

Node 20 ou plus, sans dépendance.

- `METEOFRANCE_API_KEY=... node build.mjs` : vrais bulletins, dans `public/`
- `node --test` : tests

## Données

- `donnees/massifs.geojson` : contours officiels des massifs, Météo-France (API `liste-massifs`).
- `donnees/france.json` : départements, IGN Admin Express, simplifiés par [france-geojson](https://github.com/gregoiredavid/france-geojson).
- `donnees/stations.json` : domaines skiables, © contributeurs OpenStreetMap (ODbL), via [OpenSkiMap](https://openskimap.org), rattachés aux massifs par `donnees/stations-source.py`.
- `donnees/voisins.json` : zones suisses et italiennes, [EAWS](https://gitlab.com/eaws/eaws-regions) (CC0) ; pays, Natural Earth (domaine public) ; stations, OpenStreetMap (ODbL). Fabriqué par `donnees/voisins-source.mjs`.
- Bulletins suisses : [SLF](https://www.slf.ch), CC BY 4.0. Bulletins italiens : [AINEVA](https://bollettini.aineva.it) et [Avalanche.report](https://avalanche.report), CC BY 4.0. Lus par `voisins.mjs`, sans clé. La source doit rester citée sur chaque fiche.
- `exemple-fictif.mjs` : bulletin fictif, réservé aux tests.

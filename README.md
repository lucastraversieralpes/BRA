# Risque d'avalanche

Site indépendant qui présente les bulletins d'estimation du risque d'avalanche (BRA) de Météo-France pour les Alpes du Nord. Seul le bulletin officiel de Météo-France fait foi.

## Fonctionnement

`build.mjs` récupère les bulletins et fabrique une page unique, `public/index.html`. GitHub Actions le relance plusieurs fois par jour et publie la page sur GitHub Pages. La clé d'API n'est jamais dans le code ni dans la page.

Si aucun bulletin n'est reçu, la page déjà en ligne est conservée. Un bulletin dont la validité est dépassée est signalé en rouge.

## Installation

1. Settings > Secrets and variables > Actions > New repository secret : nom `METEOFRANCE_API_KEY`, valeur : la clé « API Key » du portail Météo-France.
2. Settings > Pages > Source : GitHub Actions. C'est cette étape qui permet la mise en ligne.
3. Actions > Mettre à jour les bulletins > Run workflow.

GitHub suspend les tâches planifiées d'un dépôt public après 60 jours sans activité. Pour les relancer : Actions > Mettre à jour les bulletins > Enable workflow.

## Développement

Node 20 ou plus, sans dépendance.

- `node build.mjs --demo` : données fictives, dans `apercu/`
- `METEOFRANCE_API_KEY=... node build.mjs` : vrais bulletins, dans `public/`
- `node --test` : tests

Pour ajouter des massifs, compléter `massifs.mjs`.

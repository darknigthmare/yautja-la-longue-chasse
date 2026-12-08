# Structure de production V0.5

- runtime autonome : `JOUER_PREDATOR_HOPPER_V0_5.html`
- sources modulaires : `src/`
- données : `data/`
- manifeste : `manifest.json` — version 0.5.0
- assets planifiés : `assets/manifest.json` — 96 éléments
- QA structurelle : `tools/verify_dlc.py`
- QA navigateur : `tests/browser_qa.py`, résultat `docs/QA_BROWSER_V0_5.json`
- QA installation : `docs/QA_INSTALL_V0_5.json`
- captures : `report/screenshots/` — 18 vues générées par la QA
- installation privée : `install/`

La sauvegarde V0.5 utilise `yautja.longhunt.dlc.hopper.v05`. Le module ne requiert aucune mutation du build public et son manifeste interdit le déploiement public.

## Règles de production

1. Les données de scénario restent séparées du moteur.
2. Chaque future illustration doit être un asset séparé, sans pixels officiels embarqués.
3. Les scènes inventées doivent conserver le marqueur `original` ou `mixed` dans les données de campagne.
4. Le destin final est vérifié automatiquement par la QA et ne dépend jamais de la difficulté.
5. Les mécanismes de bruit/chaleur sont des abstractions de jeu et ne doivent pas être présentés comme des données canoniques.

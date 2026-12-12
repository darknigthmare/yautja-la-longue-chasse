# Réserve médicale — preuves locales avant publication

Ces preuves accompagnent le source préparé sur `52666602d9a6139014d5520b20b65cabb2af5944`.
Elles ne constituent pas une qualification distante ni une admission d’inventaire.

## Résultat final exécuté

- Domaine médical `domain-04` : **16 tests réussis**.
- Cargo historique, recharge Wolf et intégration V4 `regressions-02` : **35 tests réussis**.
- Total : **51 tests réussis**, aucun échec, annulation ou saut.
- Exécution séquentielle, heap Node 768 Mio, `GOMAXPROCS=2`.
- Les tests utilisent le moteur, le codec, le writer et la réconciliation réels.
- Le soin est réellement consommé puis terminé ; les blessures et camps préparés sont déclarés.
- Les retours médicaux sont des abandons, pas de nouvelles extractions physiques.

## Tentatives conservées

`domain-01` s’arrête lorsque le service esbuild disparaît. `domain-02` conserve
5 réussites et 10 échecs : le lecteur de sauvegarde protégeait encore tout cargo
supérieur à V1. Le raccord accepte désormais V2 et protège V3. `domain-03`
réussit 15 tests, puis `domain-04` ajoute la borne du premier checkpoint et son
cas réel. Les deux journaux de régression sont conservés sans addition de leurs
comptages.

Le navigateur local a été arrêté par `SIGKILL` après 6,34 secondes, avant tout
contrôle de parcours. Le reçu décrit la précondition effectivement produite,
le profil du processus et les limites de l’observation. Aucun succès navigateur,
crash Chromium précis ou échec métier n’est déduit de cette interruption.
La recette relue est raccordée à la CI pour son exécution sur le commit publié.

`root-local-checks.json` est un reçu dérivé des résultats d’outils : transformation
TSX isolée réussie, lint ciblé tué avec le code 137 et sans sortie. Il ne se
présente pas comme un journal brut ni un typage complet.

Le manifeste ci-dessous atteste seulement les octets de ces fichiers. Aucun
inventaire runtime officiel n’a été généré ou modifié localement. Les archives
compressent les journaux sans changer leur contenu décompressé.

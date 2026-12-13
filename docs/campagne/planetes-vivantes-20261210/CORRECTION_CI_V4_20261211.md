# Correctif de qualification V4 — 11 décembre 2026

Le source [`d0029e98`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/d0029e98450a982659b99e319528736cbfd984e3)
a réussi 513 tests/28 suites et les parcours historiques 56/106/111. Deux contrôles
ont révélé des corrections nécessaires : le typage complet de la progression et
des harnais historiques, puis la réponse au favicon implicite de la recette V4.
Les [preuves et leur portée exacte](v4/correction-ci-20261211/README.md) conservent
ces échecs et les validations ciblées du correctif.

Cinq fichiers de code/test sont concernés : le lecteur de progression V4 et son
test de refus, les deux expressions de construction V3 dans les fixtures cargo et
recharge, et la seule route favicon 204 de la recette V4. Les gardes JSON, de
persistance, d'assets, de console et d'inventaire restent actives. Les 11 tests du
domaine, le lint et la sonde HTTP ciblée passent. Le total CI attendu reste 513 ;
les nouvelles formes JSON invalides enrichissent un test existant.

La correction du lecteur change l'arbre applicatif. Le candidat officiel d002
`e9787354…` est conservé comme diagnostic et ne sera pas admis pour cette nouvelle
source. Son propre typage complet, sa construction Next, son navigateur V4 et
son candidat officiel doivent être produits après publication. Les 92 tests locaux
et les tentatives navigateur du premier gel restent des preuves de leur source
historique ; ils ne sont pas réécrits pour annoncer un succès du correctif.

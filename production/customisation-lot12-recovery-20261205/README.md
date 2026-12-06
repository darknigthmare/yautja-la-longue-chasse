# Reprise de la sélection courante LOT11–12 — 5 décembre 2026

La branche de récupération avait repris LOT10. La livraison productrice
`6198593cf9357e267ae1f0a8d03ce7171a7dd69a` apporte deux nouvelles sources toujours
actives : le module de canon de poignet Assassin (LOT11) et la face équipée de
Greyback (LOT12). Les deux PNG sont copiés à leurs chemins publics natifs, sans
modification de pixels : **3 229 340 octets**.

Le producteur a également archivé six études en tenue humaine anthracite.
Quatorze de leurs vues étaient déjà dans la galerie : une LOT08, cinq LOT09 et
huit LOT10. `existingRecordsToArchive` contient leurs identifiants, les raisons
exactes du producteur et le commit de cette décision. Les anciens JSON et leurs
preuves ne sont pas réécrits. L'intégration de la galerie utilise ces décisions
pour sa sélection courante et conserve l'accès historique séparé.

Les six angles LOT11 et la tentative Berserker LOT12 déjà archivés chez le
producteur ne sont pas recopiés. Leur identité, SHA-256, blob Git et motif sont
consignés dans `excludedProducerImages`. Ce sont sept images existantes dans
Git, distinctes des demandes bloquées n'ayant produit aucune image.

## Contenu et vérification

- `manifest.json` : sélection, quatorze décisions d'archivage, sept exclusions,
  empreintes des trois catalogues antérieurs et provenance de quinze fichiers.
- `source-records/` : treize fichiers de métadonnées et documents repris à
  l'octet du commit producteur, sous une racine isolée. Les rapports du
  producteur gardent leurs dates et leur portée historique.
- `image-integrity.json` : décodage PNG, dimensions, alpha et marges mesurées
  pendant cette récupération. Aucun enregistrement ou nettoyage d'image.
- `visual-review.json` : inspection des deux images récupérées, distincte des
  revues artistiques historiques du producteur.
- `recover.py` : reproduction de la copie depuis le commit épinglé, sur le
  point de départ `aa40d5039fa6d96a8cece63963ddfe8d84945886` uniquement.

Vérification ciblée :

```bash
node --test tests/customisation-lot12-recovery-20261205.test.mjs
```

Les quatre tests vérifient les deux PNG décodés, l'égalité SHA-256/blob Git,
la sélection actuelle contre les politiques du producteur, la conservation
des trois catalogues historiques et les quinze fichiers de provenance. Ils
ne constituent pas une recette navigateur ni une certification visuelle.

## Contrat de raccordement

`app/game/data/archiveRecoveredCustomisationPr257Lot12.json` suit les données
de la bibliothèque V85. Le pack
`customisation-lot11-12-pr257-sources-20261205` contient une source d'équipement
et une référence de corps, toutes deux statiques. Les pivots, bindings,
enregistrements de rig et profils exécutables du producteur restent uniquement
dans ses snapshots de provenance ; ils ne sont pas ajoutés aux entrées de la
galerie.

Greyback est une étude individuelle. Elle ne représente pas tous les Anciens,
ne complète pas un rig à quatre angles et n'est pas déclarée équivalente à
l'ancien gabarit d'entraînement. Le module Assassin ne comprend ni bras,
ni main, ni grand brassard. Le gameplay de #257 reste un chantier distinct.

Consignes consultées : `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`,
`docs/yautja-visual-fidelity-rule.md`, documentation locale Next `public-folder`,
guides `custom-engines` et `create-game-assets` au commit source
`19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`.

Les statuts `generated-unvalidated`, `not-certified-1-to-1`,
`rigReady: false`, `animationReady: false` et `humanArtValidated: false`
sont conservés. Une copie exacte vérifie la récupération de la source ; elle
ne vaut pas homologation artistique ni intégration d'une campagne complète.

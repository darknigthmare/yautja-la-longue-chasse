# Homeworld V241 — accès aux sources publiées

Cette récupération reprend la livraison artistique de la PR255 au commit
`375c8ae621231ec6de12f810e41655ec849e283c`, après le précédent relevé
`730bf15ae36594d05bce5d698f5c85f273a2fde0`. La destination part du commit
`8b944fe2279e57c050df19138501dbbfb99a8b87` de la PR256. Il s’agit d’une
livraison Git, sans nouvelle archive RAR ou ZIP et sans nouvelle génération.

## Sélection et portée

Les **29 images uniques** totalisent **10 137 399 octets** :

| Nature | Nombre | Octets | Accès |
| --- | ---: | ---: | --- |
| Composants WebP sans perte | 24 | 2 385 594 | Douze pièces de clan et douze pièces de grotte, avec leur planche PNG. |
| Planches PNG originales | 2 | 3 787 845 | Deux sources de douze composants, 1 448 × 1 086 chacune. |
| Compositions PNG | 3 | 3 963 960 | Références de 13, 17 et 45 pièces, sur leur fond sombre opaque. |

La galerie **Archives → Sprites** propose le pack
`homeworld-v241-pr255-sources-20261204`, avec le bouton
**Homeworld V241 · 24 WebP / 5 PNG**. Le sélecteur le nomme
**Homeworld V241 · 29 sources**. Les trois natures restent séparées dans les
groupes et les descriptions. Les 24 composants sont des décors fixes ; les deux
planches et les trois compositions restent des références.

Les compositions sont des exports déterministes du producteur, avec
redimensionnement cubique et positions arrondies. Elles ne sont pas des captures
du jeu ni trois nouveaux lieux jouables. Aucun moteur, placement, passage,
intérieur, collision, comportement, interaction ou sauvegarde de PR255 n’est
importé. Les pivots et échelles de ses documents restent documentaires.

Les deux anciennes images de style V231/V232 sont conservées comme liens Git
figés dans les fiches des planches. Elles ne sont ni copiées ni comptées dans les
29 images. Les dix JPG de QA du producteur restent exclus du catalogue artistique.

## Octets et provenance

- [source-delivery.json](source-delivery.json) définit la version, les comptes,
  les exclusions et la portée de l’import.
- [source-files.json](source-files.json) décrit **50 chemins installés**, issus
  de **45 chemins source** et de **44 blobs Git uniques**, avec tailles,
  empreintes, formats, dimensions et mesures alpha.
- [tree-comparison.json](tree-comparison.json) compare les 29 images aux
  **39 700 entrées** de l’arbre de départ, dont **39 696 blobs** : aucun chemin
  ou blob de ces images n’était déjà présent.
- [known-tree.json](known-tree.json) permet de réutiliser les objets Git déjà
  publiés. Les cinq miroirs PNG publics reprennent exactement leurs blobs natifs.
- [source-selection.json](source-selection.json) fixe la sélection et ses pins.
  [import-published-sources.py](import-published-sources.py) copie uniquement ces
  objets depuis un dépôt Git local fourni explicitement. Il refuse un fichier
  de destination différent et n’exécute aucun script du producteur.

Les PNG natifs restent sous `art-source/homeworld-instances-v241/` ; les WebP
gardent leurs chemins publics d’origine. Les cinq miroirs PNG nécessaires à la
galerie sont des liens physiques dans ce chantier pour économiser l’espace,
mais sont publiés comme des blobs Git ordinaires. Aucun réencodage, découpage,
nettoyage d’alpha ou retouche n’a été réalisé pendant cette récupération.

Les huit documents supplémentaires sous `source-records/` sont des instantanés
de provenance. Les trois fichiers TypeScript y portent le suffixe `.ts.txt`
pour conserver leurs octets sans les compiler comme du code de jeu actif.

## Conservation et vérification

[baseline.json](baseline.json) fixe les **2 804 fiches**, les **67 packs** et les
**2 804 entrées de codex** complets du commit de départ, dans leur ordre exact.
Les trois nouveaux packs V241, MMK et V236 sont exclus explicitement de ces
comparaisons historiques ; aucune préférence antérieure n’est modifiée.

Le test `tests/homeworld-v241-source-recovery-20261204.test.mjs` contrôle les
octets, les correspondances planche/composant, les trois compositions opaques,
les formats, l’exclusion des consommateurs PNJ et la conservation complète.
Le banc commun est prolongé dans
`scripts/qa-rts-v238-source-gallery-20261204.mjs --with-homeworld-v241`.
Son reçu final est [qa/gallery/result.json](qa/gallery/result.json) ; le contrôle
local et ses empreintes sont regroupés dans [verification.json](verification.json).
Le contrôle global des trois lots est distinct :
[root-verification.json](root-verification.json).

Les faibles franges colorées et pixels d’alpha résiduel des sources natives
restent visibles selon le fond de composition. Ils sont conservés sans
nettoyage. Les sources restent en attente de revue artistique humaine, avec
fidélité canonique 1:1 non certifiée. Une preuve d’intégrité ou de décodage ne
change pas ces statuts.

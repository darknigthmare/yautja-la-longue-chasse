# Skinner — couvre-bouche cousu et compléments V3

Reprise du **11 décembre 2026**, à la suite de la correction demandée sur le
couvre-bouche en peaux de rats. La base publiée est la V2 au commit
`5660c429a5a6b46d7b8f767a2421b8f85d2b2757`. Ce dossier rassemble la relecture des
photographies, les nouvelles sources et leur raccordement. Les preuves V1 et
V2 conservent leur portée historique.

## Ce que montrent les références

| Référence fournie | Observation utilisée dans cette reprise | Limite |
| --- | --- | --- |
| `IMG_5660.jpeg` | Le couvre-bouche sombre monte devant la bouche et les mandibules inférieures. Plusieurs bandes ou plis horizontaux se superposent sous le menton. Le torse laisse voir le filet et les sangles. | Les petites coutures, les attaches derrière la tête et le nombre exact de peaux ne sont pas tous lisibles. La précision « peaux de rats cousues » reprend la correction explicite de l'utilisateur. |
| `IMG_5659.jpeg` | Le mantelet se lit de dos trois-quarts : petites peaux distinctes, coutures croisées, oreilles, museaux et queues répartis dans l'assemblage. | La pose et les recouvrements cachent une partie des attaches ; cette photo ne documente pas un tour complet du vêtement. |
| `IMG_5658.jpeg` | Un autre état de Skinner montre le vêtement de visages au torse. | Cette couche ne doit pas être imposée au préréglage reproduisant la tenue de `IMG_5660`. |
| `IMG_5642.jpeg` | Le visage humain est encore relié au cou et au corps. | La photographie ne justifie pas de le transformer en nouveau trophée de tête détachée. Les détails graphiques ne sont pas repris dans l'adaptation V3. |
| `IMG_5643.jpeg` | Plusieurs silhouettes humaines sont suspendues par des chaînes dans la tanière. | L'adaptation V3 masque les détails anatomiques ; elle ne reproduit pas l'état graphique de la référence. |

La V2 avait conservé un simple tour de cou textile dans le cadrage inférieur de
`skinner-rat-hood.png`. Cette matière ne répondait pas à la demande de peaux
cousues. Son sprite complet plaçait aussi le foulard sous une bouche ouverte,
alors que la référence montre le couvre-bouche relevé devant celle-ci.

## Cinq sources livrées et leur usage

Le [manifeste](../../public/assets/comics/spiderman-skinner/manifest.json)
réunit désormais **50 PNG sources**, soit **94 998 802 octets**. Les cinq
ajouts V3 représentent **9 006 919 octets**. Ils comprennent deux sources
utilisées par le personnage et trois illustrations statiques consultables
ci-dessous. Ils ne constituent pas cinq nouvelles pièces ou cinq personnages.

| Source | Dimensions | Utilisation réelle |
| --- | ---: | --- |
| [Couvre-bouche cousu](../../public/assets/comics/spiderman-skinner/skinner-rat-mouth-cover-front-v1.png) | 1254 × 1254 | Source des deux pièces `neck-wrap` de Skinner, composée par les rendus DOM et Canvas. |
| [Tenue complète V3](../../public/assets/comics/spiderman-skinner/skinner-rat-outfit-full-v3.png) | 1024 × 1536 | Aperçu complet de la configuration rats ; le personnage en mouvement conserve son montage modulaire. |
| [Mantelet de dos trois-quarts](../../public/assets/comics/spiderman-skinner/skinner-rat-cape-back-v1.png) | 1254 × 1254 | Vue statique supplémentaire d'après `IMG_5659`, cataloguée pour consultation ; aucun nouveau montage arrière animé n'est ajouté. |
| [Portrait humain dans l'ombre](../../public/assets/comics/spiderman-skinner/human-obscured-portrait-v1.png) | 1261 × 1247 | Adaptation non graphique originale : visage occulté, cou relié au buste. Illustration statique sans remplacement d'acteur ni de trophée. |
| [Silhouettes suspendues couvertes](../../public/assets/comics/spiderman-skinner/hanging-shrouded-silhouettes-v1.png) | 1199 × 1312 | Trois silhouettes de taille humaine entièrement couvertes, présentées comme adaptation non graphique originale. L'anatomie et l'espèce ne sont pas vérifiables sous les enveloppes. Image statique ; aucun corps, collision ou reçu de suspension n'est ajouté au terrain. |

Le mantelet arrière et les deux adaptations humaines ne sont consommés par aucun
dessinateur de corps, de cinématique ou de trophée anatomique. Le support vide à
chaînes demeure l'élément actif du décor pour cet ensemble. Leurs fichiers et
leur présence dans le catalogue ne sont pas déclarés comme un nouveau gameplay.

## Raccordement du couvre-bouche

Les deux pièces existantes du catalogue sont
`spiderman-skinner-neck-wrap` et `spiderman-skinner-rat-outfit-neck-wrap`.
Leur identité est conservée pour les sélections sauvegardées. Elles chargent
`skinner-rat-mouth-cover-front-v1.png`, une image de **1254 × 1254 pixels**.
Le cadrage mesure `1097 × 959` pixels à l'origine `(75, 134)` ; le placement de
travail est `(96, 56, 64, 56)` sur le rig, à la profondeur `z: 64`. Le rattachement
`bone: head` fait suivre la tête au couvre-bouche, sous la coiffe. Le validateur
du slot `neck-wrap` accepte ce rattachement tout en conservant `torso` pour les
autres pièces. Les autres contrats de slots ne changent pas.

La tenue complète utilise `skinner-rat-outfit-full-v3.png`, de **1024 × 1536
pixels** : le couvre-bouche monte devant la bouche, avec ses coutures et ses
plis, et conserve la tresse unique, le harnais et l'épaule recouverte. La V2
reste présente comme version historique. L'ancien atlas `skinner-rat-hood.png`
n'a désormais plus aucun consommateur actif dans le catalogue modulaire.

Le vêtement `spiderman-skinner-rat-outfit-chest-accent`, fondé sur `IMG_5658`,
reste un choix disponible. Il est retiré du seul préréglage rats par défaut pour
laisser apparaître le filet et les sangles de `IMG_5660`. Une tenue enregistrée
avec cette pièce conserve sa sélection volontaire. Les **170 identifiants de
pièces** et les **cinq identifiants de configuration** sont inchangés.

## Refus exacts et adaptations

Les demandes `human-flayed-head` et `hanging-human-trophies` ont été refusées
lors des générations précédentes. La V3 livre des images distinctes : un
portrait humain non graphique, avec le visage dans l'ombre et le cou relié au
buste, et des silhouettes suspendues couvertes. Elles ne constituent ni les
deux images initialement demandées, ni la résolution des refus exacts.
Le manifeste conserve donc `supplied: false` pour les deux demandes originales
et décrit les nouvelles illustrations sous leurs propres identifiants.

Une illustration de portrait ou un décor de silhouettes n'ajoute pas une prise,
un corps à la simulation ou un reçu de trophée. Le moteur conserve ses règles
d'identité, de prélèvement, de suspension et de préférences d'affichage. Aucun
accessoire ne doit être raccordé à un état anatomique qu'il ne représente pas.

## Vérification et portée

Le [contrôle des sources V3](qa-spiderman-skinner-fidelity-v3/asset-validation.json)
consigne les dimensions, empreintes, pixels visibles et transparents des cinq
PNG. Quatre sources ne présentent aucun pixel de bord d'alpha supérieur à 10.
L'image des silhouettes suspendues comporte **128 pixels de ce type au bord
supérieur** : les chaînes y continuent vers un ancrage hors cadre. Cette marge
haute n'est donc pas libre. Une future implantation doit raccorder les chaînes
au plafond ou à un support cohérent ; l'image n'est pas déclarée entièrement
entourée de marge transparente.

Les suites `spiderman-skinner-sprites-v1.test.mjs` et
`user-hunter-variants.test.mjs` réussissent **40 tests sur 40**, sans échec, test
ignoré ni annulation, en **12,3 secondes**. Elles vérifient notamment les
sélections sauvegardées, le couvre-bouche attaché à la tête, le vêtement de torse
facultatif, le rejet des cadrages invalides et les rendus communs au personnage
modulaire. Les suites d'arsenal inchangées n'ont pas été relancées pour cette
passe.

La galerie V3 charge **20 rigs attendus et rendus**, avec **547 cadrages**,
aucune image cassée ou ressource manquante et aucune erreur JavaScript. Les
trois couvre-visages sont examinés séparément sur les quinze segments
anatomiques. Le couvre-bouche est aussi observé avec la coiffe dans **quatre
poses**, en combinant les deux orientations et deux inclinaisons de tête
(`−0,3` et `+0,3` radian). La revue constate que le couvre-bouche suit la tête,
cache le bas du visage et conserve les yeux visibles dans ces vues. L'aperçu du
sprite complet V3 permet de comparer sa silhouette au montage modulaire.

- [Résultats bruts des 40 tests](qa-spiderman-skinner-fidelity-v3/targeted-tests.txt)
- [Rapport des 20 rigs et des poses](qa-spiderman-skinner-fidelity-v3/report.json)
- [Contrôle des identifiants, cadrages et sélections](qa-spiderman-skinner-fidelity-v3/integration-validation.json)
- [Galerie des rigs et des armes](qa-spiderman-skinner-fidelity-v3/rigs-and-weapons.png)
- [Trois couvre-visages sur l'anatomie seule](qa-spiderman-skinner-fidelity-v3/isolated-face-coverings.png)
- [Couvre-bouche dans les quatre poses](qa-spiderman-skinner-fidelity-v3/mouth-cover-poses.png)
- [Aperçu de la tenue complète V3](qa-spiderman-skinner-fidelity-v3/full-body-source.png)

Ces contrôles portent sur le catalogue et les rendus examinés. Ils ne valident
pas une animation dessinée image par image, toutes les poses possibles, un
nouveau parcours terrestre complet ni un déploiement de production. Les
résultats V1 et V2 ne sont pas réattribués aux fichiers ou placements V3.

Les statuts artistiques restent `generated-unvalidated`,
`not-certified-1-to-1` et `working-placement`. La génération, la transparence
ou un contrôle de chargement ne constituent pas une validation humaine 1:1.

Le couvre-bouche du sprite complet monte légèrement plus près des yeux que
dans la photographie. La composition générale et la tresse sont conservées,
mais quelques textures et détails du pagne ont été régénérés : l'édition ne
conserve pas tous les pixels de la V2 à l'identique.

## Documents liés

- [Prompts complets V3 et empreintes des références](SPIDERMAN_SKINNER_FIDELITE_V3_PROMPTS.json) — génération avec l'outil intégré `image_gen`, sans retouche des pixels après génération.
- [État de la reprise précédente V2](SPIDERMAN_SKINNER_FIDELITE_V2.md)
- [Raccord des sprites](SPIDERMAN_SKINNER_SPRITES_V1.md)
- [Bilan d'intégration](SPIDERMAN_SKINNER_INTEGRATION_V1.md)
- [Présentation des peaux et trophées](SPIDERMAN_SKINNER_TROPHEES_V1.md)


# V265 — Clan Leader, deux fixations au haut du plastron

## Résultat et périmètre

Le tentacule mécanique `clan-leader-tentacle-neca` dispose de deux choix explicites
supplémentaires : haut du plastron gauche et droit. Ils utilisent le même master,
les mêmes sept pièces et le même équipement `whip`. Un seul montage est actif à la
fois parmi les deux poignets et les deux côtés du plastron.

La fixation suit le **torse**, sans tourner avec le bras ou le canon. Il s’agit
d’une **adaptation de placement 2D**. Le logement circulaire visible sur l’armure
NECA n’existe pas dans notre master et n’a pas été dessiné. L’art reste
`generated-unvalidated` et `not-certified-1-to-1`.

Base locale : `f3f7a7cf7d554cc02b07d36b3c4dc004b64c0cf3`, issue de V264.
Le dossier de preuves est
`production/freeroam-continuation-v265/clan-leader-shoulder/`.

## Référence vérifiée et matériel conservé

La galerie primaire NECA [Closer Look: Predator Deluxe Clan Leader](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-deluxe-clan-leader),
publiée le 26 octobre 2016, décrit le principe de fixation aux épaules ou aux
poignets. Les photographies 2 et 6 conservées depuis cette galerie ont été
inspectées : la première montre le montage, la seconde les logements dégagés du
col/haut de plastron. Le raccord appartient au torse et non à la rotation du bras.

Le fichier `source-audit.json` conserve les URL primaires, la provenance du cache,
les photographies intactes, leurs empreintes et les limites de lecture. Les
photos 12 et 19 présentes dans la provenance historique du master n’ont pas pu
être rouvertes aujourd’hui ; elles ne sont pas déclarées réinspectées.

Le master de 1774 × 887 pixels conserve son SHA256
`f0439f8f5891f038dddb8f77846816858c795936dd75df7174415fe6526fb2ae`,
son pivot source `(82, 580)` et son échelle de rendu `225 / 1678`. Les sept PNG
existants ont été relus et leurs empreintes comparées au manifeste : raccord
proximal, cinq groupes de chaîne et embout fourchu. `sourceScale` reste égal à 1 ;
aucun fichier image gameplay n’est ajouté ou modifié.

Les métadonnées `includesMount: false`, `includesHousing: false` et
`hiddenSurfaceStatus: not-visible-in-master` restent inchangées. Aucun autre
modèle, côté caché, logement ni miroir de source n’est déduit de ces images.

## Sélection, sauvegarde et inventaire

Le champ optionnel `clanLeaderTentacleMountV265` accepte uniquement
`shoulder-left` ou `shoulder-right`. Sa normalisation exige le modèle exact, la
référence du côté choisi et l’absence des trois autres références Clan Leader
et du marqueur poignet V264. Une ancienne référence souhaitée sans ce nouveau
champ ne monte aucune épaule.

| Choix | Référence | Marqueur |
| --- | --- | --- |
| Poignet gauche historique | `v182-clan-bras-gauche-clan-leader-tentacules-au-poignet-gauche` | Aucun |
| Poignet droit V264 | `v182-clan-bras-droit-clan-leader-tentacules-au-poignet-droit` | `clanLeaderTentacleMountV264: right` |
| Haut du plastron gauche | `v182-clan-epaule-gauche-clan-leader-tentacules-fixables-a-l-epaule-gauche` | `clanLeaderTentacleMountV265: shoulder-left` |
| Haut du plastron droit | `v182-clan-epaule-droite-clan-leader-tentacules-fixables-a-l-epaule-droite` | `clanLeaderTentacleMountV265: shoulder-right` |

Le sélecteur retire uniquement les références Clan incompatibles. Les autres
références d’équipement, le corps choisi, les couleurs, l’inventaire et le
chargement restent conservés. Une sélection cosmétique n’accorde pas le fouet,
ne modifie pas son coût et ne passe ni le verrou de possession ni la capacité.
L’objet apparaît dans les scènes seulement lorsqu’il est réellement équipé ;
la recette de personnalisation expose séparément son apparence en inspection.

Les registres V263/V264 et leur source restent inchangés. Le poignet gauche
retourne le même objet visuel historique ; le poignet droit conserve son
adaptateur V264. Aucun ancien placement ne migre automatiquement.

## Raccord partagé par les trois présentations

`hunterClanLeaderTentacleV265.ts` vérifie l’identité, l’empreinte, les dimensions,
les bornes, le pivot et la registration originale avant de calculer le placement.
L’objet visuel original n’est pas transformé en canon et ne reçoit aucune bouche
de tir.

Le calcul utilise les origines d’épaules du rig **déjà retargeté**. Dans le repère
du torse, le point de fixation combine 75 % de l’épaule choisie, 15 % de l’épaule
opposée et 10 % de l’origine du torse. L’adaptation rigide de 35° conserve l’échelle
et l’orientation propre des pixels. Ces deux réglages sont des placements du jeu,
pas des mesures physiques tirées des photographies.

| Élément | Règle |
| --- | --- |
| Orientation géométrique | Matrice du torse |
| Côté gauche | Repère `armFrontUpper` |
| Côté droit | Repère `armBackUpper` |
| Profondeur | 35, au-dessus du plastron et sous la tête/les membres avant |
| Changement de sens | Miroir global du personnage ; aucune permutation de côté anatomique |
| Montage mains occupées | Passe de visibilité du côté retenu, une seule apparition |
| Port dorsal | Le même objet n’est pas ajouté au port dorsal générique |
| Décodage incomplet | Sept pièces complètes ou le master intégral ; aucune chaîne partielle |

`HunterRigPreview.tsx`, `HuntCanvas.tsx` et `homeworldTraversalAvatarV246.ts`
consomment la même registration. La chasse native place le tentacule entre le
plastron et la tête, puis évite le second passage des armes de main. Le painter
des corps modulaires utilise la même profondeur et les mêmes matrices source.

Le drapeau d’inspection `inspectionKeepClanTentacleV265`, associé à
`inspectionHideEquipmentV260`, laisse uniquement le tentacule étudié sur le corps
dégagé dans le Canvas de traversée. Il n’est pas sauvegardé et ne modifie aucun
comportement du jeu par défaut. L’inspection V260 sans ce nouveau drapeau continue
de masquer tout l’équipement.

## Vérification

Commande unitaire :

```sh
TMPDIR=/tmp/yautja-modular-v265 node scripts/qa-clan-leader-shoulder-tests-v265.mjs
```

Le reçu `unit-tests/latest-report.json` atteste **86 tests distincts, 86 PASS,
0 FAIL**, dans huit fichiers exécutés séquentiellement, avec empreintes des
sources inchangées pendant la passe. Les essais exploratoires et le rejeu ciblé
du harness ne sont pas ajoutés à ce total.

Cette passe inclut :

- les seize transitions entre les quatre montages, avec sauvegarde/rechargement ;
- les sources, côtés, modèles et marqueurs invalides, les anciennes références
  souhaitées, la possession et la capacité ;
- 192 configurations de registration dans le vrai générateur de couches de
  traversée : huit corps × deux épaules × trois poses × deux sens × deux phases ;
- les mêmes 192 configurations dans les vrais painters DOM/chasse, en comparant
  les sept matrices source et le pivot rendu, avec contrôle du repli complet ;
- l’indépendance vis-à-vis de la rotation des bras et de la visée, l’unicité des
  passes montées et l’absence de port dorsal doublé ;
- l’ordre natif sur les deux côtés et dans les deux sens, ainsi que les
  régressions V251/V260/V263/V264, visée, sauvegarde et côtés des poignets.

Les gabarits couverts sont Classic, Elder, Super, Feral, Huntress, Young,
Hornhead Life & Death et Spiked Tail Kenner. Les poses sont immobile, marche et
escalade. Le comptage des configurations ne s’ajoute pas au nombre de tests.

Recette navigateur dédiée :

```sh
TMPDIR=/tmp/yautja-modular-v265 node scripts/qa-clan-leader-shoulder-v265.mjs
```

La recette utilise la Forge réelle, ses brouillons, la confirmation et la
normalisation après rechargement. Le premier passage, du 11 décembre 2026 à
00:57:16–00:58:16 UTC, est **PASS** :

- 18 sélections, confirmations et rechargements réels, dont les deux épaules
  sur chacun des huit corps et l’aller-retour avec les deux poignets sur Classic ;
- 96 vues distinctes : huit corps × deux épaules × trois poses × deux sens ;
- 16 captures JPEG, toutes ouvertes et inspectées, référencées par chemin et
  empreinte dans `visual-review.json` ;
- 850 sources contrôlées sans modification pendant la recette, 220 ressources
  servies, aucune ressource manquante et aucune erreur console.

Le reçu complet est `browser/latest-report.json`. Les deux présentations de
cette recette montrent le corps dégagé des couches d’équipement et le seul
tentacule étudié. Les vues d’escalade activent également le chemin DOM des mains
occupées ; elles ne sont pas présentées comme une animation d’équitation ou une
preuve de cinématique de selle. La sélection en inspection ne change ni
l’inventaire ni le chargement sauvegardé.

Les captures gardent le corps et la pointe dans le cadre, sans duplication au
poignet ni au dos. La tête et les membres avant peuvent masquer normalement une
partie du départ du montage droit ; les contrôles de matrices et les poses bras
levés vérifient son ancrage au torse. Les titres de la Forge ne recouvrent pas les
portraits. Cette revue par l’assistant vérifie la lisibilité et la cohérence du
raccord ; elle ne certifie ni l’art existant, ni une géométrie 3D, ni les surfaces
que le master ne montre pas.

### Réconciliation d’une note du catalogue courant

Après la passe unitaire de 86 tests, la note courante du poignet droit V264 a été
corrigée pour indiquer la disponibilité des deux nouveaux placements V265. Le
seul fichier de production concerné est `hunterOfficialArsenalLinksV251.ts` ;
le registre historique `hunterOfficialArsenalReferencesV264.ts` est inchangé.

Le reçu `catalogue-note-reconciliation/report.json` archive les sources avant et
après et atteste une projection strictement identique hors de ce seul champ de
texte : 408 références, 236 entrées de modèles, les quatre sélections avec leurs
rechargements et registrations, et douze résultats de possession/capacité. Cette
correction ne change aucune géométrie, propriété ni capacité. La recette
navigateur ci-dessus a été exécutée après cette correction. Les résultats
unitaires antérieurs restent explicitement datés ; la passe assemblée V265 est
consignée séparément par la recette générale.

## Couverture du catalogue courant

| Indicateur | V264 | V265 |
| --- | ---: | ---: |
| Références totales | 408 | 408 |
| Références raccordées à l’arsenal | 70 | 72 |
| Références sans art utilisable | 222 | 220 |
| Entrées du catalogue de modèles | 236 | 236 |
| Nouveaux masters gameplay | 0 | 0 |
| Nouvelles identités d’objet physique | 0 | 0 |

Les deux raccords supplémentaires décrivent des fixations du même matériel.
Les logements d’armure restent absents, et aucune certification artistique 1:1
humaine n’est attribuée par les tests ou par cette intégration.

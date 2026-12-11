# City Hunter — étude du canon à support court V261

## Résultat

V261 ajoute une **étude générée distincte** : `city-neca-short-mount-study-v261`.
Le canon, un montant court et son pied sont réellement présents dans le nouveau
PNG et raccordés au rig. Le choix se trouve dans **Forge → Catalogue des pièces
→ Plasmacaster**, sous « City Hunter — étude du canon à support court ».
Sa référence exacte est `city-neca-short-mount-study-v261-reference`.

Le modèle HCG `city-plasma-caster`, sa référence V259, son master et ses deux
pièces restent inchangés. Cette nouvelle étude n'atteste pas un bras articulé
fidèle au film : elle conserve `generated-unvalidated` et
`not-certified-1-to-1`, dans les données comme dans le catalogue.

## Pourquoi produire une étude séparée

Les deux images City récupérées ont été inspectées avant la génération.
Elles ne constituent pas des sources canoniques.

| Source générée fournie | Pixels réellement présents | Décision |
| --- | --- | --- |
| `Canon plasma d’épaule du City Hunter.png`, Library `libfile_d90bbea014dc8191a514d486b271ed8c`, 1536 × 1024 | Pied, lien diagonal nervuré et deux pivots ronds ; deux grandes ouvertures rectangulaires superposées sur le canon | Support visible, mais cette forme et cette façade ne sont pas confirmées par les vues NECA/HCG inspectées. Image écartée pour cette intégration. |
| `Canon plasma d’épaule compact du City Hunter.png`, Library `libfile_5f08cdd71b408191a4fe745501e52ba4`, 1402 × 1122 | Grande ouverture oblongue, petit port rond adjacent, ergot sous le corps ; aucun bras complet ni pied | Référence de carénage, matière et façade pour une nouvelle adaptation ; aucun support complet prétendument extrait de cette image. |

Empreintes des sources fournies :

| Source | SHA-256 |
| --- | --- |
| Grande image avec bras diagonal | `0834e755717613c80ae5831f7d8574c89681de1fe7dbb76ad8e028b32e167db1` |
| Canon compact | `1288016889c3322a060fb5fe74ef78f69cd54880af447d5d2387a638877bda4b` |

La [vue arrière officielle NECA Ultimate City Hunter](https://store.necaonline.com/cdn/shop/files/Ultimate_City_Hunter18.jpg),
dans la [galerie du fabricant](https://store.necaonline.com/products/predator-7-scale-action-figure-ultimate-city-hunter),
montre une attache courte presque verticale sous le canon, au-dessus du
plastron dorsal. Le raccord inférieur est en partie masqué par l'armure.
Cette photo de figurine ne donne ni dimensions physiques, ni faces cachées,
ni course télescopique. La forme exacte du pied et les nervures de l'étude
V261 sont donc des choix générés, et non des relevés mesurés sur la photo.

La [réplique HCG distribuée par Sideshow](https://www.sideshow.com/collectibles/predator-predator-2-plasmacaster-hollywood-collectibles-group-913348)
montre le canon sur un socle de présentation ; ce socle n'est pas un support
d'épaule. La [description du costume vendu par Heritage](https://entertainment.ha.com/itm/movie-tv-memorabilia/costumes/predator-2-tcf-1990-kevin-peter-hall-city-hunter-predator-action-head-appliance-and-armor-ensembl/a/7332-89813.s)
mentionne un canon en mousse fixé par une vis. Elle n'établit pas le mécanisme
de la version animatronique. Le [document de production Stan Winston](https://www.stanwinstonschool.com/blog/predator-2-movie-predator-weapons)
consulté ne fournit pas, dans les vues inspectées, le détail complet nécessaire
à une certification de l'articulation.

Les URL, empreintes des fichiers consultés, observations et limites figurent
dans [source-audit.json](../production/freeroam-continuation-v261/city-support/source-audit.json).

## Génération et découpe native

Deux appels à l'outil intégré `image_gen` ont produit l'assemblage puis une
passe de détourage. Le master retenu est un PNG RGBA de 1536 × 1024,
1 686 856 octets, SHA-256
`308db4fd3b4523666df7e7bfdeb8ec39dd8d817dcdb744f472a1abbea2d87b99`.

Une troisième demande, destinée à obtenir une vue plus latérale, a été
refusée par le filtre de génération en sortie (`illicit`, requête
`d1210ada-cd94-4294-a4b4-ea53575f2378`). Elle n'a produit aucun fichier et n'a
pas été réessayée. La vue trois-quarts déjà acceptée est conservée et signalée
comme limite artistique. Les prompts exacts et les trois résultats sont dans
[generation-prompts.json](../production/freeroam-continuation-v261/city-support/generation-prompts.json).

Le master reste intact dans
`public/assets/produced-arsenal/city-neca-short-mount-study-v261.png`.
Le script `scripts/build-city-short-mount-v261.mjs` extrait uniquement les
trois rectangles suivants avec Sharp. Il ne nettoie pas l'alpha, ne change pas
l'échelle et ne redessine aucune surface.

| Pièce | Rectangle natif `(x, y, largeur, hauteur)` | Parent | Joint |
| --- | --- | --- | --- |
| `mounting-foot` | `(0, 744, 1536, 280)` | Racine du kit | Fixe |
| `short-post` | `(0, 642, 1536, 102)` | Pied | Fixe |
| `cannon` | `(0, 0, 1536, 642)` | Montant | Fixe |

Ces rectangles partitionnent tous les pixels du master, y compris les RGB
invisibles et les quelques résidus alpha très faibles. Leur recomposition
donne **zéro écart sur chaque canal RGBA des 1 572 864 pixels**. Les trois
fichiers se trouvent dans
`public/assets/modular-weapons/city-neca-short-mount-study-v261/`.
La découpe ne prétend pas disposer de faces cachées : elle reste fixe à tous
les états de déploiement, recul ou attaque. Le moteur peut déplacer l'ensemble
avec la visée, mais aucun mouvement interne de charnière n'est inventé.

Les mesures et empreintes des pièces sont enregistrées dans
[native-extraction.json](../production/freeroam-continuation-v261/city-support/native-extraction.json).
Le script produit aussi des enregistrements à relire dans
`integration-records.json` ; il ne réécrit pas les catalogues globaux.

## Raccord et comportement

Le pied visible fournit le pivot natif `(512, 802)`. La bouche est mesurée au
centre de la grande ouverture visible, `(1094, 529)`. Ce n'est pas un point
déplacé sur le bord du sprite pour simuler un profil latéral.

L'échelle de travail est uniforme : 95 unités du rig pour les 1190 pixels de
largeur de la silhouette à alpha ≥ 24. Elle n'exprime aucune dimension physique.
Le pied se raccorde à `armFrontUpper`, par le contrat des assemblages complets
déjà employé dans `producedArsenalCasterRegistration`.
`includesMount: true` désactive le montage générique pour **cette étude seule**.
Le groupe se dessine derrière le corps ; son pied et son montant peuvent donc
être partiellement occultés par le torse ou les dreadlocks.

Le modèle reste lié à la famille existante `plasma-caster`. Il conserve les
conditions d'acquisition, l'énergie, la charge, les dégâts et le profil de tir
de cette famille. La sélection de la référence et du modèle écrit dans le
propriétaire `appearance`, puis utilise la confirmation et la normalisation
de sauvegarde existantes. Elle ne modifie ni l'inventaire ni l'emport.
Les deux références City ne s'acceptent pas mutuellement comme modèles.

Le catalogue passe de **407 à 408 références** et de **57 à 58 raccords
arsenal**. Les 239 références seules, dont 5 études et 234 éléments manquants,
ne diminuent pas : l'ajout est une adaptation explicitement séparée, sans
reclasser une source canonique incomplète comme terminée.

Aucun helper de renderer, animation corporelle, ancrage historique HCG ou
consommateur Canvas n'a été changé pour imposer cette intégration.

## Vérification

`tests/hunter-city-support-v261.test.mjs` vérifie les identités séparées, les
empreintes, la reconstruction pixel à pixel, l'absence de mouvement interne,
la sélection/restauration sur trois morphologies, le verrou d'acquisition et
30 configurations d'ancrage et de visée. Ses quatre tests passent.

Le lot catalogue V251/V259/V260/V261 passe **24/24**. Son premier passage
avait relevé trois anciennes attentes de total (407, 57 et 44 références
directes) ; elles ont été actualisées à 408, 58 et 45. Ce premier résultat
reste dans `catalogue-tests.tap`, et le dernier passage corrigé dans
`catalogue-tests-valid-poses.tap`. Aucun ancien reçu V258/V259/V260 n'a été changé.

La suite entière `tests/produced-arsenal-aim.test.mjs` passe **26/26**, sans test
ignoré. Le nouveau cas compare les vrais renderers DOM et Canvas sur **108
configurations** : Classique, Super et Hornhead ; deux orientations ; repos,
course et escalade ; trois angles de visée ; deux échelles. Il contrôle le
contact du pied, l'échelle uniforme, l'origine réelle du tir et l'absence du
montage générique. La suite teste désormais les **42 canons natifs** avec bouche
déclarée. Le contrôle historique du canon HCG reste passant.

La recette `scripts/qa-city-support-v261.mjs` emploie les véritables composants
de Forge et leurs actions. Elle passe :

- **6 parcours** de sélection, confirmation, sauvegarde et rechargement : les
  deux choix City sur Classique, Super et Hornhead ;
- **12 vues supplémentaires**, course et escalade, sur les trois
  morphologies dans les deux orientations ;
- **18 captures**, 92 ressources graphiques observées, 833 sources du bundle
  fingerprintées, aucune erreur de page, ressource manquante ou source modifiée
  pendant la recette.

Le reçu `13-13-07-073Z` a ensuite été **partiellement invalidé** : la fixture
employait `crouch`, qui n'appartient pas à `HunterRigPose`. Ses six vues portant
ce nom affichaient la pose par défaut. Les six parcours de sauvegarde et les
six vues d'escalade restaient observés. La fixture a été corrigée vers `run`,
une vraie pose du rig, puis la recette entière relancée. Le reçu initial et
ses captures restent inchangés ;
[pose-harness-correction.json](../production/freeroam-continuation-v261/city-support/pose-harness-correction.json)
enregistre précisément la correction, sans modifier le runtime.

Le passage `13-21-08-187Z` corrigeait les poses, mais laissait le gantelet et
le filet natif dans le portrait. Il reste conservé. La dernière passe applique
`traversalInspectionAppearanceV260` à une copie de l'apparence destinée au seul
portrait : elle retire les pièces modulaires d'équipement, tout en conservant
l'anatomie et le canon sélectionné. Les propriétés `showArmor`,
`showNativeArmor` et `showGauntlet` sont désactivées. Un filtre CSS limité à ce
portrait masque les éléments `net-*` et `fishnet` avec `display: none` ; il ne
déplace aucun os et ne change aucune dimension d'image. L'apparence logique
de la Forge, les sources illustrées dans son catalogue et la sauvegarde restent
celles du parcours d'origine.

Le reçu distingue les **calques absents** des **nœuds seulement invisibles** :
aucun calque d'armure ou de gantelet n'est émis dans les 18 portraits ; les 12
nœuds de filet de chacun des portraits Classique et Super restent dans le DOM,
mais leur visibilité effective et leurs dimensions nulles sont vérifiées.
Hornhead n'émet aucun nœud de filet. Aucun calque d'équipement accessoire
visible ne subsiste ; le canon demeure visible dans chaque cas. Les calques
visibles et masqués sont consignés séparément dans l'evidence de chaque vue.
[inspection-presentation-correction.json](../production/freeroam-continuation-v261/city-support/inspection-presentation-correction.json)
décrit ce filtre de présentation et son périmètre. Cette amélioration n'a
modifié aucun fichier du runtime de jeu.

Reçu final avec inspection dégagée, six parcours et douze vues `run`/`climb` :
[attempt 2026-12-10T13-32-31-389Z](../production/freeroam-continuation-v261/city-support/browser/attempts/2026-12-10T13-32-31-389Z/report.json).
Le premier essai `13-08-48-397Z` reste conservé : cinq blobs historiques du corps
Super étaient présents dans l'arbre Git mais absents de la matérialisation
locale. Ils ont été récupérés sans changement depuis le dépôt promisor et
leur SHA Git a été vérifié ;
[environment-restoration.json](../production/freeroam-continuation-v261/city-support/environment-restoration.json)
enregistre cette restauration. Cet échec n'est pas présenté comme un défaut
du runtime ou effacé par le nouveau reçu.

L'inspection directe des trois captures de sélection de l'étude et de trois
vues de course/escalade confirme des raccords dégagés, sans armure, gantelet
ou filet visible dans le portrait, un détourage propre en composition alpha
réelle et un assemblage court, sans second support générique. La vue
trois-quarts, les proportions générées, le recouvrement local par les dreadlocks
et les surfaces non attestées restent des limites artistiques. Cette recette
isolée ne remplace ni un parcours de campagne, ni une validation humaine 1:1.

ESLint ciblé : zéro erreur, zéro avertissement, y compris les deux fichiers
de recette après cette amélioration de présentation. Les suites catalogue et
visée ci-dessus n'ont pas été relancées pour cette modification de fixture ;
leurs sources de runtime restent inchangées. Aucun build complet,
commit ou publication n'a été effectué dans ce périmètre.

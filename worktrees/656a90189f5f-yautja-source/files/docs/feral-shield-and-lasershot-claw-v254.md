# V254 — bouclier gauche Feral et main interchangeable Lasershot

Base inspectée : `f42716b0187e5d555828020953809e407c070e6e`, 9 décembre 2026.

## Identité des sources et portée

Cette passe raccorde trois références déjà recensées par le suivi V253 : les deux états du **même bouclier Feral** et la **main gauche mécanique Lasershot**. Les trois PNG antérieurs restent inchangés. Une pose de préhension Lasershot est produite à partir de sa source ; elle demeure distincte de l'original libre. Toutes les images gardent `generated-unvalidated` et `not-certified-1-to-1`.

Les [notes IllFonic 3.00](https://predator.illfonic.com/news/patch-notes-3-00/) établissent le port du bouclier au bras gauche et décrivent une surcharge d'énergie dans *Predator: Hunting Grounds*. La [bible V184](customisation-yautja-v184-official-gaps.md) distingue déjà cette règle PHG de son absence dans La Longue Chasse. L'[annonce NECA du 9 septembre 2019](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1) confirme une main griffue **gauche** interchangeable et articulée. C'est une référence de figurine Kenner/NECA, pas une opération médicale ou une nouvelle capacité de combat.

Le rig de la branche nomme les découpes gauches `Back`, comme l'explique `hunterMountedPose.ts`. Le bouclier appartient donc à `armBackLower` et la griffe à `handBack`. Le retournement du personnage reflète le même assemblage ; il n'ajoute pas une deuxième main ou un support droit.

## Bouclier : la vraie parade possède l'état

La chasse possède déjà une commande complète : **visée + mêlée au sol** appelle `playerMeleeParry` dans `HuntCanvas.tsx`. Le combat existant dépense 8 points d'endurance, déclenche une phase de 0,24 s dont 0,14 s de fenêtre utile, puis respecte une recharge de 0,52 s. Un impact réussi consomme cette parade et ouvre la riposte existante. Ces valeurs sont celles de la branche inspectée, pas de nouvelles règles V254.

`feralShieldStateV254` lit ce propriétaire. La parade déploie le disque ; son expiration ou sa consommation replie la manchette. Le choix sauvegardé « bouclier déployé » reste une identité documentaire et n'impose jamais une défense permanente. Hors chasse, la manchette est repliée. Un inspecteur peut demander explicitement un des deux états ; les mains occupées, la montée et l'extraction restent repliées.

`feralShieldJointRotationsV254` fournit uniquement les rotations additives de l'épaule et de l'avant-bras gauches. Elles sont appliquées avant `solveHunterRig` et le retargeting. Elles ne modifient pas les collisions, les dégâts, l'énergie, le coût de parade, ses fenêtres ou son propriétaire. Aucun objet d'inventaire n'est accordé par le sélecteur d'apparence.

Les images de manchette en trois quarts et de disque frontal sont deux poses complètes. La passe n'invente aucune cinématique de lamelles à partir de pixels fusionnés. Leur centre de mécanisme utilise le **même point du même avant-bras**. La bouche distale de la manchette est en plus alignée sur le poignet résolu. Chaque source conserve ses proportions par une échelle uniforme. La manchette remplace le gantelet/carter du même côté ; les lames réellement équipées restent disponibles hors de la pose de parade.

## Lasershot : remplacement complet et prise réelle

L'ancien registre range cette référence dans `trophee`. Cet ID et cette clé de sauvegarde sont conservés pour retrouver les choix existants, mais son rôle de rendu est explicitement `hand-replacement`. Le helper ne l'attache pas à la ceinture : il remplace la **main arrière et le gant arrière ensemble**, ainsi que l'éventuelle main de préhension organique. Les choix de pièces précédents restent enregistrés et réapparaissent au retrait.

La source libre montre une rotule et un pion de figurine. Son calque applique un plan de raccord au poignet à `y=1098` : l'image originale reste intacte, tandis que le bas masqué n'est pas présenté comme de l'anatomie. Le poignet mécanique est le socket, pas l'ancien pivot de présentation placé sur le pion. La pose de prise générée possède un bord de poignet métallique et aucune poignée dessinée.

| Pose | Dimensions source | Socket source | Contact de préhension |
| --- | --- | --- | --- |
| Libre, original conservé | 1149 × 1369 | (515, 1098) | Aucun |
| Prise V254, génération distincte | 1085 × 1450 | (486, 1166) | (744, 754), dans l'ouverture transparente |

Les deux sockets se projettent sur `handBack`. Leur largeur de raccord est la même dans les unités du corps, proportionnelle à la longueur d'avant-bras déjà retargetée. Il n'y a pas de fondu entre deux mains ni de retour à une main organique pendant les interactions.

`lasershotClawStateV254` choisit la prise lorsque la main gauche est réellement occupée, pendant les prises de monture, l'escalade ou l'extraction. Le solveur monté doit recevoir `lasershotClawGripContactOffsetV254(appearance, frameRetargeté)` **avant** de calculer les contacts. Ce point diffère de l'ancien offset d'une main organique. Le renderer et le solveur utilisent ainsi exactement le même évidement de la source.

Hors monture, `fitLasershotClawContactV254` ajuste seulement les rotations du bras gauche à une **cible monde explicite**, après le retargeting. Il conserve les longueurs et le socket du poignet, choisit la solution de coude la plus proche de la pose courante et laisse les autres os/ancres inchangés. Une cible hors portée est refusée ; le helper ne rallonge pas le bras. `{ mounted: true }` et `{ shieldParry: true }` préservent les propriétaires de pose montés et de parade. Pendant la garde Feral, le renderer doit aussi désactiver la pose de visée à deux mains avant d'appliquer les rotations de garde.

L'adapter `lasershotPriorHandContactV254` retrouve le point mesuré de la main ou du gant précédemment choisi. Sa matrice conserve également l'ajustement d'une pièce empruntée à un autre corps. Le manifeste présent contient des prises mesurées pour les six familles natives et deux corps modulaires (`series02-rhino-rider`, `series02-biomech-rider`). Un autre gant modulaire renvoie `null` ; il ne reçoit pas un faux point natif. Le propriétaire d'une action peut toujours fournir sa vraie branche, poignée ou autre prise monde à l'IK de la nouvelle main. Le repli `(6,13)` est nommé `native-canonical-socket` et réservé au contrat natif documenté.

## Contrat de raccordement

Les fonctions ne créent aucun deuxième système de combat ou de préhension. Les renderers centraux restent propriétaires de la disponibilité des images, du chargement, de l'anatomie, du camouflage et des passes de profondeur.

| Besoin | Bouclier | Main Lasershot |
| --- | --- | --- |
| Sélection / retrait | `selectFeralShieldV254`, `clearFeralShieldV254` | `selectLasershotClawV254`, `clearLasershotClawV254` |
| Sources à charger | `feralShieldAssetsV254` | `lasershotClawAssetsV254` |
| État de présentation | `feralShieldStateV254` depuis `player.melee` | `lasershotClawStateV254` depuis l'usage de la main |
| Calque depuis un frame déjà retargeté | `feralShieldV254` | `lasershotClawV254` |
| Rendu Canvas | `drawFeralShieldLayerV254` | `drawLasershotClawLayerV254` |
| Rendu DOM/SVG | `FeralShieldLayerV254` | `LasershotClawLayerV254` |
| Suppression de calques précédents | `replacesUserSlot`, `suppressesWristbladeHousing`, `suppressesExtendedBlades` | `lasershotClawReplacesSlotV254`, `replacesMountedGrip` |

Les getters de sources refusent les IDs dupliqués, les empreintes, chemins, dimensions, références ou statuts remplacés. La nouvelle source de prise est enregistrée dans le manifeste **local de cet assemblage**, compilé avec le validateur existant `compileProducedArsenalCatalogue`. Elle n'est pas une nouvelle arme. Les adapters Canvas refusent les images non prêtes ou de dimensions incorrectes, héritent de l'alpha du propriétaire et restaurent le contexte même si le dessin échoue. Le renderer doit maintenir son traitement d'échec explicite avant de masquer l'ancienne anatomie.

## Vérification ciblée de ces modules

Commande exécutée :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/feral-shield-and-lasershot-claw-v254.test.mjs
```

Douze tests passent : identité et alpha, source libre et pion masqué, refus de substitutions, transitions de la vraie parade, raccords sur les corps disponibles, prise et miroir, IK de contact, refus d'un deuxième solve ou d'une cible impossible, sauvegarde/rechargement, état du contexte Canvas, source unique des composants DOM.

- 1 540 combinaisons corps/pose/direction/échelle, quatre assemblages par combinaison ; écart maximal des sockets : `1.1718571004216928e-13` px.
- 1 883 086 pixels de source d'alpha au moins 128 conservés sur les deux boucliers et la prise V254.
- Main libre : 335 297 pixels opaques conservés, 31 931 masqués sous le plan de poignet ; empreinte originale inchangée.
- 48 poses de soutien d'arme/escalade/extraction à contact antérieur mesuré raccordées, erreur maximale `1.7053025658242404e-13` px ; 288 cas sans contact de gant antérieur mesuré retournent explicitement `null`.
- 196 cibles de support monde explicites raccordées sur les 49 corps modulaires en escalade/extraction et dans les deux orientations, sans étirement de membre.
- Sauvegarde : références retrouvées, corps et overrides conservés, inventaire et loadout inchangés, bouclier replié à la reprise hors parade.

Le raccord monté central est également exercé par `tests/lasershot-mounted-contact-v254.test.mjs` : deux tests passent, dont 660 configurations réelles du solveur (55 corps, deux montures, trois actions, deux orientations). L'évidement dessiné de la griffe rejoint le contact calculé à `8.038873388460929e-14` px près ; le plus grand écart à la poignée cible est `1.6077746776921858e-13` px. Les calques de traversée ne contiennent qu'une main mécanique, sans main/gant/filet organique dupliqué, et un bouclier replié dans la seule passe `grip`. Le frame monté n'est pas résolu une deuxième fois au dessin. Cette vérification exécute la géométrie et les calques centraux ; elle ne remplace pas leur inspection dans le navigateur.

La première extension du test IK attendait à tort plus de 250 prises antérieures mesurées : son assertion de couverture a échoué avec 48 raccords réussis et 288 contacts non mesurés. L'inspection du manifeste a confirmé les seize images réelles et cette limite est conservée dans le reçu de vérification. La couverture finale distingue donc les anciens contacts mesurés des cibles monde explicites, sans inventer des mesures absentes.

Ces contrôles de source, de géométrie et de comportement des modules ne sont pas une preuve de clic dans la Forge ni une validation artistique humaine. Les parcours et captures des renderers intégrés appartiennent à la vérification globale V254 ; leur résultat doit être joint au commit effectivement testé. La nouvelle vue de prise reste une adaptation générée non certifiée 1:1.

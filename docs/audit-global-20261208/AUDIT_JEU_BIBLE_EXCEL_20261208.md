# Audit du jeu, de la bible et des classeurs

**8 décembre 2026. Dix priorités de production et de cohérence.**

Le principal besoin est de fermer des parcours jouables complets et leurs raccords. Le projet possède déjà de nombreux systèmes, des scènes et des sauvegardes. Les nouveaux catalogues et chapitres détaillent souvent la production à faire ; leur nombre ne mesure pas un pourcentage de jeu terminé.

## Périmètre et méthode

- Code de référence : `main` au commit `e8ef3b1fafe230ccb0c249ba14b1bea229cba762`. Bible lue : `1ff90dd377cb79971ffde64bb93fb046b233b470`.
- Classeurs réellement ouverts en lecture seule depuis le commit `5d78e6aca80488fe974664f5ca56e79dcc61de91`, avec empreintes ci-dessous. Leur état métier reste daté du **3 décembre**, sur la base `843c3e21` qu’ils indiquent.
- Les vingt PR de l’inventaire initial du 8 décembre ont été lues comme branches, avec SHA. Les fusions effectuées après ce snapshot doivent être consultées dans le bilan d’intégration de la même session ; elles ne réattribuent pas les preuves historiques.
- Audit de sources, tableaux et contrats. Aucun parcours navigateur, benchmark, examen artistique des sprites ou test de gameplay n’a été exécuté par cet audit.

## Ce que disent réellement les fichiers Excel

| Mesure | Résultat lu | Interprétation |
| --- | ---: | --- |
| Missions suivies | 68 | Lignes 5 à 72 de Campagne. |
| Raccordé | 67 | Un raccord de fiche ou un équivalent accepté ; les écarts propres à la fiche restent ouverts. |
| Mission partielle | 1 | R2-M017, ligne 21. Les acteurs/animations HuntCanvas et la qualification sur appareil physique restent ouverts dans le classeur. |
| Points transverses | 145 | Des systèmes et productions supplémentaires, pas 145 fonctionnalités achevées. |
| PR historiques suivies | 49 | Snapshot du classeur, distinct des vingt PR ouvertes au début de la présente session. |
| Références de preuves | 1 516 | Liens de provenance ; ils ne sont pas 1 516 nouveaux tests exécutés ici. |

Sources : [S01](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/production/INVENTAIRE_BIBLE_20261203.xlsx), [S02](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/production/YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx). Les statuts « QUALIFIÉ TECHNIQUEMENT · PÉRIMÈTRE LIMITÉ » du lot XX ne ferment ni la fidélité 1:1, ni toutes les campagnes, ni les appareils physiques.

## Les dix chantiers à avancer

L’ordre ci-dessous est une recommandation de production. Les premières tranches peuvent avancer en parallèle ; une dépendance de sauvegarde ou de propriété doit être réconciliée avant publication.

| Ordre | Chantier | Première tranche concrète |
| ---: | --- | --- |
| 1 | Inventaire fiable des assets | Réconcilier d’abord les 60 références biomask, puis un lot d’armes ou de pièces de corps. |
| 2 | Animation du chasseur modulaire | Un gabarit complet et cinq actions propres avant propagation aux morphologies. |
| 3 | Blessures et atelier de prothèses | Un bras blessé, un poste médical accessible, réparation et pose volontaire distinctes. |
| 4 | Expéditions et proies persistantes | Une grotte, une proie, un dépôt et un trajet aller-retour réellement joués. |
| 5 | Retour spatial et abordage | Un abordage avec un captif et un conteneur, une issue furtive et une issue sous sabotage. |
| 6 | Compagnons réellement disponibles | Deux compagnons, une réservation d’exercice, une blessure et un changement de coque. |
| 7 | IA, mémoire et alarmes locales | Deux cellules, un relais destructible et une seule escouade disponible. |
| 8 | Économie et services du clan | Un atelier, un spécialiste, un lot et un incident qui ferme puis rouvre le service. |
| 9 | Rites, honneur et justice | Un rite avec trois prises qualifiantes et une audience avec cas sans preuve, contrainte et acte établi. |
| 10 | Carrière The PIT | Une saison de six combats avec un roster réduit entièrement qualifié. |

### 1. Inventaire fiable des assets (AUD-01)

**État observé.** Le registre de personnalisation lu contient 406 références et le backlog 260 vues encore planifiées. #264 corrige séparément 46 faux manquants. Les classeurs du 3 décembre décrivent un état plus ancien que les branches du 8 décembre.

**Écart.** Un fichier présent, une référence de catalogue, une pose animée, un élément équipé et un visuel validé ne sont pas encore rapprochés dans une seule lecture à jour.

**Travail à réaliser.** Rapprocher les identités, fichiers, vues, pivots, états de production et SHA dans la page Dev et son export Excel.

**Recette de sortie.** Un même identifiant donne le même état dans la page Dev, le CSV et Excel. Une absence de fichier est détectée. Aucune ligne ne passe à validé 1:1 sans sa revue artistique.

**Fidélité et culture.** Conserver la source et la continuité de chaque entrée. Costume, individu et morphologie ne créent pas automatiquement une espèce.

Sources : [S01](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/production/INVENTAIRE_BIBLE_20261203.xlsx), [S02](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/production/YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx), [S04](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/docs/customisation-yautja-v181-source-inventory.csv), [S05](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/docs/customisation-yautja-v185-art-angle-backlog.csv), [S06](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e9adfef579b2b290d6e709976b3ee1d231e473d5/production/biomasks-editions/reconciliation-20261207.md). Branches du snapshot : [#231](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/231), [#252](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/252), [#264](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/264), [#265](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/265), [#280](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/280), [#282](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/282).

### 2. Animation du chasseur modulaire (AUD-02)

**État observé.** Le moteur possède un contrat de clips et de phases. Les branches #265/#267 étendent les variantes, le visage, le camouflage, le bond et les visions ; leurs rapports distinguent tests techniques et fidélité artistique.

**Écart.** La qualité des poses, des contacts au sol, des mandibules et de chaque pièce n’est pas acquise par un test de chargement ou une interpolation du rig.

**Travail à réaliser.** Qualifier le personnage de test sur marche, course, bond, réception et attaques, puis reporter les pivots et courbes sur les gabarits.

**Recette de sortie.** Cinq actions observées à vitesse normale et ralentie, pieds stables, mains sur les prises, pièces alignées et mêmes contrôles après reprise. Comparaison séparée des vues et du visage aux références.

**Fidélité et culture.** Respecter l’anatomie Yautja et la source de chaque variante. Le mannequin de test reste une création du jeu.

Sources : [S02](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/production/YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx), [S05](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/docs/customisation-yautja-v185-art-angle-backlog.csv), [S07](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/app/game/hunterSpriteMotion.ts). Branches du snapshot : [#265](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/265), [#266](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/266), [#267](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/267), [#268](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/268).

### 3. Blessures et atelier de prothèses (AUD-03)

**État observé.** Les soins, le Medicomp, les compagnons recovering/missing et les postes médicaux ont déjà des propriétaires. SYS-07 R3 reste une conception. #285 ajoute une admission physique des compagnons.

**Écart.** Il manque le parcours joueur complet qui relie lésion persistante, stabilisation, diagnostic, réparation ou pose choisie, récupération et retour à la chasse.

**Travail à réaliser.** Relier un atelier médical situé au registre de campagne, avec devis, confirmation et restauration fonctionnelle distincte d’une augmentation volontaire.

**Recette de sortie.** Une blessure reste après rechargement. Un soin refusé ne débite rien. La pose ne se fait qu’au poste réel. Un double clic ne double ni coût ni implant. Un choix de difficulté conserve une voie de récupération praticable.

**Fidélité et culture.** La réparation thérapeutique ne reçoit pas de malus automatique. Toute restriction d’augmentation doit être une règle de clan explicitement proposée et sourcée, pas un interdit universel inventé.

Sources : [S08](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md), [S09](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/planetInsertion.ts), [S15](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1f96b1326aa1ff1852fca38c043870f44c7b486b/docs/gameplay/soins-rapatriement-compagnons-v28.md), [S20](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md). Branches du snapshot : [#285](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/285), [#286](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/286).

### 4. Expéditions et proies persistantes (AUD-04)

**État observé.** preyContinuityEnabledV1 couvre Vey et Cryostalker ; la route R4 est spécifique à deux secteurs de Vey. Le chapitre SYS-03 propose une grotte à trois niveaux.

**Écart.** Cette livraison ciblée ne démontre pas une continuité générale des proies, charges, compagnons et accès entre régions et étages.

**Travail à réaliser.** Jouer une expédition à trois niveaux, suivre une proie identifiée, ouvrir une voie de repli et conserver les modifications lors du retour.

**Recette de sortie.** Reload à chaque seuil sans dupliquer proie ou objet. Pont, corde, crue et dépôts gardent leur état. Le blessé conserve une sortie atteignable et la zone Elite ne bloque pas une quête ordinaire.

**Fidélité et culture.** Les créatures et grottes originales sont étiquetées comme telles. Une espèce tirée d’une source conserve silhouette et comportement documentés.

Sources : [S10](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS03-EXPEDITIONS-MULTINIVEAUX-R1-20261208.md), [S11](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/huntPreyContinuityV1.ts), [S12](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/huntPreyIntersectorR4.ts), [S26](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/COUVERTURE-19-SYSTEMES-R3-20261208.csv). Branches du snapshot : [#286](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/286).

### 5. Retour spatial et abordage (AUD-05)

**État observé.** #270 décrit la continuité HuntCanvas jusqu’à l’extraction et le règlement. #278 développe secours, réception au clan et transport. Le lot XX avait une qualification plus ancienne des signaux orbitaux.

**Écart.** La réception du joueur, de la coque, des passagers, du captif et du fret doit conserver une propriété unique à toutes les sorties et reprises.

**Travail à réaliser.** Réconcilier les retours furtif, combat, sabotage et sauvetage avec le même manifeste d’acteurs et de biens.

**Recette de sortie.** Sabotage puis extraction réelle sous chrono. Reload avant et après désamarrage. Aucun passager resté dehors ne suit le joueur. Pas de coque téléportée, de trophée ou de prime doublé.

**Fidélité et culture.** Les intérieurs non documentés restent des adaptations du projet. Les lieux connus gardent leur source et leurs réserves de fidélité.

Sources : [S02](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/production/YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx), [S13](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a0041ef937386e183554707aed313d25ab581196/docs/ship-boarding-v13-validation-20261208.md), [S20](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md), [S26](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/COUVERTURE-19-SYSTEMES-R3-20261208.csv). Branches du snapshot : [#270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270), [#278](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278).

### 6. Compagnons réellement disponibles (AUD-06)

**État observé.** #269, #279, #284 et #285 développent terrain, garde-robe, maîtrise, soins et réservations. #281 porte un avertissement de cumul de bonus ; V26 fournit la reprise sur plafond commun.

**Écart.** L’état prêt, en soin, en entraînement, équipé ou engagé doit être partagé entre les écrans. Les branches parallèles peuvent sinon réintroduire un cumul ou une présence double.

**Travail à réaliser.** Fermer une boucle commune de préparation, départ, combat, retour, réparation et soins avant d’ajouter des contrats de loyauté.

**Recette de sortie.** Un compagnon en soin ou en exercice est indisponible au départ. Son équipement reste unique. Le bonus commun ne dépasse pas +6. Import, changement de coque et reload conservent les mêmes droits.

**Fidélité et culture.** Un héritier reste une nouvelle personne. L’équipement d’une identité historique n’est pas offert par sa simple fiche de référence.

Sources : [S14](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/83f9fdc2942f3b44ffd5a0e81fd0e04698851519/docs/gameplay/reconciliation-maitrise-terrain-loyaute-v26.md), [S15](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1f96b1326aa1ff1852fca38c043870f44c7b486b/docs/gameplay/soins-rapatriement-compagnons-v28.md), [S20](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md). Branches du snapshot : [#269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269), [#279](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/279), [#280](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/280), [#281](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/281), [#283](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/283), [#284](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/284), [#285](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/285).

### 7. IA, mémoire et alarmes locales (AUD-07)

**État observé.** huntSystems possède déjà suspicion, mémoire de position connue, occlusion et réception d’alertes. Les réseaux datés et les réserves finies de SYS-17 ainsi que les groupes écologiques de SYS-13 sont conçus.

**Écart.** La mémoire de site et les messages entre cellules ne constituent pas encore une boucle de campagne démontrée par les nouveaux documents.

**Travail à réaliser.** Relier un témoin, deux postes et une réserve réelle à des observations datées, puis permettre interruption, recherche et retour au calme.

**Recette de sortie.** Un garde sans observation ni message reçu ignore la position cachée. Couper la radio empêche un envoi futur sans effacer un message reçu. Aucun renfort ne réapparaît par reload.

**Fidélité et culture.** Les sens et réactions suivent la proie ou la faction. Le camouflage et le thermique ne donnent pas un pouvoir universel de voir à travers les murs.

Sources : [S16](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/huntSystems.ts), [S17](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS17-ALERTES-RECHERCHE-R2-20261208.md), [S18](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS13-ECOLOGIE-MEMOIRE-R2-20261208.md). Branches du snapshot : [#267](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/267), [#286](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/286).

### 8. Économie et services du clan (AUD-08)

**État observé.** Achats, forge, lots de récolte, réparation et incidents localisés existent. SYS-09 et SYS-11 proposent stock situé, spécialiste, commande interrompue et service avarié ; ces extensions restent conçues.

**Écart.** Les transactions locales n’établissent pas une chaîne générale entre prélèvement, transport, atelier, livraison et occupation.

**Travail à réaliser.** Raccorder un lot de matière à une commande de réparation d’un service, avec spécialiste présent et livraison partielle.

**Recette de sortie.** Un lot engagé ailleurs est refusé. L’interruption conserve matière consommée et travail effectué. La panne touche le service concerné. Le paiement et la remise ne sont appliqués qu’une fois.

**Fidélité et culture.** Honneur, rang, faveurs et matériaux restent distincts. Prix et durées sont des réglages du jeu, sans prétention canonique.

Sources : [S19](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md), [S20](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md), [S26](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/COUVERTURE-19-SYSTEMES-R3-20261208.csv). Branches du snapshot : [#279](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/279), [#286](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/286).

### 9. Rites, honneur et justice (AUD-09)

**État observé.** Excel conserve R2-M017 partielle et les écarts L-03/L-04. promoteRankV166 maintient l’avancement automatique de carrière au seuil. deliberateV147 calcule accusationItems sans l’utiliser dans le choix du verdict.

**Écart.** Piste carrière, rang rituel, accusation et fait établi doivent avoir des conditions cohérentes. Une quantité d’XP ou une accusation seule ne doivent pas être présentées comme l’accomplissement d’un rite.

**Travail à réaliser.** Terminer la tranche jouée du Temple et relier ses preuves aux rites. Renforcer le dossier de justice avant d’y ajouter une règle de prothèse volontaire.

**Recette de sortie.** Aucun rite accordé par seuil seul. Une accusation sans preuve ne provoque pas de condamnation automatique. Le même acte ne produit qu’un dossier. R2-M017 conserve ses réserves tant que les acteurs et animations natifs manquent.

**Fidélité et culture.** Différencier droit du clan, interprétation de la bible et faits de source. Exil et Bad Blood ne deviennent pas des synonymes automatiques.

Sources : [S01](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/production/INVENTAIRE_BIBLE_20261203.xlsx), [S03](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/BIBLE_DE_CAMPAGNE.md), [S21](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/honorProgressionV166.ts), [S22](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/honorTribunalV147.ts), [S23](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md). Branches du snapshot : [#286](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/286).

### 10. Carrière The PIT (AUD-10)

**État observé.** Le moteur et applyPitResult existent avec archive par campagne et déduplication bornée. Excel laisse les vingt rencontres des Masques Brisés et leurs animations/arènes en production. SYS-14 propose le parcours complet de carrière.

**Écart.** Roster déclaré, apparence importée et résultat sauvegardé ne suffisent pas à livrer toutes les rencontres, tous les movesets et le retour physique du combattant.

**Travail à réaliser.** Livrer une première saison courte avec entrée, préparation, six combats, verdict, vestiaire, rivalité et retour.

**Recette de sortie.** Une défaite non létale ne tue pas l’avatar de campagne. Une récompense ne se répète pas après reload. Chaque combattant de cette saison possède ses vrais clips, hitboxes et transitions ; DLC absent reste verrouillé.

**Fidélité et culture.** Le roster original de base et les packs de licence gardent leur continuité. Le rang de compétition n’accorde pas automatiquement un rang rituel.

Sources : [S01](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/production/INVENTAIRE_BIBLE_20261203.xlsx), [S24](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/pitSave.ts), [S25](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/14-the-pit-carriere-rituels-et-resultats.md). Branches du snapshot : [#266](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/266).

## Recommandation transversale pour la fidélité 1:1

Pour chaque livraison, conserver séparément : référence attestée, adaptation du projet, fichier produit, pièce découpée, animation raccordée, comportement testé et validation artistique. Un masque déjà présent ne doit pas revenir dans « manquant » parce qu’un ancien export n’a pas été corrigé. Sa présence ne prouve pas davantage que sa forme est fidèle. Le compte de 357 références sans sprite de #231 est historique : il faut le rapprocher des corrections #264 et des lots suivants, sans soustraire aveuglément 46 à tous les registres.

La protection de la progression doit être vérifiée sur chaque tranche : sauvegarde ancienne, version future refusée, écriture incertaine, interruption, retour, import et répétition d’un reçu. Ces contrôles se concentrent sur les propriétaires modifiés ; ils ne requièrent pas une réécriture générale du moteur.

## Vérification de l’avenant

- Deux classeurs lus, sans écriture sur les originaux. Les 68 lignes de campagne ont été recomptées : 67 raccordées et une partielle.
- Les données du nouvel avenant gardent les chemins, SHA, cellules et limites de chaque constat. Le CSV et le classeur d’audit présentent les mêmes dix identifiants.
- Aucun statut artistique, historique ou de test du jeu n’est transformé par la création de ce rapport.

## Empreintes des classeurs sources

| Fichier | SHA-256 |
| --- | --- |
| `INVENTAIRE_BIBLE_20261203.xlsx` | `480cf2bb67a2bcded428424fadf02c75e1c384e06d4ae6655d120f381aeb09c0` |
| `YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx` | `0c4eae7493aecf201d592fae92a92150cd95153429aa5b7d927e8fde7893ba9c` |

## Sources détaillées

- **S01 — [Inventaire de la bible au 3 décembre](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/production/INVENTAIRE_BIBLE_20261203.xlsx)** : `production/INVENTAIRE_BIBLE_20261203.xlsx`, révision `5d78e6aca804`. Synthèse B5:B12 ; Campagne A5:I72 ; Transverses A5:E149. Lecture des octets locaux, sans recalcul ni modification.
- **S02 — [Suivi des lots, lot XX](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/production/YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx)** : `production/YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx`, révision `5d78e6aca804`. P0 A5:G6 ; P1 A5:G9 ; P2 A5:G14 ; P3 A5:G8 ; Livraisons A5:G11.
- **S03 — [Bible de campagne et rites](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/BIBLE_DE_CAMPAGNE.md)** : `docs/campagne/BIBLE_DE_CAMPAGNE.md`, révision `1ff90dd377cb`. R2-M017 ; L-02/L-03/L-04 ; distinction des preuves techniques et de la qualification artistique.
- **S04 — [Références de personnalisation](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/docs/customisation-yautja-v181-source-inventory.csv)** : `docs/customisation-yautja-v181-source-inventory.csv`, révision `5d78e6aca804`. 406 lignes, 34 emplacements. Compte historique de cette branche ; rapprocher les corrections de masques avant de calculer les manquants courants.
- **S05 — [Vues de morphologie à produire](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/docs/customisation-yautja-v185-art-angle-backlog.csv)** : `docs/customisation-yautja-v185-art-angle-backlog.csv`, révision `5d78e6aca804`. 260 lignes, toutes planned-unillustrated / not-validated dans le fichier lu.
- **S06 — [Réconciliation des biomasks](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e9adfef579b2b290d6e709976b3ee1d231e473d5/production/biomasks-editions/reconciliation-20261207.md)** : `production/biomasks-editions/reconciliation-20261207.md`, révision `e9adfef579b2`. Rapport de #264 : 46 faux manquants corrigés, 60 références pour 59 identités, trois reprises artistiques explicites. Rapport de branche, sans nouvel examen des pixels dans cet audit.
- **S07 — [Contrat des animations par sprite](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5d78e6aca80488fe974664f5ca56e79dcc61de91/app/game/hunterSpriteMotion.ts)** : `app/game/hunterSpriteMotion.ts`, révision `5d78e6aca804`. describePitHunterSpriteMotion / resolveHunterSpriteAtlasFrame ; distingue phases de simulation, clips et existence des dessins.
- **S08 — [Blessures et secours, conception R3](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md)** : `docs/campagne/approfondissement-systemique-20261207/SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md`, révision `1ff90dd377cb`. Conçu, non implémenté par le lot. Carte des propriétaires existants et des politiques de mort.
- **S09 — [Roster et soins de campagne](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/planetInsertion.ts)** : `app/game/systems/planetInsertion.ts`, révision `e8ef3b1fafe2`. settleExpeditionOutcome / careForExpeditionMember ; états ready, recovering, missing et reçus bornés.
- **S10 — [Expéditions à plusieurs niveaux, conception R1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS03-EXPEDITIONS-MULTINIVEAUX-R1-20261208.md)** : `docs/campagne/approfondissement-systemique-20261207/SYS03-EXPEDITIONS-MULTINIVEAUX-R1-20261208.md`, révision `1ff90dd377cb`. Première tranche proposée : grotte à trois niveaux, graphe d’accès et retour persistant.
- **S11 — [Persistance de proie actuelle](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/huntPreyContinuityV1.ts)** : `app/game/systems/huntPreyContinuityV1.ts`, révision `e8ef3b1fafe2`. preyContinuityEnabledV1 ; politique limitée à jungle-vey et ice-cryostalker.
- **S12 — [Passage de proie entre secteurs](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/huntPreyIntersectorR4.ts)** : `app/game/systems/huntPreyIntersectorR4.ts`, révision `e8ef3b1fafe2`. intersectorRouteForPreyR4 ; route écrite entre deux secteurs de jungle-vey.
- **S13 — [Retour natif d’abordage V13](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a0041ef937386e183554707aed313d25ab581196/docs/ship-boarding-v13-validation-20261208.md)** : `docs/ship-boarding-v13-validation-20261208.md`, révision `a0041ef93738`. Rapport de #270 observé ; pas de nouvelle exécution navigateur par cet audit.
- **S14 — [Préflight commun de maîtrise et loyauté](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/83f9fdc2942f3b44ffd5a0e81fd0e04698851519/docs/gameplay/reconciliation-maitrise-terrain-loyaute-v26.md)** : `docs/gameplay/reconciliation-maitrise-terrain-loyaute-v26.md`, révision `83f9fdc2942f`. Rapport #284. V26 reprend le travail de #281 avec plafond commun plutôt que cumul brut.
- **S15 — [Soins physiques des compagnons V28](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1f96b1326aa1ff1852fca38c043870f44c7b486b/docs/gameplay/soins-rapatriement-compagnons-v28.md)** : `docs/gameplay/soins-rapatriement-compagnons-v28.md`, révision `1f96b1326aa1`. Rapport #285 : postes réels, coûts et admission. Recette navigateur encore ouverte au snapshot.
- **S16 — [Perception et mémoire existantes](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/huntSystems.ts)** : `app/game/systems/huntSystems.ts`, révision `e8ef3b1fafe2`. AiBrain.lastKnownTarget / receiveAiAlert / calculateLineOfSightOcclusion ; une IA et une mémoire existent déjà.
- **S17 — [Réseaux d’alerte, conception R2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS17-ALERTES-RECHERCHE-R2-20261208.md)** : `docs/campagne/approfondissement-systemique-20261207/SYS17-ALERTES-RECHERCHE-R2-20261208.md`, révision `1ff90dd377cb`. Messages figés, réception réelle, recherche bornée et réserves finies proposés, non livrés par le document.
- **S18 — [Écologie et groupes persistants, conception R2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS13-ECOLOGIE-MEMOIRE-R2-20261208.md)** : `docs/campagne/approfondissement-systemique-20261207/SYS13-ECOLOGIE-MEMOIRE-R2-20261208.md`, révision `1ff90dd377cb`. Six profils fonctionnels de conception ; les catalogues ne constituent pas une simulation complète.
- **S19 — [Provenance et ateliers, conception R3](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md)** : `docs/campagne/approfondissement-systemique-20261207/SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md`, révision `1ff90dd377cb`. Réparations et achats déjà présents. Manque la circulation complète avec stock situé et livraison partielle.
- **S20 — [Services situés et incidents, conception R3](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md)** : `docs/campagne/approfondissement-systemique-20261207/SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md`, révision `1ff90dd377cb`. Huit espaces personnels et sept IDs clan sont distincts du projet de quatre ponts ; disponibilité du spécialiste et service à relier.
- **S21 — [Progression de carrière au seuil](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/honorProgressionV166.ts)** : `app/game/systems/honorProgressionV166.ts`, révision `e8ef3b1fafe2`. promoteRankV166 maintient explicitement la promotion automatique au seuil sur la piste carrière. Ne pas confondre avec les rites narratifs.
- **S22 — [Délibération du tribunal](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/honorTribunalV147.ts)** : `app/game/systems/honorTribunalV147.ts`, révision `e8ef3b1fafe2`. deliberateV147 calcule accusationItems, mais ne l’utilise pas pour choisir le verdict ; la preuve contraire est le chemin d’acquittement lu.
- **S23 — [Justice et preuves, conception R1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md)** : `docs/campagne/approfondissement-systemique-20261207/SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md`, révision `1ff90dd377cb`. Séparation accusation, preuve, audience et sanction ; écarts V147 explicitement documentés.
- **S24 — [Résultats sauvegardés de The PIT](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e8ef3b1fafe230ccb0c249ba14b1bea229cba762/app/game/systems/pitSave.ts)** : `app/game/systems/pitSave.ts`, révision `e8ef3b1fafe2`. applyPitResult ; déduplication sur fenêtre de 1 024 reçus et propriétaire de campagne. Ce socle existe déjà.
- **S25 — [Carrière The PIT, conception](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/14-the-pit-carriere-rituels-et-resultats.md)** : `docs/campagne/approfondissement-systemique-20261207/14-the-pit-carriere-rituels-et-resultats.md`, révision `1ff90dd377cb`. Parcours entrée, préparation, match, verdict, vestiaire et épilogue ; scénario proposé de six combats.
- **S26 — [Couverture des dix-neuf systèmes](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/COUVERTURE-19-SYSTEMES-R3-20261208.csv)** : `docs/campagne/approfondissement-systemique-20261207/COUVERTURE-19-SYSTEMES-R3-20261208.csv`, révision `1ff90dd377cb`. Neuf chapitres approfondis en conception ; 108 travaux cumulés. Aucun pourcentage global de jeu terminé ne peut en être déduit.

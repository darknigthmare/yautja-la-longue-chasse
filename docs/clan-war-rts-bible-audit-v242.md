# RTS11 V242 — La piste n’est pas la cible

## Portée et provenance

Cette tranche ajoute un contrat physique à la façade RTS V241 : `clanWarRtsPassageMissionsV242.ts` possède RTS11, puis délègue les autres missions à leurs propriétaires antérieurs. Elle porte la couverture à **15 contrats RTS physiques sur 24**. Elle ne modifie ni les caractéristiques V6 ni la composition source de RTS11 : **cinq combattants alliés** (deux U01, un U05, deux U16) et **sept rivaux** (deux U01, deux U09, trois U07).

La référence de conception est `app/game/clanWarBibleV6Source.json`, extrait du classeur `Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx`, SHA-256 `87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183`. Les lignes W3 décrivent des créations du projet. Les distances, durées, deux voyageurs adultes sans nom canonique, trajet précis et charge unique du piège sont des réglages de cet exercice. Ils ne sont pas présentés comme une restitution d’une scène de la franchise.

| Source | Exigence | Raccordement V242 |
| --- | --- | --- |
| RTS11 C16, E16, F16 | MAP06, passage humain identifié avant l’embuscade | Carte de 2 304 × 1 728 unités, deux pistes distinctes, lecture physique par U01. |
| RTS11 I16 | Pièges hors de la voie des voyageurs, poste de berge, observation actuelle | Un seul piège réel est replié, porté par U16, déposé, repris ou installé sur l’un des deux ancrages hors piste. U01/U05 observe le gué depuis la berge. |
| RTS11 J16 | Rivaux réagissant à une sentinelle vue, voyageurs sur leur propre route | Chaque rival possède un contact daté et choisit son approche après une observation réelle. Les voyageurs suivent leur trajet sans ordre de troupe ni recrutement. |
| RTS11 K16 | Ligne courte de berge ou affrontement éloigné du gué | Deux positions de garde et deux ancrages de piège. Le passage annoncé doit rester libre dans les deux cas. |
| RTS11 L16 | Force repoussée ou tenue à l’écart, traversée praticable | La confirmation exige deux passages réellement vus, deux gardes, un observateur, une route praticable et des rivaux hors du gué au moment constaté. Un rival doit avoir effectivement vu la sentinelle, ou la force hostile ne plus être active. |
| RTS11 M16 | Sortie réelle, pertes et charges persistantes | Retour nominatif, repli partiel, état du même piège et des personnes dans le checkpoint. |
| RTS11 N16 | Propriétaire de campagne commun | `campaignApplied: false` reste explicite. Aucun gain de territoire, XP, rang ou trophée n’est attribué par cette simulation. |
| MAP06 F11–L11 | Forêt/berge, pont étroit, gué large, détour profond, rochers opaques, sortie | Trois passages avec géométrie, largeur, capacité et ralentissement propres. Le retour reste à l’ouest. |

## Contrat moteur

| Domaine | Propriétaire et unité |
| --- | --- |
| Création et simulation | `createWarRts25dV242`, `stepWarRts25dV242`, pas fixes d’au plus 1/30 s dans les mises à jour de 0,25 s maximum. |
| Commandes | `commandWarRts25dV242`, actions du dossier et commandes tactiques historiques ; aucune commande de troupe pour un voyageur. |
| Déplacement et combat | Moteurs V234–V236 existants ; les caractéristiques, PV, cadence, RAV et identités source restent leurs propriétés. |
| Terrain | Un plan de marche de berge avec trois ouvertures physiques dans le lit de rivière, rochers opaques et couvert. |
| Mission | `missionV242` : traces, piège, voyageurs, observations datées, ordre de garde, mémoire individuelle des rivaux, extraction et rapport. |
| Présentation | `warRtsMissionContractV242`, `warRtsMissionTargetsV242`, `warRtsMissionActionsV242`, `warRtsMissionObjectivesV242`. Les positions courantes cachées restent hors de cette présentation. |
| Sauvegarde | Enveloppe V242 ; terrain et paramètres sont reconstruits depuis la source. Les autres missions restent déléguées au lecteur V241. |

Le pont de racines fait 72 unités de large pour des corps de rayon 8 et n’admet qu’un combattant à la fois. Le gué large fait 160 unités, trois combattants, et réduit leur vitesse à 70 %. Le détour profond fait 108 unités, deux combattants, à 45 %. Les voyageurs possèdent un rayon de passage de 9 et avancent à 34 unités par seconde sur deux lignes décalées dans le même couloir. Un corps, une obstruction, le piège non replié ou une menace vue à proximité les arrête. Leur horloge de marche augmente seulement avec la distance parcourue.

La lecture d’une piste dure trois secondes au contact. Le repli du piège demande quatre secondes et son installation quatre secondes ; une reprise après dépôt demande deux secondes. Le porteur garde la même identité d’objet, occupe ses mains et marche à 72 % de sa vitesse. Il ne peut pas tirer ou commencer un autre travail chargé. Le piège installé possède une seule charge : un rival proche la déclenche, subit cinq secondes de ralentissement, puis le dispositif demeure consommé. Il n’est pas recréé par une autre commande.

Les deux postes de garde demandent deux combattants libres. La garde progresse pendant seize secondes lorsque le passage est libre, un observateur est présent et le poste n’est pas disputé au contact. La confirmation finale concerne le passage accompli ; elle n’accorde aucune occupation permanente de la berge. Des rivaux survivants peuvent revenir sur le lieu après la sortie.

## Culture, personnes et connaissance

Le briefing attribue la protection du passage au **mandat de ce clan**. Il ne prétend pas définir une morale universelle de tous les Yautja. Les rivaux restent des adversaires de l’opération ; aucun statut de « Bad Blood » ne découle automatiquement de leur opposition. Les voyageurs restent des personnes étrangères au roster combattant. Leur passage n’engendre ni prise, ni trophée, ni conversion en unité possédée.

Lire une empreinte fournit une identification conservée. Cela ne révèle pas la présence actuelle d’une personne. L’observation du gué exige un opérateur U01/U05 au poste et une ligne de vue actuelle vers ses abords. La réaffectation de cet opérateur rend immédiatement le constat daté. Un ancien compteur reste accompagné de son instant d’observation.

La présentation fournit `travelers` uniquement pour les personnes visibles et `lastSeen` pour les observations anciennes. `observedArrivals` n’augmente que si une arrivée est vue. De même, `trapVisible` et `trapObservedAt` distinguent l’état actuel du piège de sa dernière observation : un déclenchement caché ne met pas à jour la fiche du joueur. Les plans internes `approach` et `guardObservedAt` des rivaux ne sont pas exportés dans la présentation publique.

Les règles de tir de ce mandat interrompent une ligne de feu traversée par un voyageur. Les voyageurs ne deviennent jamais une cible automatique ou sélectionnable. La mémoire d’un rival conserve le dernier point effectivement vu ; elle ne suit pas une cible derrière une occlusion ou au-delà de sa vision. Les capacités des unités restent celles de leur rôle source.

## Parcours natif reproductible

Commande : `node scripts/qa-clan-war-rts11-v242.mjs`.

Le parcours utilise exclusivement les commandes publiques depuis le roster source, sans modification de PV, position, effectif, ressources ou objectifs. Les ennemis conservent leurs décisions et leurs déplacements actifs.

| Constat | Temps de simulation |
| --- | --- |
| Les deux pistes sont lues par les deux U01 | 8,6 s |
| Le même piège est replié et porté par U16 | 19,5 s |
| Dépôt réel, sauvegarde puis reprise du même piège | À partir de 19,5 s |
| Piège installé hors piste | 33,5 s |
| Deux traversées vues et approche rivale déplacée après contact | 52 s |
| Retour physique des cinq alliés | **65,267 s** |

Le résultat est une victoire avec **cinq retours, aucune perte et aucun tir** sur ce parcours. Les sept rivaux existent toujours. L’opération réussit en tenant le passage durant la traversée puis en se retirant pendant le changement d’approche ; elle ne réclame pas de tuer tous les adversaires.

Sept checkpoints reprennent à l’identique. Le replay des mêmes commandes produit la même sauvegarde. Les cases explorées sont sérialisées comme un ensemble en ordre canonique dans le format physique V242 : la remise en route de l’horloge historique du brouillard peut changer leur ordre de découverte, sans changer l’ensemble ni un état de combat.

Le reçu garde aussi les faits qui restent invisibles au joueur. Les voyageurs atteignent leurs sorties vers 62,967 et 64,2 s ; leur dernière vue alliée reste à 36,5 et 37,333 s, avec l’état « en marche ». Le piège se déclenche à 58,533 s, après la dernière observation à 57,067 s. La fiche du joueur conserve son ancien état armé ; elle n’annonce pas ce déclenchement caché.

## Vérification et limites

`tests/clan-war-rts-passage-missions-v242.test.mjs` couvre les 24 allers-retours de format courant, l’ancien RTS11 générique, le parcours et son replay, rôles/approches/travail, pause, ancien constat de gué, portage/dépôt/reprise, capacité physique du pont, ligne de tir autour des voyageurs, consommation unique, connaissance hors vue, repli partiel et états de sauvegarde incohérents. Les cas limites de géométrie et de ligne de feu annoncent leurs fixtures ; ils ne sont pas présentés comme une seconde victoire native.

Le lecteur vérifie les identités, rôles, corps, quantités, chronologies de travail et de trajet, relations entre porteur et objet, observations et résultats. Il rejette une traversée inventée à temps zéro, une téléportation de voyageur, une observation future ou un piège remplacé après consommation. Il s’agit d’un contrôle de cohérence, pas d’un journal cryptographiquement signé de toutes les commandes antérieures.

Les deux variantes de garde sont proposées par le moteur, mais la route native documentée emploie la **ligne de berge**. Elle ne prouve pas l’équilibrage de toutes les compositions ou de la variante rocheuse. La recette est un parcours du moteur, sans preuve navigateur ni mesure de performances. L’art et le raccordement des composants ont leurs contrôles séparés.

Les transactions de campagne, le retour sur ce terrain depuis un propriétaire global et le contrôle héroïque commun restent ouverts. Un checkpoint RTS11 conserve son terrain, ses personnes et ses objets, mais cette tranche ne prétend pas relier automatiquement ces registres à toutes les autres activités du jeu. Les anciens RTS11 génériques gardent leur interprétation et leurs personnes ; le lecteur ne leur injecte pas rétroactivement les deux voyageurs ou le piège physique.

## Fichiers de preuve

- `scripts/qa-clan-war-rts11-v242.mjs`
- `tests/clan-war-rts-passage-missions-v242.test.mjs`
- `docs/qa/clan-war-rts-v242/native-rts11.json`
- `docs/qa/clan-war-rts-v242/validation.json`
- `docs/qa/clan-war-rts-v242/tests.txt`

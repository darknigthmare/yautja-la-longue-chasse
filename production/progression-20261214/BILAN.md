# La Longue Chasse · progression au 14 décembre 2026

[Télécharger le classeur de 20 feuilles](./PROGRESSION.xlsx) · [Règles de lecture et vérifications](./README.md)

**112 lignes raccordées sur 213 (52,6 %)** dans l’inventaire du 3 décembre. Parmi elles, 90 portent encore une note de suivi. Les éléments ont des durées et des coûts différents. Il serait trompeur d’en déduire un pourcentage de finition du jeu.

Base observée [main 21b9dd01](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/21b9dd018d5cc66ad6f1d2b5c580429e87647bf7) · [#341 631fafb1](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/631fafb16eeeabc5fd8926ede0f139461fa25a48) examinée séparément. Les preuves supplémentaires sont attribuées à leurs révisions. Les lignes de différentes tables peuvent concerner les mêmes éléments.

## Ce qui progresse dans cette version

- **Temple des Trois Ombres** · les trois affrontements de la triade avancent en temps réel. L’avertissement est suspendu si le jeu perd le focus. Les acteurs dans la scène de chasse et le téléphone physique restent à qualifier.
- **Abordage** · le chasseur peut déposer un blessé sur un appui stable et revenir le chercher. Seul le retour au sas compte pour l’évacuation.
- **Vaisseau du clan** · les postes de la volière et de la baie de reconnaissance partagent un budget temporaire dans `/dev`. On peut tester les deux ateliers sans engager la campagne.
- **Voyages** · 100 scénarios disposent maintenant d’une preuve sur 146. Les 46 autres se répartissent entre 7 cas partiels et 39 cas sans preuve retenue.

## Évolution de la campagne

| Relevé | Missions raccordées | Taux | Partielles | Voisines | Sans raccord | Transverses raccordées |
|---|---:|---:|---:|---:|---:|---:|
| [2026-11-22](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/production/INVENTAIRE_BIBLE_20261122.json) | 26 / 68 | 38,2 % | 9 | 26 | 7 | 1 / 13 |
| [2026-11-27](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/production/INVENTAIRE_BIBLE_20261127.json) | 67 / 68 | 98,5 % | 1 | 0 | 0 | 45 / 138 |
| [2026-12-03](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/production/INVENTAIRE_BIBLE_20261203.json) | 67 / 68 | 98,5 % | 1 | 0 | 0 | 45 / 145 |

Les trois inventaires suivent 68 missions. Le périmètre des fiches transverses a grandi entre les relevés. Le dernier relevé de campagne précède les changements décrits ici.

## Mesures par périmètre

| Mesure | Constat | Taux | Écart au total | Lecture |
|---|---:|---:|---:|---|
| [Lignes raccordées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/production/INVENTAIRE_BIBLE_20261203.json) | 112 / 213 | 52,6 % | 101 | Chaque identifiant du 3 décembre compte une fois. Les lots varient en taille. Une ligne raccordée peut avoir des réserves. |
| [Missions raccordées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/production/INVENTAIRE_BIBLE_20261203.json) | 67 / 68 | 98,5 % | 1 | Seul le Temple des Trois Ombres reste partiel. Vérifier la chasse, les animations et le tactile physique. |
| [Fiches transverses raccordées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/production/INVENTAIRE_BIBLE_20261203.json) | 45 / 145 | 31,0 % | 100 | Ces fiches portent aussi sur les options, l’art, les modes et les suites de campagne. |
| [Travaux entamés sur main](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/21b9dd018d5cc66ad6f1d2b5c580429e87647bf7/docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv) | 22 / 246 | 8,9 % | 224 | Base 21b9dd01. Un travail entamé reste à valider. |
| [Travaux entamés avec #341](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv) | 29 / 246 | 11,8 % | 217 | Sept lignes d’abordage avancées, sans changement des critères de clôture. |
| [Critères entièrement clos](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv) | 0 / 246 | 0,0 % | 246 | Approfondissements R7 seulement. Le jeu antérieur à R7 est hors de cette mesure. |
| [Scénarios avec preuve dans le registre](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/docs/campagne/approfondissement-systemique-20261207/SYS02-MATRICE-QA-R1-20261208.csv) | 93 / 146 | 63,7 % | 53 | Matrice SYS02 R1, modèle et navigateur isolé. Les recettes partielles ne sont pas validées. |
| [Avec les nouveaux tests SYS02](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) | 100 / 146 | 68,5 % | 46 | Nouveaux contrôles du modèle, du rendu serveur ou du stockage. Voir chaque preuve dans la feuille Voyages. |
| [Adaptations natives](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/docs/campagne/amengi/campaigns.json) | 20 / 20 | 100,0 % | 0 | Les adaptations totalisent 128 objectifs. Les versions intégrales de la Bible restent à produire. |
| [Parcours navigateur documentés](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/docs/campagne/amengi/campaigns.json) | 2 / 20 | 10,0 % | 18 | Les preuves portent sur P01 et A01. Les autres parcours attendent une qualification complète. |
| [Derniers Regards relus en navigateur](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/docs/campagne/derniers-regards/README.md) | 11 / 40 | 27,5 % | 29 | Deux dénouements par enquête relue. Les essais répétés comptent une seule fois. |
| [Scénarios RTS avec contrat physique dédié](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/tests/clan-war-rts-ice-missions-v243.test.mjs) | 16 / 24 | 66,7 % | 8 | Les contrats sont distincts des 108 dossiers narratifs, RTS et trimodes. Huit scénarios restent à spécialiser. |
| [Packs optionnels sélectionnables](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/systems/pitDlcCatalogue.generated.json) | 199 / 201 | 99,0 % | 2 | Le catalogue marque le choix possible. Vérifier les licences du joueur et le chargement des packs séparément. |
| [Études graphiques validées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/data/pitWorkbookAnimationsV100.json) | 52 / 52 | 100,0 % | 0 | Ce lot de deux combattants ne préjuge pas de la validation de chaque duel. |
| [Emplacements avec fichier](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/public/audio/manifest.json) | 41 / 81 | 50,6 % | 40 | Les autres emplacements utilisent 35 replis procéduraux et 5 silences. Un repli peut être volontaire. |
| [Effets](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/public/audio/manifest.json) | 27 / 61 | 44,3 % | 34 | Composante du total audio. Compter les emplacements et conserver les éventuelles prises multiples. |
| [Ambiances](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/public/audio/manifest.json) | 10 / 11 | 90,9 % | 1 | Composante du total audio. Compter les emplacements et conserver les éventuelles prises multiples. |
| [Musiques](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/public/audio/manifest.json) | 4 / 9 | 44,4 % | 5 | Composante du total audio. Compter les emplacements et conserver les éventuelles prises multiples. |
| [Images V16 et V17 approuvées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/data/shipBoardingArtV16.json) | 0 / 19 | 0,0 % | 19 | Les deux atlas d’abordage attendent une comparaison en mouvement. Une image chargée ne suffit pas. |
| [Candidats V5 approuvés à 1:1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/data/loreCoverageCandidatesV5.json) | 0 / 48 | 0,0 % | 48 | Registre de recherche. Certaines entrées ne sont pas des individus yautja. Aucun déblocage fondé sur une référence seule. |

## Campagne par rang

| Rang | Raccordées | Partiel | Taux | Avec note parmi les raccordées |
|---|---:|---:|---:|---:|
| Youngling | 6 / 6 | 0 | 100,0 % | 6 |
| Unblooded | 9 / 9 | 0 | 100,0 % | 8 |
| Young Blood | 4 / 5 | 1 | 80,0 % | 3 |
| Blooded | 31 / 31 | 0 | 100,0 % | 16 |
| Elite | 8 / 8 | 0 | 100,0 % | 4 |
| Elder | 5 / 5 | 0 | 100,0 % | 5 |
| Ancient | 3 / 3 | 0 | 100,0 % | 3 |
| Ancient, épilogue | 1 / 1 | 0 | 100,0 % | 1 |

## Fiches transverses par famille

Les 17 familles ci-dessous servent à lire le relevé du 3 décembre. Elles ne modifient pas les statuts de la Bible. Chaque identifiant compte une seule fois. Le rattachement complet d’une famille peut encore laisser des réserves.

| Famille | Raccordées | Partielles | Taux | Avec note parmi les raccordées |
|---|---:|---:|---:|---:|
| Contrats terrestres | 0 / 60 | 60 | 0,0 % | 0 |
| Rites, héritage et fin de voie | 0 / 4 | 4 | 0,0 % | 0 |
| Origines et formation | 8 / 9 | 1 | 88,9 % | 8 |
| Chasses et exploration | 2 / 9 | 7 | 22,2 % | 2 |
| The Isles, PIT et campagnes annexes | 0 / 4 | 4 | 0,0 % | 0 |
| Warp et autres époques | 1 / 8 | 7 | 12,5 % | 1 |
| Carte stellaire et vaisseaux | 0 / 4 | 4 | 0,0 % | 0 |
| Équipement de chasse | 5 / 5 | 0 | 100,0 % | 5 |
| Atelier, récolte, canopée et galerie | 0 / 2 | 2 | 0,0 % | 0 |
| Personnalisation et optique | 7 / 8 | 1 | 87,5 % | 7 |
| Montures et véhicules | 14 / 15 | 1 | 93,3 % | 14 |
| Chenil, compagnons et équipiers | 4 / 5 | 1 | 80,0 % | 4 |
| Langue, noms et glossaire | 3 / 3 | 0 | 100,0 % | 2 |
| Sons, décors et effets | 1 / 4 | 3 | 25,0 % | 1 |
| Sprites et fidélité visuelle | 0 / 2 | 2 | 0,0 % | 0 |
| Coopération en campagne | 0 / 1 | 1 | 0,0 % | 0 |
| Page de développement | 0 / 2 | 2 | 0,0 % | 0 |

À la date du relevé, les contrats terrestres T-CT représentaient **60 des 100 fiches transverses partielles**. Parmi eux, 52 demandaient encore le raccord de la chasse, de l’affrontement et des récompenses. Le terrain pouvait déjà être accessible. Il faut rejouer le trajet et le retour avant toute clôture.

### Contrats terrestres au 14 décembre

**54 sur 60** ont une définition de chasse ou de duel dédiée sur la branche examinée. On trouve 47 entrées dans les [fiches V208](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/systems/earthFieldHuntsFichesV208.ts) et 7 autres [identifiants de chasse](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/systems/earthFieldHunts.ts). Une définition ne prouve ni le dénouement ni l’écriture du retour.

Dans les [deux enquêtes en temps réel](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/df922ee59386d7f7d0a37b3f30c25993513f5721/tests/earth-evidence-native-v1.test.mjs), la mine ARGOS (09C) et les gravures du Mustang (15B), la preuve doit être récupérée au bon moment avant le départ de la navette. La paroi et Hanne Lund restent intactes. Les tests placent le chasseur aux repères, sans certifier le trajet à pied.

Les [quatre variantes de Patagonie](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/docs/campagne/TERRE_FICHES_MISSIONS_20261122.md) 20A, 20B, 20C et 20E exigent une vérification distincte des conditions de partie, du duel ou de la chasse libre. La variante 20D figure déjà dans les 54 définitions.

## Approfondissements par priorité

| Niveau | Exigences | Partielles sur main | Avec #341 | À démarrer | Closes |
|---|---:|---:|---:|---:|---:|
| P0 | 139 | 20 | 26 | 113 | 0 |
| P1 | 79 | 2 | 2 | 77 | 0 |
| P2 | 28 | 0 | 1 | 27 | 0 |

Le registre R7 ne prévoit aucune ligne P3. Un zéro ici indique l’absence de preuve pour cette extension. Un système de base peut déjà être jouable.

## Les 19 systèmes et les trois opérations transversales

| Lot | Entamé avec #341 | P0 | P1 | P2 | Premier travail à vérifier |
|---|---:|---:|---:|---:|---|
| SYS-01 · Chasse et trophées | 0 / 12 | 0 / 7 | 0 / 3 | 0 / 2 | SYS01-R6-01 · Fixer les autorités de cible, de rencontre, de prise et les frontières des modes. |
| SYS-02 · Voyages spatiaux | 0 / 12 | 0 / 9 | 0 / 3 | 0 / 0 | SYS02-R5-01 · Fixer révision cible, autorités de voyage, identités et table d’alias clan. |
| SYS-03 · Exploration planétaire | 1 / 12 | 0 / 4 | 1 / 6 | 0 / 2 | SYS03-R1-01 · Fixer les propriétaires et le schéma des nouvelles instances |
| SYS-04 · Compagnons et acolytes | 0 / 12 | 0 / 7 | 0 / 3 | 0 / 2 | SYS04-R6-01 · Fixer identité, propriétaires et axes d'engagement |
| SYS-05 · Guerre et occupation | 0 / 12 | 0 / 6 | 0 / 4 | 0 / 2 | SYS05-R1-01 · Fixer propriétaire, contexte et activation explicite de l'extension |
| SYS-06 · Honneur et Enforcers | 7 / 12 | 6 / 6 | 1 / 4 | 0 / 2 | SYS06-R1-01 · Inventorier producteurs et propriétaires réels ; corriger les annonces documentaires obsolètes. |
| SYS-07 · Blessures, mort et secours | 0 / 12 | 0 / 8 | 0 / 2 | 0 / 2 | SYS07-R3-01 · Fixer sélection et compatibilité des quatre politiques |
| SYS-08 · Armes et modularité | 1 / 12 | 1 / 8 | 0 / 3 | 0 / 1 | SYS08-R6-08 · Réconcilier entretien, devis et matériaux avec la forge native |
| SYS-09 · Économie et acquisition | 1 / 12 | 1 / 7 | 0 / 4 | 0 / 1 | SYS09-R3-03 · Devis révisés et réservations |
| SYS-10 · Montures et véhicules | 0 / 12 | 0 / 7 | 0 / 3 | 0 / 2 | SYS10-R5-01 · Fixer propriétaires, identités et frontières des branches |
| SYS-11 · Habitations et Clan Ships | 0 / 12 | 0 / 6 | 0 / 5 | 0 / 1 | SYS11-R3-01 · Fixer hôtes, propriétaires et versions des deux plans |
| SYS-12 · Quêtes et ramifications | 0 / 12 | 0 / 6 | 0 / 4 | 0 / 2 | SYS12-R2-01 · Fixer instance d'arc, version, propriétaire et réception des faits |
| SYS-13 · IA et écosystèmes | 0 / 12 | 0 / 6 | 0 / 5 | 0 / 1 | SYS13-R2-01 · Fixer propriétaires, identités et frontières R3/R5A |
| SYS-14 · THE PIT | 6 / 12 | 6 / 7 | 0 / 4 | 0 / 1 | SYS14-R4-01 · Fixer propriétaires de carrière, identités et frontières de modes. |
| SYS-15 · Rangs et responsabilités | 0 / 12 | 0 / 5 | 0 / 5 | 0 / 2 | SYS15-R4-01 · Cartographier rang de profil, chronique, honneur et droits |
| SYS-16 · Chronologie et héritiers | 0 / 12 | 0 / 5 | 0 / 5 | 0 / 2 | SYS16-R4-01 · Réconcilier les horloges et propriétaires sur les révisions d'intégration choisies |
| SYS-17 · Furtivité, alarmes et poursuite | 6 / 12 | 6 / 7 | 0 / 4 | 0 / 1 | SYS17-R2-01 · Cartographier producteurs, cellules et propriétaires de scène/temps |
| SYS-18 · Transitions et cinématiques | 0 / 12 | 0 / 9 | 0 / 3 | 0 / 0 | SYS18-R5-01 · Fixer les propriétaires, opérations et ancres de chaque raccord. |
| SYS-19 · Abordage et fins de mission | 7 / 12 | 6 / 6 | 0 / 4 | 1 / 2 | SYS19-R6-01 · Fixer hôtes, versions, identités d’engagement et propriétaires de règlement |
| INT-01 · Expédition, piste et secours | 0 / 6 | 0 / 4 | 0 / 2 | 0 / 0 | INT01-R7-01 · Fixer l'admission de l'annexe et son propriétaire sans réinterpréter la chasse régionale |
| INT-02 · Convoi, abordage et poste | 0 / 6 | 0 / 5 | 0 / 1 | 0 / 0 | INT02-R7-01 · Fixer l’admission poste–combat piloté–abordage et le propriétaire du règlement durable. |
| INT-03 · Rivalité du PIT et responsabilité | 0 / 6 | 0 / 4 | 0 / 2 | 0 / 0 | INT03-R7-01 · Fixer admission de la séance, identités et observation narrative compatible avec les modes Pit |

## Nouveaux contrôles de voyage

Sur les 146 scénarios, 93 disposaient déjà d’une preuve dans le registre. Les 7 nouveaux cas portent le cumul à 100. Les sept recettes partielles restent à part. Le journal d’origine reste inchangé.

- [SYS02-R1-QA-001](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Les droits remis au chantier ne permettent pas encore un départ (Modèle)
- [SYS02-R1-QA-011](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Pour atteindre Tempest, chaque liaison doit être réellement parcourue (Modèle)
- [SYS02-R1-QA-017](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Le tirage initial, même absent, survit à un export et une reprise (Modèle)
- [SYS02-R1-QA-018](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Incident en attente, progression et repli bloqués dans le modèle et le panneau (Modèle et rendu serveur)
- [SYS02-R1-QA-019](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Deux commandes A et une reprise ne produisent qu’un retard et un reçu (Commandes et stockage)
- [SYS02-R1-QA-035](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Un carnet futur bloque le repli sur la copie de secours et la réécriture (Import et stockage)
- [SYS02-R1-QA-036](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · Une autre campagne propriétaire du même modèle ne peut reprendre le voyage (Import et identité)

## Volumes complémentaires

| Périmètre | Nombre | Portée |
|---|---:|---|
| [Monde natal · Quêtes V245](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/systems/homeworldQuestCatalogueV245.ts) | 200 | 10 régions, 160 chasses et 40 respirations. Les versions V244 ont les mêmes identifiants. |
| [Carte stellaire · Astres](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/docs/campagne/planetes-vivantes-20261210/catalogue-planetaire-v1.json) | 92 | 18 systèmes et 7 secteurs. 8 chasses historiques, 40 reconnaissances et 44 astres orbitaux. Une station ou une géante gazeuse n’exige pas un terrain de chasse. |
| [Exploration · Régions](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/docs/campagne/planetes-vivantes-20261210/catalogue-regions-v2.json) | 120 | 40 mondes, 80 surfaces, 40 intérieurs et 240 routes. |
| [The Isles · Principales](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/data/islesGrayhavenCampaignV1.json) | 16 | Verdant ouvre la campagne. Les sept autres missions de l’arc et les huit de Grayhaven complètent cette liste. |
| [The Isles · Annexes](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/data/islesStoryAnnexesV2.json) | 30 | 3 familles répétables suivies à part. Le volume ne mesure pas le multijoueur. |
| [Réserve · Secteurs définis](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/tests/reserve-hunt-habitat-all-sectors-v3.test.mjs) | 28 | Quatre mondes, huit secteurs antérieurs et vingt ajouts V3. Le test parcourt cinq ajouts par monde. |
| [Réserve · Modèles V9](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/data/reserveIslesNativeArtV9.json) | 8 | Revue visuelle en attente. Les modèles ne fournissent aucune animation native. |
| [Guerre de clans · Dossiers](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/tests/clan-war-source-dossiers-v117.test.mjs) | 108 | Douze campagnes et 48 dossiers narratifs, 24 RTS et 36 trimodes. Un dossier ne valide pas chaque mode. |
| [PIT · Packs facultatifs](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/systems/pitDlcCatalogue.generated.json) | 201 | Les deux exceptions au choix dans ce catalogue sont kok-warlord et stone-heart. |
| [Art V85 · PNG distincts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/data/recentSpriteLibraryV85.json) | 1396 | 1711 entrées de catalogue. Les poses statiques peuvent partager un même PNG. Leur présence ne prouve ni l’animation ni le placement. |
| [Montures · Clips référencés](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/data/userHunterMountAnimations.json) | 10 | 2 montures, 60 poses. Validation en mouvement encore ouverte. |
| [Langue et culture · Candidats à relire](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/631fafb16eeeabc5fd8926ede0f139461fa25a48/app/game/data/loreCoverageCandidatesV5.json) | 48 | Séparer l’individu, le clan, l’édition et la morphologie. N’attribuer aucun mot ni glyphe à la langue attestée sans source. |

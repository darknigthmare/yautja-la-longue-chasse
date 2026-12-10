# Reprise du chantier « État des planètes » — 10 décembre 2026

## Statut de ce dossier

Ce dossier préserve le travail récupérable après la déconnexion de l'environnement pendant l'assemblage. Il n'est pas une livraison intégrée au jeu et ne valide aucune version de production.

Base du chantier : `47e43fe35612d761af98f25980b3b424db43290c`.
Branche locale précédente : `feature/planetes-vivantes-20261210`.
Checkout de reprise : `/workspace/scratch/60a4955ce4c8/yautja-planets`, lien vers `/tmp/yautja-planets-suite-60a4955ce4c8`.
Checkout précédent : `/workspace/scratch/ecc5ee6772c7/yautja-planets-r1`, lien vers `/tmp/yautja-planets-r1-ecc5ee6772c7`.

La tentative finale de reconnexion a répondu HTTP 502. Aucune disponibilité des fichiers de ces chemins n'est garantie après la coupure. Les ressources présentes dans ce dossier Git sont, elles, indépendantes de cet environnement.

## Demande à poursuivre

L'utilisateur demande d'implémenter intégralement les améliorations de « État des planètes » dans la bible puis en jeu, de compléter les destinations de manière cohérente, d'animer très lentement les orbites pendant le temps de jeu actif avec leurs conséquences, et de générer les sprites manquants.

Une couleur, une lumière, une saison, un camouflage ou un état ne créent pas un nouvel astre ou une nouvelle espèce. Les mondes originaux de cette campagne restent distingués des lieux officiels de la franchise et de leur fidélité 1:1.

## État récupéré avant la coupure

Le registre local préparé comptait **92 corps dans 18 systèmes et 7 secteurs** :

| Type | Nombre |
| --- | ---: |
| Planètes | 48 |
| Lunes | 20 |
| Stations | 13 |
| Ceintures | 5 |
| Géantes gazeuses | 4 |
| Anomalies | 2 |

Les 48 planètes comprennent 8 chasses historiques et 40 destinations de reconnaissance. Les 40 profils utilisent 12 familles de terrain et 80 approches basse/haute. Ce sont 40 destinations avec profils propres, pas 40 campagnes ou 40 géométries entièrement uniques.

Les huit chasses historiques gardent leurs IDs, progression, trophées et récompenses. Les reconnaissances ont leur journal indépendant.

## Travail effectué dans cette reprise

### Navigation

Les 15 routes historiques restent inchangées. Neuf liaisons originales de type sauvage ont été ajoutées, pour 24 routes :

1. Oseris — Eryndor.
2. Eryndor — Sequoia.
3. Sequoia — Khar-Sul.
4. Khar-Sul — Eryndor.
5. Pelagos — Aruun.
6. Aruun — Velsith.
7. Velsith — Thren.
8. Thren — Aruun.
9. Khar-Sul — Velsith.

Les nouveaux systèmes disposent ainsi de voies de retour et d'une liaison entre leurs secteurs. Aucune route n'accorde de reçu de coque ou d'autorité de clan.

### Horloge

Le hook exige désormais `onCheckpoint(): boolean` : seule une confirmation d'écriture efface l'intervalle à conserver. Un refus ou une exception conserve cet intervalle et permet une nouvelle tentative au bout d'une seconde monotone, y compris pendant une pause sans faire avancer le temps de jeu.

Le temps orbital doit avancer uniquement pendant les scènes actives, s'arrêter pendant les pauses, l'onglet masqué et l'absence, et reprendre à son temps sauvegardé. Le calendrier narratif reste indépendant.

Le raccord de `GameClient` à ce booléen reste à terminer. L'ancienne callback retournait `void`, et `persist()` retourne une sauvegarde même en cas d'échec : il faut employer le statut confirmé de la transaction.

### Reconnaissance

Les fonctions du journal ont été complétées et testées : départ figé, migration de l'ancien format, préparation de l'abri, relevés, choix de voie, retour, connaissances persistantes, rejet des mauvais propriétaires/IDs/niveaux et protection contre le règlement répété d'un résultat.

Le nouveau codec ajoute dans le snapshot natif :

```ts
snapshot.checkpoint.planetarySceneV1 = {
  version: 1,
  runId,
  bodyId,
  routeId,
  authoredRuntime,
};
```

Le codec natif reste responsable de la santé, des armes, de la physique et des autres états du chasseur. Le marqueur supplémentaire vérifie les opérations de reconnaissance et leur identité. Le checksum détecte une corruption; il ne constitue pas une authentification réseau.

Un patch de `HuntCanvas` a été appliqué avant la coupure pour autoriser cette seule reprise authored identifiée, conserver le runtime, signaler la pause à l'horloge et geler la scène si son écriture est refusée. Ce patch n'a pas reçu de validation intégrée.

### Art

Trois atlas supplémentaires ont été générés : 20 portraits orbitaux originaux. Les octets PNG de ces atlas ont été conservés à partir des résultats de génération. Le manifeste fourni précise leurs identités, dimensions, empreintes et limites.

Couverture prévue des 40 reconnaissances : 16 portraits V10 existants à conserver, 4 nouveaux portraits déjà dans l'atlas initial, 20 portraits supplémentaires. Les 8 portraits de chasse historiques restent distincts.

Les franges externes colorées de certaines images restent à corriger au rendu ou à régénérer. Aucun nouveau portrait n'est déclaré intégré, techniquement vérifié en scène ou validé artistiquement par un humain.

## Vérifications réellement obtenues avant déconnexion

- 19 tests passés sur le socle antérieur : horloge pure, orbites hiérarchiques, lune/parent, lumière, radar, scan, dockage et autopilote mobile.
- 17 tests comportementaux passés sur le domaine de reconnaissance : les 80 approches passent le véritable validateur de niveau, et les objectifs utilisent leur véritable moteur pour les prérequis, positions, appuis, durée, pause, scanner et interaction.
- 12 tests passés sur les routes, les itinéraires et la conservation de l'horloge. Les reçus de coque de la preuve étaient obtenus via les commandes réelles d'acquisition; le rang Blooded était une fixture déclarée.

Ces décomptes correspondent à des suites séparées et à leurs révisions exécutées avant la coupure. Ils ne constituent pas une passe finale commune sur les fichiers reconstruits dans ce dossier.

La dernière variante du test de routes utilisait la vraie `defaultSave` via un bundle; elle a été interrompue par SIGKILL. Le dossier conserve si disponible la variante précédente réellement passée, avec sa provenance. Les vérifications TypeScript complètes ont été interrompues par manque de ressources. Le lint rencontré avait une dépendance récupérée incomplète. Aucun parcours navigateur, build final, fusion ou déploiement n'a été validé dans cette reprise.

## Ordre concret de reprise

1. Vérifier si les deux checkouts locaux sont accessibles. Préserver leurs fichiers avant toute opération de nettoyage.
2. Relire le catalogue `planetaryDestinationsV1.ts`, les modules `planetaryOrbitV1.ts` et `planetaryOrbitCatalogueV1.ts`, la bible locale et leurs différences par rapport à la base. Ces éléments antérieurs ne sont pas tous récupérés dans ce dossier.
3. Comparer les sources récupérées ici avec les fichiers locaux. Les textes reconstruits depuis les lectures/patches du tour ne sont pas présentés comme une copie binaire vérifiée du disque inaccessible.
4. Terminer l'hôte `PlanetaryExpeditionV1.tsx` et son dossier : insertion depuis la carte, scène native, suspension et reprise, rapport, nouvelle visite.
5. Dans `GameClient`, relier l'horloge à une écriture confirmée; réserver l'autorité du journal pendant un départ/checkpoint/retour; réconcilier une écriture dont la confirmation manque avant toute nouvelle action.
6. Valider le départ depuis les données réelles : reçu de coque, vaisseau sélectionné, système effectivement rejoint, absence de voyage/amarrage concurrent, scan et proximité actuelle de l'astre. Le choix visuel d'un système ne prouve pas une arrivée.
7. Étendre `renderPlanetaryDossier` pour transmettre position normalisée, ratio de carte, coque sélectionnée et système affiché. Recalculer la proximité au clic avec le temps orbital accepté.
8. Vérifier la reprise native de la position, de la santé, de l'équipement, des relevés et de la préparation partielle de l'abri; aucune restauration générique d'une autre scène authored ne doit être autorisée.
9. Déclencher un checkpoint lors d'une nouvelle observation, en plus du rythme périodique, et éprouver refus d'écriture/réconciliation/reprise.
10. Intégrer les sprites dans les marqueurs, la fiche et les voisins, sans remplacer les portraits historiques par ressemblance. Vérifier alpha, cadrage, tailles réelles, sélection et mouvement.
11. Jouer un parcours bas et haut de chaque famille, un aller-retour vers les nouveaux systèmes, une suspension/reprise et une seconde visite, puis vérifier les huit anciennes chasses.
12. Actualiser la bible, le catalogue, les preuves et les statuts. Publier une PR de fonctionnalité seulement avec le dossier exact assemblé et ses limites explicites.

## Périmètres encore conçus dans la bible

La simulation climatique globale, les marées/crues appliquées à toutes les routes, la gravité généralisée, les camps déployables universels, les migrations de toutes les espèces, les effets de calendrier sur toutes les factions et les grottes singulières à trois niveaux ne sont pas livrés par ce lot.

La déclaration d'un état reste précise : conçu, données, code, raccordé, testé en logique, parcouru en navigateur, art produit, art intégré, art revu.

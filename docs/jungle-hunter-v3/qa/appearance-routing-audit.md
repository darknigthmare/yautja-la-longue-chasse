# Raccord des apparences de campagne — 11 décembre 2026

Checkout : `/tmp/jh87-shared-appearance-v3`.
Sous-travail : `/root/sprites_v3_manquants`.

## Résultat

25 composants/modules de présentation consomment désormais `resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146)` au lieu de l’apparence de base brute pour le joueur adulte. Le loadout et l’inventaire réels restent ceux de la campagne ou du snapshot existant ; aucune transaction ne reçoit une sauvegarde entière dont l’apparence aurait été remplacée.

Les chemins animés mémorisent la résolution par objet `save`, avant tout retour conditionnel. Les départs Badlands/BadBlood gardent leur snapshot local. Le snapshot Isles porte aussi l’identité locale V3, sans changer les IDs du protocole réseau.

## Fichiers modifiés

- `app/game/AmengiCampaignV1.tsx` : kit de sortie présente, histoires ancestrales laissées au générateur existant.
- `app/game/BadBloodNativeHuntV3.tsx` : apparence du snapshot initial détaché.
- `app/game/BadlandsNativeHuntV1.tsx` : snapshot initial et nouveau départ ; sélection d’arsenal de l’éditeur inchangée.
- `app/game/BlackGodActionHandoffV1.tsx` : apparence transmise au parcours.
- `app/game/ClanShipInterior.tsx` : joueur dans la salle physique.
- `app/game/ClanShipOperationsPanel.tsx` : joueur des abordages.
- `app/game/GlassDesertExpedition.tsx` et `app/game/HomeworldExpedition.tsx` : joueur en déplacement.
- `app/game/HomeworldHub.tsx` : adulte, choix de source, placement, corps/dreads et retour M039 ; jeunesse conservée.
- `app/game/HomeworldPassageV67.tsx` : source, placement et corps cohérents.
- `app/game/HomeworldRegionHuntV1.tsx` : configuration du handoff régional.
- `app/game/HomeworldRegionV68.tsx` : adulte, source et placement ; jeunesse conservée.
- `app/game/Mausoleum.tsx` : visiteur actuel seulement, pas les chroniques ni les ancêtres.
- `app/game/MobilityGarage.tsx` : joueur convoyeur et cavalier, apparence de la monture inchangée.
- `app/game/OserisReturnR2M053Panel.tsx` : joueur revenu sur le terrain actuel.
- `app/game/QuatzaRijScene.tsx` : joueur du rite solo adulte seulement ; triade jeunesse, témoins et compagnons inchangés.
- `app/game/ReserveHuntDeploymentSceneV1.tsx`, `app/game/ReserveHuntFieldV1.tsx`, `app/game/ReserveHuntFieldV2.tsx` : apparence et état du masque cohérents, restrictions « lames seules » et sans équipement conservées.
- `app/game/ShipHub.tsx` : avatar du hub ; enregistrement de preset de loadout inchangé.
- `app/game/SpaceRescueRecoverySceneR1EH.tsx` et `app/game/SpaceRescueTransferSceneR1EE.tsx` : joueur des scènes physiques de secours.
- `app/game/TrophyTutorialBay.tsx` : joueur dans l’atelier ; contrat partiel compatible, propriétaire utilisé si createdAt absent.
- `app/game/WarpEpochsPanelV165.tsx` : parcours W-02 du chasseur actuel.
- `app/game/isles/islesHunterLoadoutV268.ts` : résolveur V3 et identité locale dans le snapshot de départ.
- `tests/hunter-appearance-routing-v3.test.mjs` : trois tests comportementaux.

## Vérification

- Trois tests d’intégration réussis, avec bundle esbuild et vrais composants React : ShipHub, acteur Oseris, handoff régional + snapshot Isles.
- Les tests vérifient corps/masque de tenue, maintien de l’armure réellement équipée, couleurs transmises, identité stable et absence de mutation de campagne. Ils ne constituent pas une preuve de pixels, de mouvement, de collision ou de perspective en navigateur.
- Fixture : deux armes et deux équipements valides, record Oseris débarqué explicite.
- Transpilation TypeScript des 25 sources : zéro diagnostic syntaxique. Aucun typecheck sémantique revendiqué.
- ESLint complet réussi pour 21 sources et le nouveau test, soit 22 fichiers.
- BadlandsNativeHuntV1 : les deux erreurs ESLint `react-hooks/use-memo` et `react-hooks/preserve-manual-memoization` sont identiques sur HEAD. Ces lignes n’ont pas été modifiées.
- HomeworldHub, ReserveHuntFieldV2 et ShipHub : lint complet non validé, arrêt par limite de heap à 384 Mo. Aucune nouvelle relance de ces gros fichiers.
- Le premier essai SSR via le helper de transpilation récursive avait rendu ShipHub correctement, puis subi un SIGKILL ; remplacé pour les tests finaux par le bundle esbuild ci-dessus.
- `git diff --check` réussi. Aucun commit ni push par cet agent.

Preuves internes : `appearance-routing-v3-tests.log`, `descendant-syntax-v3.json`, `descendant-eslint-batches.log`, `descendant-eslint-remaining.log`, `descendant-eslint-final-small.log` dans ce même dossier.

Le manifeste nécessaire au bundle Isles a été restauré depuis HEAD sans modification de contenu : `public/game/companions/actors-v1/manifest.json`, 5 604 octets, SHA-256 `310e5ec95cce19fbd07902b20db3580cfdd8902020cbaa0604bfa516d07053b8`.

## Points explicitement hors de ces changements

- `GameClient.tsx` et `app/dev/appearance-exercise.tsx` sont traités par l’agent parent ; aucun changement par cet agent.
- `WarpModuleBay.tsx` n’a qu’un appel depuis `/dev/session.tsx`, donc exclu du périmètre campagne.
- ClanWarFieldActionV1 et ClanWarConquestV1 résolvaient déjà correctement la tenue de campagne ; aucun changement.
- Les états historiques, la jeunesse, les transactions de l’éditeur et les presets enregistrés restent distincts de l’apparence portée.
- Isles est une caméra isométrique à 35 degrés avec quatre rotations selon son contrat existant. Les occurrences `fps` du HUD désignent la cadence, pas une caméra à la première personne.
- Ce raccord ne produit pas de nouveaux sprites, de nouvelles perspectives ni de masques sémantiques de recoloration. Les nouveaux IDs ne sont pas automatiquement attribués à chaque PNJ du jeu.

## Relecture des corrections finales du parent

Les deux constats finaux sont **résolus dans le code relu** :

- Le portrait du titre consomme désormais `campaignAppearanceV146(save)`, qui appelle le résolveur V3.
- Le preset utilisé pour créer l’arrivée et l’apparence capturée pour cette arrivée proviennent désormais de la tenue de campagne portée.
- `huntConfiguration` utilise `captureHunterAppearanceForDepartureV3`. Le helper clone les valeurs visuelles et le loadout. L’apparence reste dans la propriété de configuration existante, et `appearanceSnapshotV3` conserve sa version, l’identité et l’usure.
- `normalizeHuntConfiguration` reconnaît les nouvelles configurations V3, contrôle leur structure puis restaure leur apparence, leur identité et leur usure. Les rendus d’arrivée lisent cette configuration ; HuntCanvas lit directement `huntRuntimeSave.appearance` au lieu de résoudre à nouveau une tenue depuis les affectations courantes.
- `mountArrivalHunt` et la reprise affectent uniquement le `huntRuntimeSave` local. Le départ écrit `planetArrival`, `planetArrivalRun` et les états métier associés par `persistSocialProgress` ; il ne remplace pas l’apparence éditable de la sauvegarde principale par la tenue résolue.
- L’autosauvegarde de chasse réutilise `session.configuration` et actualise la durée écoulée : elle ne recapture pas les choix cosmétiques en cours de partie.

Aucun défaut bloquant de contrat, de priorité de tenue ou d’écriture de l’apparence principale n’a été identifié dans cette relecture ciblée. Cette conclusion est une **revue du code**, pas un parcours navigateur de départ, d’arrivée et de reprise effectué par ce sous-agent.

### Compatibilité des anciens départs

Un ancien sidecar dépourvu de `appearanceSnapshotV3` conserve la politique V147 : sa tenue est résolue lors du montage de la chasse et reste stable dans ce runtime. Cette compatibilité ne crée pas rétroactivement une capture V3 durable dans l’ancien sidecar ; lors d’un autre chargement, la tenue campagne alors affectée peut donc être réévaluée. La garantie de capture immuable au départ porte sur les nouvelles configurations V3.

Les tests supplémentaires regroupés par le parent ne sont pas déclarés réussis par ce rapport avant son résultat. Aucun test lourd ni nouvelle compilation globale n’a été lancé par ce sous-agent pendant cette relecture.

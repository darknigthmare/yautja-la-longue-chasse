# V24 — Lance-Fendue, mentor présent et exercices mobiles

## État de livraison au 8 décembre 2026

Lot développé à partir de `2ca32887c5ffad4a9cc42cf04d17b8ca38577421`, sur la branche de la PR #269. Deux exercices mobiles sont raccordés au panneau de résidence, au registre de sauvegarde existant et aux doctrines V23. Les créations concernent les deux cadets originaux et Lance-Fendue, personnage original déjà recruté par son propre accord.

Les sept suites Node du lot passent : **145 tests, aucun échec** — 119 pour entraînement, chasse, résidence et catalogue, plus 26 pour les registres de propriété et de châssis concernés par les corrections de types. ESLint et le contrôle TypeScript global passent. Les limites de recette sont consignées dans la section Validation. Cette livraison sur branche ne constitue pas une fusion ni une publication Vercel.

**Évolution V25 :** le [raccordement de Dhar’sek et le choix du mentor](acolytes-mentors-clan-v25.md) étendent ces exercices sans changer leur moteur. Cette suite précise la réservation du cercle, la compatibilité des anciennes séances et les nouvelles preuves de recette ; les résultats V24 ci-dessous restent ceux de leur lot d’origine.

## Accès en jeu

1. Recruter Saar-Kesh ou Vrakh-Sen par leur parcours existant, puis installer leur alcôve sur une coque autorisée.
2. Recruter Lance-Fendue par son propre consentement et l’installer sur la même coque. Il doit être libre de soins, de travaux et de mission ; un compagnon ayant choisi l’indépendance n’est pas requis comme instructeur.
3. Accomplir une nouvelle chasse avec le cadet physiquement déployé et extrait vivant. Le reçu de maîtrise V22 ouvre une séance.
4. Approcher le poste du **Cercle d’entraînement** : `training-arena` personnel, `entrainement` du Clan Ship. Dans le dossier du cadet, choisir **Exercice mobile avec Lance-Fendue**, puis lancer la tentative.
5. Se déplacer avec les flèches, ZQSD ou WASD, agir avec E/Espace ou les boutons tactiles. Après les trois objectifs, confirmer le compte rendu pour enregistrer la doctrine.

Les trois situations textuelles V23 restent accessibles avec le joueur comme guide. Les deux modes consomment la même réserve de preuves : une extraction ne peut pas valider une séance de chaque mode.

## Deux parcours distincts

| Cadet | Objectifs physiques | Échec ou refus |
| --- | --- | --- |
| Saar-Kesh | Relever une trace à proximité, contourner un écran pour scanner la cible pendant sa fenêtre lumineuse, rejoindre le partenaire holographique et l’escorter au sas | Scan trop éloigné, ligne de vue masquée ou hors fenêtre : aucune progression. Le partenaire a ses propres collisions et attend lorsque le cadet s’éloigne. |
| Vrakh-Sen | Rejoindre le poste de garde, réussir deux parades pendant les pulsations annoncées, laisser le partenaire franchir le passage puis fermer le sas | Parade manquée : tentative échouée. Fermeture avant passage : aucune réussite. |

L’arène mesure **640 × 360 unités**. La simulation avance à **30 pas par seconde**, avec un rayon de collision de 12 unités et une vitesse diagonale normalisée. Les obstacles et objectifs dessinés proviennent du même module que leurs règles physiques. Une tentative est limitée à **90 secondes**.

L’action exige un nouvel appui : maintenir la touche ne produit pas une suite de scans ou de parades. L’interface conserve un appui très bref entre deux pas de simulation. Une tentative ratée peut être recommencée sans frais et sans consommer la preuve réservée.

## Mentor et présence unique

`companionResidencePresence` reste l’autorité de localisation. Lorsqu’une séance est réservée et que tous ses participants sont disponibles, le cadet et Lance-Fendue sont projetés dans la salle d’entraînement. Les avatars quittent leur alcôve ; la chambre reste installée et étiquetée comme réservée. Aucune copie du mentor n’est ajoutée au roster.

La projection contrôle les accords, l’installation et l’affectation à la coque, les états médicaux, l’insertion planétaire, le déploiement, les travaux et l’indépendance. La disponibilité est recontrôlée à la confirmation. Le flag de projection `trainingActiveV24` distingue une séance active d’une simple alcôve située dans la salle d’entraînement. Il n’est pas sauvegardé.

Lance-Fendue ne peut encadrer qu’une séance à la fois, même si les deux cadets disposent de preuves. Une mise en réserve, une suspension ou un projet de réaménagement de l’un des participants interrompt la séance et libère la preuve. Une ancienne séance bloquée peut aussi être annulée depuis n’importe quel poste réel : il n’est plus nécessaire de repayer une alcôve sur la coque d’origine.

## Sauvegarde et preuve de réussite

Le propriétaire reste `SaveGame.companionResidence.trainingV23`. Aucun second registre de propriété, d’XP ou de personnages n’est créé.

- Les anciens reçus avec `mentorId: "player"` et leurs trois décisions sont conservés.
- Une nouvelle séance mobile porte `mentorId: "lance-fendue"` et `arenaV24: { version: 1, startedRevision }`. Son tableau de décisions reste vide : les mouvements ne fabriquent pas des réponses de dialogue.
- `finish-cadet-sparring` exige le même propriétaire, la révision actuelle, la réservation `startedRevision`, le bon poste, la même coque et les deux participants disponibles.
- La commande transmet une bande d’entrées `{ x, y, action, frames }`, plafonnée à **512 segments et 2 700 pas**. Le reducer rejoue le moteur et exige un résultat réellement réussi. Un score ou un booléen fournis par l’interface ne sont pas acceptés.
- Le reçu conserve la bande, le mentor, la preuve de chasse et `completedRevision`. L’import vérifie de nouveau le déroulé et son rattachement au cadet. Les champs inconnus, identités inventées, révisions futures, doublons et entrées après la fin sont rejetés.
- Un cache borné de validations utilise le contenu de la bande et l’identité du cadet. Modifier un tableau déjà validé ne conserve pas sa validation.

La réservation est persistante, mais une tentative mobile inachevée reste locale. Après fermeture ou rechargement, elle recommence à l’entrée du parcours avec la même preuve réservée. Elle ne reçoit aucun crédit de réussite. En cas de refus d’écriture, l’interface conserve une tentative réussie et permet de confirmer à nouveau ; elle n’annonce pas l’enregistrement avant l’accord du writer de campagne.

La perte de focus, un onglet masqué, l’indisponibilité du poste ou une interruption d’affichage de plus de 250 ms met l’exercice en pause. Les entrées sont relâchées et la reprise doit être explicite. Aucun temps de jeu perdu n’est rattrapé sous forme de pulsations instantanées.

## Effet sur la progression

Une réussite accorde la **même doctrine V23**, sans cumul supplémentaire : pistage pour Saar-Kesh, arrière-garde pour Vrakh-Sen. Les effets bornés déjà raccordés à la chasse restent ceux du [document V23](acolytes-entrainement-tactique-v23.md).

Chaque réussite ajoute 30 de fatigue, jusqu’à 60. Une nouvelle extraction vivante du même cadet récupère 15. Il n’y a ni XP supplémentaire, ni Marques, ni promotion sociale, ni arme, ni droit de coque. La limite demeure 128 reçus par cadet. Le catalogue d’acquisition affiche séparément le nombre de séances mobiles réellement validées avec Lance-Fendue.

## Corrections des lots précédents

1. `companionMasteryRecordForV22` mélangeait une déclaration de fonction et une flèche : le module ne compilait pas. Son corps de fonction est corrigé.
2. Le validateur V23 exigeait `completedAt`, alors que le reducer écrivait et contrôlait `completedRevision`. Toute séance achevée était donc rejetée. Le contrat est maintenant cohérent et testé avec import/export.
3. Les entraînements appliquent désormais le refus d’un compagnon indépendant et de sa présence dans une insertion planétaire.
4. L’annulation et les mutations d’affectation ne laissent plus une preuve captive d’une ancienne coque.
5. Les fixtures anciennes de loyauté, chronologie et récompenses ont été rapprochées des règles réelles : les choix acceptés sont sélectionnés explicitement et la récompense normale de chasse reste distincte d’un éventuel gain indu de maîtrise. Le test du catalogue distingue les valeurs de conception explicitement proposées des champs encore inconnus.
6. Le garde entier de `mobility/chassisV21` précise son type TypeScript, sans modifier ses conditions de validation. L’index de propriété conserve explicitement le reçu de remise en service validé avant d’en lire les champs. Ces corrections lèvent les erreurs de types préexistantes révélées par le contrôle global.

## Carte d’intégration

| Contrat | Module |
| --- | --- |
| Pas fixe, collision, visibilité, parades, escorte et relecture | `app/game/systems/cadetSparringV24.ts` |
| Types additifs, anciens reçus et doctrine partagée | `app/game/systems/companionTrainingV23.ts` |
| Transaction, présence, mentor, interruption et import | `app/game/systems/companionResidence.ts` |
| Contrôles de station et confirmation par writer | `app/game/CompanionResidencePanel.tsx` |
| Tentative locale, commandes et rendu | `app/game/CadetSparringArenaV24.tsx` et CSS associé |
| Avatars uniques aux quartiers et au cercle | `app/game/CompanionQuartersScene.tsx` |
| Lecture des séances par acteur | `app/game/systems/acquisitionProgressionV1.ts` |

La méthode suit `docs/GAMEDEV_AGENT_GUIDE.md` et les références épinglées `custom-engines` et `save-systems`. Les dépendances verrouillées du projet sont conservées.

## Validation et limites

Commande comportementale exécutée sur les sources du lot :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/companion-residence.test.mjs \
  tests/hunt-insertion.test.mjs \
  tests/acquisition-progression-v1.test.mjs \
  tests/cadet-sparring-v24.test.mjs \
  tests/ownership-workshops-v1.test.mjs \
  tests/mobility-multi-chassis-v21.test.mjs \
  tests/mobility-derelict-clan-v23.test.mjs
```

**145 tests réussis, aucun échec ni scénario ignoré** : 62 résidence et intégrité, 57 répartis entre chasse, catalogue et moteur mobile, 26 de propriété/châssis. Les scénarios couvrent les deux parcours, anciennes sauvegardes, indépendance, absence, soins, déploiement, transfert, mentor occupé, station/coque erronées, traces altérées, révisions et consommation unique. Le rendu SSR contrôle la présence unique des avatars, y compris au Clan Ship lorsque l’alcôve se trouve elle-même dans la salle d’entraînement. Il ne prouve pas les pixels ni les interactions dans un navigateur.

ESLint des modules modifiés est réussi sans avertissement. La génération des types Next et le **contrôle TypeScript global** sont réussis. Le contrôle complet a été exécuté avec `node --max-old-space-size=3072 node_modules/typescript/bin/tsc --noEmit` après correction des gardes de types cités plus haut. Le composant mobile et ses dépendances ont été assemblés pour navigateur par esbuild ; le rendu SSR des deux cadets est réussi.

Les suites `tests/ownership-workshops-v1.test.mjs`, `tests/mobility-multi-chassis-v21.test.mjs` et `tests/mobility-derelict-clan-v23.test.mjs` vérifient également les deux gardes de types touchés. Le helper d’achat V21 a été corrigé pour laisser les scénarios envoyer une révision périmée ou un autre propriétaire, au lieu de les remplacer par des valeurs valides.

**Recette navigateur non obtenue dans cet environnement** : le wrapper Chromium système vise un binaire absent, le téléchargement Playwright reçoit HTTP 403 et aucun paquet Chromium utilisable n’est disponible dans le cache système. Les commandes et la pause ont été revues dans le code, mais ne sont pas déclarées testées par interaction navigateur. Aucun résultat de performance ou de fidélité artistique n’est revendiqué. La CI GitHub doit être relue sur le commit poussé ; le workflow V23 est étendu aux sources et tests V24.

## Travaux suivants

- Recette navigateur des deux parcours dans le panneau réel : clavier, tactile, perte de focus, refus d’écriture, rechargement, échelles et lisibilité.
- Mentors supplémentaires, Elders et spécialistes avec leurs conditions propres ; fatigue du mentor et désaccords contextualisés.
- Gestes, impacts, voix et animations spécifiques aux exercices ; le rig des cadets et le portrait de Lance-Fendue sont réutilisés, sans nouvelle certification 1:1.
- Duels libres et attaques signatures en mission, niveaux de loyauté originaux et exercices d’équipage.

Dans le CSV, `TESTE_LOCAL_PR269` signifie une vérification automatisée locale documentée. Ce statut ne remplace ni la recette navigateur, ni les checks GitHub, ni une fusion. Les tâches englobant des Elders, de nouveaux sprites ou des systèmes non réalisés restent ouvertes.

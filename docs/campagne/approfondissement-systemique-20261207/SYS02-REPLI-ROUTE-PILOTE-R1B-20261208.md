# SYS-02 R1B — Repli sur une route interstellaire engagée

**8 décembre 2026 — lot de code sur PR #278 (brouillon, non fusionnée).**
**Statut : intégration de route PARTIELLE, exécution CI/navigateur/art à prouver.** Il ne s'agit **pas** d'une simulation physique de lancement atmosphérique ou de vol orbital réaliste.

Cette livraison prolonge la [fiche mère SYS-02](02-voyage-spatial-depart-retour-secours.md), [l'audit des continuités R1](SYS02-VOYAGE-SPATIAL-CONTINUITE-R1-20261208.md), [SYS-18](18-transitions-cinematiques-et-continuite.md) et [SYS-19](19-abordage-infiltration-sabotage-extraction.md). Le contexte de l'abordage V4/V5.1 de la PR #270 est distinct et **non considéré fusionné à main**.

## 1. Pourquoi changer le vrai runtime V159 ?

Le système de routes V159 sait engager une liaison (15 routes, 12 systèmes présents), parcourir des étapes, résoudre des incidents parmi 36, puis enregistrer une arrivée. Avant ce lot, un joueur ne pouvait **pas** interrompre volontairement sa traversée pour rejoindre l'origine sur les segments parcourus. Quitter simplement la carte ne change pas la position du vaisseau et ne clôt aucun voyage.

Un nouveau voyage fictif ou une téléportation au hangar aurait contourné les impacts sur cargaison, classe de coque et incidents. Le repli est donc **une transition du trip V159 déjà présent**, sans second champ à la racine de SaveGame.

## 2. Implémentation de la boucle jouable

**Points d'entrée modifiés :**
- `app/game/systems/spaceRoutesV159.ts` : actions typées, pilotage déterministe, validation stricte, journal de repli dans le même carnet, départ suivant lié au prochain tripId.
- `app/game/SpaceRoutesPanelV159.tsx` : gestes et retour de télémétrie, progression et bilan directement au poste de route déjà affiché sur la carte et dans la guerre des clans.
- `app/game/systems/spaceTravelBoardingV1.ts` : un contact hostile déjà engagé ne disparaît pas via un ordre de demi-tour ; les contacts de l'aller ne sont pas redéclenchés durant le parcours inverse.
- `tests/space-route-return-sys02.test.mjs` : 9 scénarios ajoutés, indépendants du nombre de tests des suites historiques.
- `.github/workflows/sys02-route-return.yml` : job ciblé de qualification par GitHub Actions (suite V159, contacts, combat et nouveau repli, plus lint ciblé).

### Phases réellement pilotées par action

1. **Avant tout mouvement :** `cancel-before-movement` ferme le trip, préserve le propriétaire, l'ID du voyage et le registre de coque et inscrit une annulation sans arrivée ni prime. Cette annulation n'invente pas de remboursement de carburant W3-S18.
2. **Après au moins un segment :** `begin-return` conserve le `tripId`, l'ID de la coque et la destination évitée, puis crée `trip.returnV1` avec le nombre exact de segments déjà parcourus.
3. **Aligner :** `return-steer` corrige un écart de -2 à +2 crans ; `return-align` exige l'écart zéro.
4. **Pousser :** `return-throttle` passe entre 0 et 2 crans. `return-burn` à 1 cran récupère un segment ; à 2 crans, recule vers le repère sûr et incrémente le compteur d'erreurs **sans récupérer de segment**. La limite de compteurs reste bornée.
5. **Freiner :** après le dernier segment, le poste exige vitesse nulle puis `return-dock`, sans possibilité de terminer par `advance` (qui effectuerait à tort un trajet vers la destination).
6. **Consigner :** `trip=null`, `location=system(origin)`, journal `retreatLogV1` séparé de `arrivals`, incidents passés conservés. Une route non atteinte n'est jamais ajoutée comme arrivée et aucun trophée, acquisition ou rang n'est distribué.
7. **Replanifier :** la carte V159 étant revenue au système de départ, le joueur peut engager une autre liaison disponible, avec le prochain ID de voyage et un nouveau risque d'incident. **Le jeu ne facture pas encore un carburant matériel pour cette nouvelle route : ne pas le prétendre.**

**Raccrochement source :** SPACE-E24, « Un cap changé », propose « route de retour ». Choisir cette seconde option **enregistre la décision**, puis le pilote doit **exécuter** le repli : le dialogue ne téléporte pas la coque. Cela ne transforme pas encore les 35 autres incidents en scènes interactives complètes.

## 3. Sauvegardes, gardes et limites

- Les nouvelles propriétés `trip.returnV1` et `spaceRoutesV159.retreatLogV1` sont **facultatives**, dans le schéma versionné V159. Les parties antérieures sans ces champs restent acceptées par `inspectSpaceRoutesV159`.
- Chaque checkpoint relu vérifie propriétaire, tripId, route, segment d'origine, progression, phase, correction latérale, vitesse, limites de compteur et correspondance entre log d'arrivées et logs de retraites. Une version future ou un autre propriétaire est refusé sans effacement par la logique de sauvegarde.
- Une tentative d'incident non résolu au segment courant bloque le début du repli : la décision ne peut pas être effacée. Un vaisseau encore amarré au Clan Ship ne peut pas piloter.
- La passerelle de contact refuse `begin-return` si un assaillant hostile est déjà en attente, empêchant un contournement gratuit. Un navire de passage non hostile peut être laissé derrière par demi-tour sans combat.
- Si un affrontement contre un contact a déjà eu lieu mais que sa sauvegarde a échoué, `GameClient` interdit `advance` et `begin-return` jusqu'à confirmation du rapport : la retraite ne fait pas disparaître les pertes ou la prise. Aucun contact supplémentaire n'est tiré durant le parcours inverse dans ce premier modèle discret.
- Les transitions sont produites en mémoire puis **écrites par `GameClient.persistSocialProgress` déjà existant** ; si l'écriture durable échoue, l'ancien état reste présenté au joueur et la manœuvre n'est pas revendiquée comme confirmée.
- Le carnet conserve les 64 derniers replis au plus et ne déduit aucune nouvelle coque acquise de l'issue de ce repli.
- Les crans ne sont pas des kilomètres, secondes ou newtons canoniques. Le rendu utilise le poste actuel, pas une nouvelle planche de sprites 1:1.

## 4. Cas limites et suites à réaliser

| Situation | Couvert dans ce lot | Étape encore manquante |
| --- | --- | --- |
| Cancel avant départ et départ ultérieur | action et registre sans prime | annulation physique de quai / caméra extérieure |
| Repli après 1–N segments | choix + suite de gestes et position finale d'origine | vraie géométrie locale de transit, collisions, plan spatial à échelle mesurée |
| Surpoussée | recul contrôlé et perte de progression possible | réaction au module propulsion réel et à la masse chargée |
| Incident V6 déjà rencontré | choix et effets V159 conservés | coût matériel, IA physique et conséquences propres à 36 incidents |
| Rencontre hostile | blocage de contournement et absence de nouveau contact après demi-tour | IA de poursuite et escorte durant la retraite |
| Perte de coque, avarie, dérive | **non couvert par R1B** | SYS-02 R1C/R1E : dommages prouvés, réparation avec pièce, véritable secours et épave visitable |
| Compagnons / cargaison | aucun changement d'identité pendant les ordres du carnet | constater embarquement, capacités, débarquement et transferts réels à l'échelle |
| Chronologie de héros | pas d'avancée arbitraire du temps de navigateur dans cette boucle | SYS-16 : date de retour, avertissement et fenêtre de recrutement |
| Art | aucune certification 1:1 | vues de navire, moteurs modulaires, HUD de pilotage complet, VFX et SFX |
| Recette | tests de code et CI ajoutés | attendre le résultat réel des tests ciblés, puis navigateur clavier/manette/tactile et perf |

## 5. Recettes de qualification

La suite `tests/space-route-return-sys02.test.mjs` spécifie :
- annulation avant le mouvement sans arrivée, puis nouvel ID de voyage ;
- manœuvre contrôlée alignement → poussée → recul si trop vite → freinage → retour ;
- incident E33 d'abord réglé, puis 2 segments de retour, avec journal intact ;
- lecture de sauvegarde, export/import, et vérification d'absence de prime ;
- refus des checkpoints altérés, propriétaire étranger, fausse arrivée et logs dupliqués ;
- hostilité non contournable et tirages de l'aller désactivés pendant le repli ;
- UI SSR du retour, contact non hostile et bilan sans fausse arrivée ;
- incident E24 : décision de retour puis manœuvre obligatoire ;
- contact passant évitable par une retraite, mais garde du résultat de combat déjà joué et non enregistré.

**Avant de qualifier INTÉGRÉ/TESTÉ :** consulter le SHA du commit testé et les résultats CI (et la recette navigateur). Une suite créée n'est pas une suite réussie ; un contrôle SSR n'est pas un test de manette ni une validation artistique.

## 6. Prochain ordre d'exécution concret

**R1C — défaut de propulsion/déroutement vérifié** : prendre des dégâts issus du vrai combat spatial, garder l'intégrité de la même coque, interdire la poursuite dangereuse, proposer réparation si pièce/atelier/pilote existants ou demi-tour piloté avec limites, puis enregistrer la conséquence sans dupliquer l'inventaire. La version actuelle du rapport de combat ne transporte pas encore un état de module persistant exploitable : il ne faut pas fabriquer une valeur de coque à partir des deux seuls choix de l'incident.

**R1D–R1H** : relier les 36 incidents à des scènes réelles, puis balises/détresse/évacuation/épaves, avertissements chronologiques, sprites/SFX/VFX/QA. Chaque réception sera séparée par module, test et source.

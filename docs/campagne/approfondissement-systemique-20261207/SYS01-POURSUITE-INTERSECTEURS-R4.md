# SYS-01 R4 — Poursuite à pied entre deux secteurs réellement reliés

**7 décembre 2026 — vertical slice de code, validation globale à confirmer.** Complète [R3 — Proies Apex persistantes](SYS01-PROIES-PERSISTANTES-R3.md), sans remplacer la [bible intégrale de chasse](01-chasse-de-la-traque-au-trophee.md).

## Objectif et frontières vérifiables

Le terrain Oseris-IV possède déjà six secteurs nommés, une géométrie commune de 8 400 unités et un réseau de **liaisons physiques**. Le camp avancé de Vey et la clairière de l'orage sont voisins, reliés par une connexion de type `walk`, avec une frontière déterministe définie dans `app/game/worldScreens.ts`. Ce n'est **pas** un chargement de planète, ni une seconde carte, ni un saut invisible. L'état du joueur, de Vey et des traces existe dans le même runtime.

**R4 expérimente une seule traversée :** lorsque la commandante Vey est dans le camp, sa fuite peut progresser jusqu'à la clairière. Si elle est déjà dans la clairière, le trajet inverse vers le camp est possible. La destination utilise le lien exact `jungle-camp--jungle-arena` et une position intérieure au secteur de destination calculée à partir des limites de la carte.

Le Cryostalker conserve sa fuite R3 dans son secteur de chasse. Ses passages depuis le nid comprennent des accès verticaux / des dangers non qualifiés pour cette locomotion : le jeu **ne suppose pas** qu'il sait emprunter le passage de Vey. Les six autres Apex conservent également leurs mécaniques spécifiques.

## Parcours joué du premier pilote

1. Vey combat suivant son IA et ses attaques réelles ; l'apparition de la fuite nécessite d'abord une vraie blessure.
2. La fuite est télégraphiée avant le déplacement. Le biomask annonce le prochain secteur, sans donner un résultat immédiat.
3. Vey court réellement jusqu'à la frontière partagée. Sa position est actualisée progressivement ; les empreintes sont émises par `emitEnemyFootprint`, le système déjà utilisé pour les adversaires mobiles.
4. Lorsque la **position de l'acteur** traverse la frontière, une notification indique le passage de secteur. Le joueur doit parcourir la même route et peut encore attaquer la cible. Un filet ou une restriction qui immobilise réellement Vey met également en pause le compte à rebours de fuite : pas de course cachée pendant qu'elle est captive.
5. Une blessure mortelle durant la course annule la fuite et rend au joueur le rite normal de prélèvement. Aucune disparition/résurrection n'est créée à cet instant.
6. Si Vey atteint l'intérieur du nouveau secteur, elle peut échapper à cette poursuite ; le joueur doit alors regagner le véritable transport.
7. L'état de la chasse et de l'équipe est enregistré par le **checkpoint existant**, sans nouveau compteur de rang ou inventaire.
8. La destination (`lastSeenR4`) n'est enregistrée durablement dans la campagne que si la fuite a réellement atteint un point reconnu par la carte et si le résultat porte l'identité de Vey. La mémoire est une **dernière position connue**, pas un détecteur d'ennemi temps réel.
9. À la tentative suivante, la même cible porte ses blessures et est replacée près de cette dernière position de secteur, avec les limites de déplacement ajustées pour éviter un rappel instantané de l'ancienne arène.
10. Après la phase de reconnaissance du nouveau parcours, le biomask peut montrer « DERNIER CONTACT » sur le terrain. **Le joueur doit physiquement atteindre ce point et effectuer un scan [V]** pour consigner « Ancienne piste de Vey » dans le journal du wristcomp ; un autre scan lointain ne le fait pas. Le repère disparaît après ce scan local ou après un véritable scan de la proie. L'indice n'octroie ni honneur ni trophée.

## Données et garanties de reprise

| Donnée | Propriétaire et invariant |
| --- | --- |
| `PreyFlightV1.routeR4` | Route gelée au déclenchement, avec version, IDs de secteurs, liaison, frontière et destination ; ne change pas après passage |
| `PreyFlightV1.enteredSectorR4` | Passage franchi une seule fois, conservé lors d'une sauvegarde/reprise |
| `PreyContinuityV1.lastSeenR4` | Secteur, lien et coordonnée de dernière fuite, seulement si le registre valide la vraie connexion |
| `MissionProgress.preyContinuityV1` | Faits de proie persistants, indépendants du butin ; aucune récompense donnée par une trace |
| `HuntCanvas.tracks` | Traces générées physiquement dans la simulation ; ne pas prétendre qu'elles sont perpétuelles |
| `HuntCanvas.wristcomp.journal` | Signature de passage historique validée par la portée du scanner ; sauvegardée avec la chasse active et jamais convertie en récompense |
| `trophyClaims` / `specimensV112` | Toujours soumis aux preuves de prélèvement, transport et extraction du lot R1/R2 |
| `worldScreensFor` | Source unique des frontières et liens ; aucun graph de seconde main |

Les données du point de sortie sont normalisées contre l'**unique connexion réellement publiée**. Toute autre planète, tout lien inventé, toute latitude/longitude étrangère ou toute position hors du waypoint admis est rejetée au chargement. Les sauvegardes R1–R3 sans `routeR4` et `lastSeenR4` restent valides avec leur comportement antérieur.

## Recettes de test

- [ ] R4-01 : contrôler le secteur initial réel du boss de Vey et la connexion `walk` `jungle-camp ↔ jungle-arena`.
- [ ] R4-02 : vérifier que le boss traverse la frontière en frames sans téléportation, sans perdre son identité ni sa barre de vie.
- [ ] R4-03 : vérifier l'unicité de l'annonce de franchissement et la présence de véritables traces générées pendant la course.
- [ ] R4-04 : sauvegarder pendant le trajet, restaurer, finir sans rejouer deux fois le passage.
- [ ] R4-05 : tuer Vey avant le waypoint → rite Apex, aucune fiche « échappée » inventée.
- [ ] R4-06 : fuir sans prélever ou mourir après avoir tué Vey → état de la cible conservé, aucun trophée octroyé.
- [ ] R4-07 : nouvelle tentative → identité, blessure, secteur et coordonnées cohérents ; le rang et les objectifs restent à réaliser.
- [ ] R4-08 : charger un ancien R3 sans `lastSeenR4` → repli ancien valide et aucune destination forgée.
- [ ] R4-09 : fichier importé avec liaison, secteur, direction, coordonnées ou ID de proie falsifiés → rejet.
- [ ] R4-10 : valider que le Cryostalker, les boss fixes, les DLC et les niveaux hébergés ne reçoivent pas les routes du pilote.
- [ ] R4-11 : test clavier/manette/tactile : atteindre le dernier contact, scanner réellement avec [V], vérifier l'entrée unique du wristcomp et la disparition du repère ; aucun honneur gratuit.
- [ ] R4-12 : charge, performance, hitboxes au passage, obstacles et relief dans le vrai navigateur.

**Statut :** règles et raccords proposés dans une PR, tests ajoutés au dépôt. Ne cocher les recettes qu'après exécution et journal de preuve ; les éventuels contrôles Vercel/Actions indisponibles ne constituent pas une validation.

## Suites à traiter pour la chasse complète

**R5 — multi-régions instanciées :** enregistrer sortie/entrée de régions réellement distinctes et destinations atteignables par voies selon largeur, hauteur et mode (à pied, escalade, véhicule, monture). Le passage doit posséder une scène d'entrée, une sortie en sens inverse, un état de groupe et un checkpoint atomique.

**R6 — évasion intelligente :** proies blessées cherchant un véhicule autorisé, équipage, carburant, itinéraire, quai, navette ou refuge. Ne pas autoriser la fuite spatiale avant que SYS-02 ne fournisse les véritables opérations de décollage et de poursuite.

**R7 — univers persistant :** témoins identifiables, chasseur rival possédant réellement la prise, réactions des clans, renseignements retardés et archives biomask prouvables.

**R8 — finition :** locomotion et blessures fidèles à chaque espèce, vrais sprites et proportions validés, VFX/SFX de traces, scènes de fuite/capture/interception, cinématiques de retour et revue sur sources.

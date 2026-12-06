# Trois missions jouées en personne · 6 décembre 2026

Ce document décrit trois ajouts du 6 décembre 2026 : la sortie Outer Ops menée en personne, R2-M039 en temps réel et les rampants autonomes de R2-M017. Il précise ce que chacun écrit dans la sauvegarde et ce qui disparaît au rechargement.

Preuves visuelles : `production/qa/evidence/bible-missions-v1-20261206/`.

## Outer Ops · « Mener la sortie en personne »

Un ordre Outer Ops envoyé depuis la guerre des clans (reconnaissance, interception ou escorte) se règle normalement à son échéance. Dans la fenêtre « Transmissions des détachements », le dossier de l'ordre propose aussi de mener la sortie soi-même. La sortie se joue alors sur le moteur de chasse en temps réel, et l'action jouée dépend du type d'ordre.

- Le résultat ferme l'ordre une seule fois, par le même compte rendu que la résolution chronométrée. L'ordre quitte la liste des ordres en cours, donc le minuteur ne peut plus le régler ensuite.
- L'ordre ne peut pas être mené s'il a été rappelé ou si son échéance est déjà passée.
- Fichiers : `app/game/systems/clanWarOuterRealtimeV115.ts`, `app/game/data/clanWarOuterRealtimeV115.json`, le bouton dans `app/game/ClanWarOperationsV115.tsx`.

**Limite connue, acceptée.** L'état « sortie menée en personne » n'est pas sauvegardé pendant la sortie. Si le joueur recharge la page avant la fin de la sortie, l'ordre redevient un ordre chronométré ordinaire et le minuteur le reprend à son échéance.

## R2-M039 · « Revenir chez les siens » en temps réel

À l'Officier des quais (Contrôle d'amarrage), pendant la remise en service du relais (étapes « assigné », « pièce prête » ou « monté »), le joueur choisit au départ entre deux versions :

- la version d'origine : les boutons de l'atelier et du quai ;
- la version en temps réel : « Mener la remise en service · temps réel ».

Le choix n'est jamais sauvegardé. Les deux versions restent disponibles à chaque visite.

Le parcours en temps réel mène du quai à la rue des ateliers, puis au relais. Il comporte trois étapes : le quai, l'atelier des parures et la platine du relais. Il faut ensuite déloger un dos-coquille du rivage niché dans le relais (créature originale) et rejoindre l'Officier, qui sert de témoin. Les habitants commentent les chasses réellement inscrites au reçu.

- Le parcours n'aboutit que si le chasseur termine toutes les étapes en vie. Le résultat est alors rejoué comme les actions des boutons (pièce reçue, montage, test) par le réducteur existant. La sauvegarde ne gagne aucun champ.
- Un échec ou un abandon n'inscrit rien : le registre reste à l'étape d'avant.
- Le rapport et le choix du lien à renouer restent au bouton d'origine de l'Officier.
- Fichiers : `app/game/systems/homeworldReturnRealtimeM039.ts` (avec `homeworldReturnActionLaunchM039V1`), `app/game/data/homeworldReturnRealtimeM039.json`, `app/game/HomeworldReturnRealtimeM039.tsx`, `app/game/HomeworldReturnM039.tsx`, `app/game/HomeworldHub.tsx`.

**Rechargement.** Un rechargement pendant le parcours en temps réel n'inscrit rien. Le joueur reprend au quai, avec le même choix entre les deux versions.

## R2-M017 · Rampants autonomes dans le Temple

Les « Rampants des conduits » sont une vermine originale du Temple des Trois Ombres. Ils agissent seuls dans le moteur existant du Temple (`FirstHuntSoloV70`) :

- **Perception.** Un rampant voit dans un cône devant lui, à hauteur du sol : un chasseur perché sur une corniche haute lui échappe. Il entend aussi, de tous côtés, la marche, une réception de saut et un coup de lame. Sa vigilance monte puis retombe, et il garde en mémoire la dernière position connue du chasseur.
- **Décision.** Une table de transitions explicite règle son comportement : il rôde, se met aux aguets, traque, annonce son bond, bondit, se reprend ou fuit. Il est abattu à la lame. Il ne bondit jamais sans prévenir.
- **Action.** Le bond blesse le chasseur par le même chemin que les autres dangers du Temple : vitalité, temps d'invulnérabilité, point sûr après une défaite. Une sauvegarde prise après une blessure se recharge normalement.
- Les rampants n'apparaissent que dans la Nef des Anneaux, pendant l'étape du drone, et dans la Vanne de Quarantaine, pendant les étapes du drone et de la quarantaine. Ils n'entrent jamais dans les salles profondes, où la touche Lame sert au signal de triade.
- Le hasard (pauses de ronde, durée de l'annonce) vient d'une graine. Avec la même graine et les mêmes commandes, le combat se déroule à l'identique.
- Fichiers : `app/game/systems/templeActorsM017.ts`, `app/game/data/templeActorsM017.json`, `app/game/templeActorsM017Rendering.ts`, `app/game/FirstHuntSoloV70.tsx`.

**Limite connue, acceptée.** Les rampants ne sont pas sauvegardés, ce qui garde intact le contrat de sauvegarde du Temple. Après un rechargement ou une défaite, ils réapparaissent à leurs postes de départ, recréés depuis leur graine. Un rampant abattu revient donc si le joueur recharge avant d'avoir quitté la salle.

## Recette navigateur

Recette du 6 décembre 2026 sur le serveur de développement desktop (Vite, port 3314), Chromium sans interface, interactions à DPR 1 et captures à DPR 2. Rapport : `m039-report.json`. Script : `scripts/qa-bible-missions-m039-v1.mjs`.

**R2-M039 · parcours interrompu (fait).** Sauvegarde de recette déclarée : rang Blooded, chasse `jungle-vey` terminée une fois, registre du quai à l'étape « assigné », chasseur placé à l'Officier des quais.

- `m039-01-officier-choix-temps-reel.png` : dialogue de l'Officier, panneau classique et bouton « Mener la remise en service · temps réel ».
- `m039-02-briefing-temps-reel.png` : briefing du parcours en temps réel.
- `m039-03-insertion-moteur-de-chasse.png` : briefing du moteur de chasse « Revenir chez les siens » (quai, atelier, relais et témoin ; mondes visités : Oseris-IV), bouton « Commencer la chasse ».
- `m039-04-quai-en-temps-reel.png` : le chasseur sur le quai après 2 s de marche, objectif « 0/3 signatures », une créature au contact, message « Impact subi : -8 intégrité ».
- `m039-05-recu-interrompu.png` : reçu « Remise en service interrompue » après « Abandonner la chasse ».
- `m039-06-retour-officier.png` : retour à l'Officier, les deux versions restent proposées ; message « Le registre du quai reste à l'étape où tu l'avais laissé ».
- Sauvegarde relue après le reçu : étape « assigné », inchangée.

**Non fait.** Le parcours jusqu'au reçu de réussite (actions du quai rejouées par le réducteur, état « commissioned ») n'a pas été joué en navigateur. La sortie Outer Ops « Mener la sortie en personne » n'a pas été recettée en navigateur : ses tests unitaires passent, le bouton n'a pas été cliqué depuis une partie.

## Tests

- `tests/temple-actors-m017.test.mjs` : perception, décision, action et déterminisme.
- `tests/homeworld-return-realtime-m039.test.mjs` et `tests/homeworld-return-realtime-m039-launch.test.mjs`.
- `tests/clan-war-outer-realtime-v115.test.mjs`.

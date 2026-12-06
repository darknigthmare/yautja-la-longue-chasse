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

Recette du 6 décembre 2026 sur le serveur de développement desktop (Vite), Chromium sans interface, interactions à DPR 1. Rapports : `m039-report.json` (parcours interrompu, et parcours réussi sous la clé `successRun`) et `outer-report.json`. Scripts : `scripts/qa-bible-missions-m039-v1.mjs` (port 3314) et `scripts/qa-bible-missions-outer-v1.mjs` (port 3318).

**Résolution des captures.** `m039-01` à `m039-06` font 1280 × 800 : la bascule DPR 2 par CDP n'était pas reprise par `page.screenshot`. Les scripts capturent maintenant par CDP (`Page.captureScreenshot`) : `m039-07`, `m039-08` et `outer-01` à `outer-05` font 2560 × 1600 (DPR 2).

**R2-M039 · parcours interrompu (fait, passé au run 2).** Sauvegarde de recette déclarée : rang Blooded, chasse `jungle-vey` terminée une fois, registre du quai à l'étape « assigné », chasseur placé à l'Officier des quais.

- `m039-01-officier-choix-temps-reel.png` : dialogue de l'Officier, panneau classique et bouton « Mener la remise en service · temps réel ».
- `m039-02-briefing-temps-reel.png` : briefing du parcours en temps réel.
- `m039-03-insertion-moteur-de-chasse.png` : briefing du moteur de chasse « Revenir chez les siens » (quai, atelier, relais et témoin ; mondes visités : Oseris-IV), bouton « Commencer la chasse ».
- `m039-04-quai-en-temps-reel.png` : le chasseur sur le quai après 2 s de marche, objectif « 0/3 signatures », une créature au contact, message « Impact subi : -8 intégrité ».
- `m039-05-recu-interrompu.png` : reçu « Remise en service interrompue » après « Abandonner la chasse ».
- `m039-06-retour-officier.png` : retour à l'Officier, les deux versions restent proposées ; message « Le registre du quai reste à l'étape où tu l'avais laissé ».
- Sauvegarde relue après le reçu : étape « assigné », inchangée.

**R2-M039 · parcours réussi (fait).** Commande : `YAUTJA_M039_PHASE=success node scripts/qa-bible-missions-m039-v1.mjs`. Même sauvegarde de recette, plus l'option d'accessibilité « temps des rites : illimité ». Mises en scène déclarées dans `successRun.staging` (état du moteur exposé par `window.__HUNT_QA_EXPOSE__`) :

- S1 : chasseur placé sur chacune des trois stations (quai, atelier, relais) ; chaque relevé est un vrai appui sur V.
- S2 : dos-coquille activé et mis à 1 PV, chasseur placé à côté ; mise à mort par de vrais appuis sur J, puis E.
- S3 : rite du trophée joué par de vrais appuis, lus dans la séquence affichée.
- S4 : chasseur placé sur le point d'extraction (l'Officier témoin) ; E jusqu'à la fin du parcours.

Résultat : objectifs `scan-ice-traces` et `defeat-cryostalker` validés, événement `trophy-claimed`, aucune mort ; le reçu sort « commissioned ».

- `m039-07-recu-reussi.png` : reçu « Relais remis en service » (« Pièce reçue, montée et testée sous charge devant témoin… »), bouton « Inscrire au registre du quai ».
- `m039-08-registre-remis-en-service.png` : retour à l'Officier des quais. Le bloc « Revenir chez les siens » demande « À qui transmets-tu le rapport de remise en service ? » et propose les trois liens (cohorte, famille de voie, communauté). Une notification reprend le texte du reçu.
- Sauvegarde relue : étape « assigné » avant l'inscription, « commissioned » après. L'interface affiche aussi l'étape « commissioned ».

**Outer Ops · « Mener la sortie en personne » (fait).** Partie chargée depuis la sauvegarde historique `production/crew-dialogue-20261109/qa/native/attempt-1/initial-agreement.json` (profil Blooded, vaisseau de clan à bord), sans archive de guerre V115. Parcours réel : Continuer, Conseil du vaisseau, guerre générale, Bible V6 « front », un ordre extérieur (reconnaissance, une équipe, cible W3-K02, échéance à 40 s), Transmissions, dossier, « Mener la sortie en personne ». L'horloge du navigateur (`page.clock`) est figée entre l'envoi de l'ordre et le clic, puis relancée pour la chasse. La sortie se termine par un vrai repli : Échap, puis « Abandonner la chasse » dans le menu de pause. Aucun état de chasse n'est modifié.

- `outer-01-dossier-mener-en-personne.png` : fenêtre « Transmissions des détachements », dossier W115-OPS-0001 · Reconnaissance, Escalier des Lames, bouton « Mener la sortie en personne » et délai « Rapport de mission dans 00:41 ».
- `outer-02-briefing-sortie.png` : briefing « Infiltration du relais Escalier des Lames » (mandat d'infiltration · mener soi-même), quatre objectifs.
- `outer-03-sortie-en-cours.png` : la sortie dans le moteur de chasse, chasseur au départ, objectif « Repérer les veilleurs 0/3 », chrono 00:01. Il a très peu avancé pendant la seconde d'appui sur D.
- `outer-04-debrief-repli.png` : débrief « Repli ordonné », 0 / 4 objectifs, bouton « Consigner à la table de guerre ».
- `outer-05-compte-rendu.png` : « Comptes rendus », W115-OPS-0001 · Repli, « Sortie menée en personne : repli ordonné, aucun renseignement ni gain d'XP. », source `W3-V6, V115-EXERCISE, CLAN-WAR-OUTER-REALTIME-V115`.
- Archive relue : pendant la sortie, l'ordre reste en cours et aucun compte rendu n'est écrit. Après la consignation, `outer` est vide et un seul compte rendu porte l'identifiant de l'ordre, avec la source `CLAN-WAR-OUTER-REALTIME-V115`. L'horloge est ensuite avancée au-delà de l'échéance (`fastForward`, +27,5 s) : l'archive stockée reste identique octet pour octet.

**Défaut trouvé et corrigé pendant la recette.** Au premier passage, Échap pendant la sortie déclenchait le retour de menu de `GameClient` (écouteur sur `document`) avant la pause de la chasse (écouteur sur `window`). Le joueur sortait de la guerre des clans, la sortie était perdue et l'ordre gardait son minuteur. Correction dans `app/game/GameClient.tsx` : ce retour ne réagit plus tant qu'une couche `[data-war-realtime-run]` est montée. Au passage suivant, Échap atteint la pause de la chasse et l'écran reste sur la guerre des clans (`escapeProbe` dans `outer-report.json`).

**Non fait.** Pas de sortie Outer Ops menée jusqu'à la victoire ou la défaite. Pas de reprise après rechargement pendant une sortie : la limite connue est décrite plus haut. Le choix du lien après « commissioned » n'a pas été cliqué. Aucune revue artistique n'a été faite.

### Victoires jouées jusqu'au bout

Recette du 6 décembre 2026, décision « Victoires jouées jusqu'au bout ». Serveur de développement desktop (Vite), Chromium sans interface, interactions à DPR 1, captures CDP (`Page.captureScreenshot`) en DPR 2 (2560 × 1600). Preuves : `production/qa/evidence/victoires-v1-20261206/` (un rapport JSON par cas). Scripts : `scripts/qa-victories-space-v1.mjs` (port 3322), `scripts/qa-victories-conquest-v1.mjs` (port 3323), `scripts/qa-victories-outer-v1.mjs` (port 3324) et l'aide commune `scripts/qa-victories-lib-v1.mjs`. Chaque script passe en moins de 290 s.

**Mises en scène déclarées.** Toutes les parties partent de la sauvegarde historique `production/crew-dialogue-20261109/qa/native/attempt-1/initial-agreement.json` (Blooded, six recrues, vaisseau de clan à bord), avec l'option d'accessibilité « temps des rites : illimité » (S0). Dans le moteur de chasse, l'état est exposé par `window.__HUNT_QA_EXPOSE__` :

- V1 : chasseur placé à chaque nœud de traces ; chaque relevé est un vrai appui sur V.
- V2 : cible activée, chasseur placé à côté. La cible est étudiée par de vrais appuis sur V, puis mise à 1 PV. La mise à mort se fait par de vrais appuis sur J.
- V2b (hôtes volcaniques) : chasseur placé sur chaque console de purge, neutralisée par un vrai appui sur E.
- V3 : E près de la dépouille, puis rite du trophée joué touche par touche, d'après la séquence affichée.
- V4 : chasseur placé sur la balise d'extraction. Le vaisseau embarque seul.
- D1 (défaite) : médicomps vidés et second souffle consommé, chasseur à 1 PV contre la cible activée. Ce sont les coups de la cible qui le tuent. Le joueur clique ensuite le vrai bouton « Rapport d'échec ».

Le combat spatial et la bataille commandée ne sont pas mis en scène : touches et clics réels. L'état de la simulation est seulement lu dans l'arbre React. `pilotAssist` n'a pas servi, car il n'est pas branché sur le chemin de jeu (`ClanShipOperationsPanel`).

**1 · Combat spatial → abordage → victoire (fait, chemin de jeu réel).** Le parcours : Continuer, conseil, « Opérations », contrat `space-screening` accepté, « Piloter soi-même », puis combat au clavier (R, W/A/D, F, Espace, G). Le combat se termine en abordage et passe par `ClanShipBoardingHandoffV1` puis `ShipBoardingV1` (mises en scène V1–V4), jusqu'au rapport de bord.

- Premier passage : `boarding-attack` contre une Frégate Braise (14 s), « Navire capturé ». Les captures de ce passage ont été remplacées. Il en reste le journal : 2 marques de déshonneur, dues à la cible frappée sans étude. La mise en scène V2 étudie maintenant la cible avant de frapper.
- Passage retenu : `boarding-defence` (30 s, coque 69), « Abordage repoussé ».
- Dans les deux passages, la sauvegarde relue indique : rencontre `victory` (ordres `scan, manoeuvre, manoeuvre, brace, extract`), contrat `space-screening` accompli une fois, marques de clan 912 → 957. Le conseil affiche « DERNIER RAPPORT TACTIQUE · Opération réussie ». Après rechargement, l'état sauvegardé est identique et le rapport toujours affiché.
- Captures : `space-01` (table « Piloter soi-même » / « Commander »), `space-02` (briefing « Prendre la barre »), `space-03` (combat, barre « Analyse », « Signature identifiée : Frégate Braise »), `space-04` (compte rendu du combat), `space-05` (briefing d'abordage), `space-06` et `space-07` (abordage : cible abattue, puis extraction), `space-08` (rapport de bord), `space-09` (conseil : « Objectif sécurisé. L'opération est réussie », rapport de liaison « Opération réussie »), `space-10` (après rechargement).

**2 · Campagne de bataille : missions d'action (fait).** Parcours : guerre, « Campagnes de bataille », déclaration de guerre (monde aléatoire), point de mission, « Consigner sur la table de guerre ».

| Cas | Point | Résultat | Région | Point |
|---|---|---|---|---|
| `field-victory` | Assaut de ligne V115 (`ClanWarFieldActionV1`, mises en scène V1–V4 et V2b) | victoire | 0 → 33 % | `done`, 1 tentative, 1 reçu |
| `field-retreat` | Front 2D (`ClanWarFieldActionV1`, vrai Échap puis « Abandonner la chasse ») | repli | 0 → 0 % | `open`, 1 tentative, 1 reçu |
| `command-victory` | Guerre totale · RTS (`ClanWarCommandV1`, joué en temps réel, 146 s, aucune mise en scène) | victoire, 3/3 objectifs, déshonneur 0 | 0 → 33 % | `done`, 1 tentative, 1 reçu |
| `command-retreat` | Guerre totale · RTS (« Sonner le repli général » deux fois) | repli en bon ordre | 0 → 0 % | `open`, 1 tentative, 1 reçu |

Dans chaque cas, rien n'est écrit avant « Consigner ». Après le clic, la révision avance d'exactement 1, et il ne reste aucun second bouton « Consigner ».

**Défaut trouvé et corrigé.** Échap dans une action de terrain de campagne de bataille déclenchait le retour de menu de `GameClient` (écouteur sur `document`) avant la pause de la chasse (écouteur sur `window`). Le joueur se retrouvait au conseil, et la mission en cours était perdue sans rien consigner (`conquest-field-retreat-00-bug-echap-avant-correctif.png`). Correction dans `app/game/ClanWarConquestV1.tsx` : la couche plein écran (chasse, Pit, action de terrain) porte `data-war-realtime-run="conquest"`. La garde existante de `GameClient` laisse alors Échap à la chasse. Le même marqueur fait aussi s'effacer la manette des menus (`GAMEPAD_SCENE_OWNER_SELECTOR_V1`). Test : `tests/clan-war-conquest-escape-v1.test.mjs`, vu en échec avant la correction. Le cas `field-retreat` a été rejoué ensuite et passe : `conquest-field-retreat-02-pause.png` montre la chasse en pause, scène assombrie.

**3 · Outer Ops : sortie menée jusqu'au bout (fait).** Même parcours que la recette de repli : ordre de reconnaissance sur W3-K02, mené en personne (action d'infiltration).

- Victoire (V1–V4) : débrief « Mandat accompli ». Compte rendu W115-OPS-0001 « Succès », source `CLAN-WAR-OUTER-REALTIME-V115`, renseignement W3-K02 ajouté, XP de l'équipe 0 → 4 par membre. La consignation a eu lieu après l'échéance (`pastDue: true`) : le minuteur est bien resté arrêté pendant la sortie. Ensuite `outer` est vide, un seul compte rendu existe, et l'archive reste identique octet pour octet après un nouveau passage de l'échéance.
- Défaite (D1) : débrief « defeat ». Compte rendu « rapport de piste repoussé », sans renseignement ; un membre est blessé, XP 0 → 6. Ordre clos une seule fois.
- Captures : `outer-victory-01` (cible abattue, bandeau « Alerte au relais »), `outer-victory-02` (rite), `outer-victory-03` (extraction), `outer-victory-04` (débrief « Mandat accompli », 3/4 objectifs), `outer-victory-05` (Comptes rendus, « Renseignements : 1 »). Puis `outer-defeat-01` (sortie en cours), `outer-defeat-02` (« Signal vital perdu · Le rite n'est pas terminé », intégrité 0/160), `outer-defeat-04` (débrief) et `outer-defeat-05` (compte rendu).

**Rechargement pendant une sortie (observé, ni perte ni doublon).** Rechargement 31,8 s avant l'échéance. L'ordre reste stocké une fois, aucun compte rendu n'est écrit. Après Continuer, les Transmissions montrent de nouveau le dossier avec « Mener la sortie en personne » et « Rapport de mission dans 00:21 » (`outer-reload-02`). Le temps passé dans la sortie a donc été décompté. À l'échéance, le minuteur règle l'ordre une seule fois, avec un compte rendu délégué (sources `W3-V6, V115-EXERCISE`, issue « victoire »). Ce comportement correspond à la limite connue décrite plus haut ; aucune correction n'a été faite. À noter : recharger pendant une sortie mal engagée rend l'ordre au règlement délégué.

**Observations, non corrigées.**

- La victoire d'infiltration est accordée avec 3 objectifs sur 4 : « Saboter les balises du relais » n'était pas accompli (`outer-victory-04`).
- Sur la carte de campagne, des points d'une même région peuvent se chevaucher : un clic sur l'un est intercepté par son voisin. Le script sélectionne les points au clavier.

**Non fait.** Pas de défaite jouée en commandement (seulement le repli). Pas d'abordage perdu. Le chemin de jeu ne permet pas `pilotAssist`. Aucune revue artistique.

## Tests

- `tests/temple-actors-m017.test.mjs` : perception, décision, action et déterminisme.
- `tests/homeworld-return-realtime-m039.test.mjs` et `tests/homeworld-return-realtime-m039-launch.test.mjs`.
- `tests/clan-war-outer-realtime-v115.test.mjs`.
- `tests/clan-war-conquest-escape-v1.test.mjs` (Échap dans une mission plein écran de campagne de bataille).

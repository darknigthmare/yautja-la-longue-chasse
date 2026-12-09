# V12 — Alerter **avant** une mission ou un rang qui fera partir des compagnons

**Yautja — La Longue Chasse**, PR #269 (non fusionnée, non déployée). Date : 7 décembre 2026.

## Demande et principe de gameplay

Lorsque la progression du joueur prépare un véritable **changement d'époque**, le jeu doit prévenir le joueur **avant d'engager la mission, le rite ou le voyage qui déclenche le saut**, et non au moment où il constate la perte du personnage. L'avertissement donne une liste **nominative** des personnes qui partiront, la date de départ, les conséquences pour l'équipe et les logements. Le joueur choisit **Annuler** pour poursuivre ses quêtes de loyauté ou **Confirmer** pour engager le saut.

Le jeu distingue : une mission qui augmente l'honneur ou valide un rang, mais ne touche **pas** à l'année galactique, **ne doit pas** inventer une perte de personnage ; une mission de rang qui modifierait réellement l'année dans une future version devra passer le même contrôle d'autorisation **avant sa sauvegarde**.

## Fonctionnement intégré

- `app/game/systems/temporalDepartureWarningV1.ts` : service de prévision **sans effet secondaire**, qui lit le calendrier de la ligne principale et les propriétaires existants : `spaceRoutesV159`, `companionResidence` et `expeditionRoster`. Un nom trouvé seulement dans un codex **ne compte pas** comme compagnon perdu.
- `app/game/TemporalDepartureDialogV1.tsx` : dialogue bloquant accessible au clavier, **Annuler · garder mes compagnons** / **Confirmer le départ du vaisseau**. Il affiche les héros réellement recrutés, les reconnaissances personnelles commencées mais non conclues, les alcôves concernées et les serments archivés. Il explique qu'aucune arme, masque ou véhicule historique n'est transféré au joueur.
- `GameClient.tsx` : l'action `engage` ou `w3-engage` de la route **prévoit l'année de sa prochaine arrivée**. Si un ou plusieurs personnages historiques sont menacés, le moteur présente l'avertissement **avant le départ** ; aucune route n'est écrite si l'utilisateur annule. Un chantier de quartier **déjà payé** et une personne **déjà déployée** refusent immédiatement le voyage au lieu d'effacer des ressources.
- `spaceRoutesV159.ts` : le manifeste du voyage porte un `temporalConsentV1` **optionnel**, strictement rattaché au propriétaire, au `tripId`, à l'année d'avant et d'après, ainsi qu'aux identités prévues. Les anciens voyages sans champ restent compatibles ; ce consentement n'est **ni récompense, ni permission de réécrire la mort du personnage**.
- **À l'arrivée**, si les passagers et l'année sont identiques, l'ancien accord est vérifié : pas de double alerte. Si une vieille sauvegarde était déjà en transit sans accord ou si la liste de passagers a changé, un nouvel avertissement survient avant la validation finale. La transition et la sortie de triade des chasseurs historiques se font toujours en **une seule sauvegarde durable** ; leurs dossiers de loyauté et l'identité historique restent aux archives.
- La fonction générale `persistSocialProgress` (rangs, rites et missions déjà raccordés à ce réducteur) examine aussi l'année du résultat réellement projeté. Si une évolution **de rang ou de mission** modifie cette année, un dialogue identique bloque **sa validation**. Une confirmation périmée par un changement de sauvegarde, de rang, d'honneur, de mission, de roster, d'alcôve ou de trajet est refusée. Après accord, la sortie des compagnons historiques est appliquée **dans la même transaction**.
- Les anciens rangs `Blooded`, `Elite`, `Elder` et autres rites du code **n'avancent pas automatiquement** la grande horloge aujourd'hui : leur simple validation ne déclenche donc pas de fausse alerte. Le calendrier V10 conserve ses seuils **proposés** liés aux arrivées spatiales ; une vraie future mission de saut temporel devra créer une année cible **avant son lancement**, puis y raccorder le même service de prévision.

## Exemples à présenter au joueur

| Avant | Action projetée | Perte réellement annoncée |
| --- | --- | --- |
| 1986 + Jungle Hunter recruté | Engager le 4e voyage, arrivée prévue en 1987 | **Jungle Hunter** partira pour *Predator* (1987). Retrait de la triade, cabine libérée, mémoire conservée. |
| 1996/année de la tranche précédente + City Hunter recruté | Engager la route qui franchit 1997 | **City Hunter** partira pour *Predator 2*. Son smart-disc reste à lui. |
| 2003 + Scar, Celtic et Chopper recrutés | Engager le 20e voyage, arrivée prévue en 2004 | **Scar, Celtic, Chopper** partiront pour le rite de Bouvetøya et ne seront plus équipiers. |
| Avant 2004, aucune de ces personnes recrutée | Même voyage | **Pas d'alerte de perte artificielle** ; les changements d'époque ne donnent aucun compagnon gratuit. |
| Rang Elite atteint sans avance d'année | Valider le rite Elite | **Aucune perte temporelle** ; aucune confirmation factice. |
| Vieille sauvegarde déjà en voyage à la date du film | Achever le dernier tronçon | **Alerte au plus tard avant l'arrivée**, si le manifeste ne contient pas la confirmation originale. |
| Travaux de cabine financés / chasseur en chasse | Départ qui provoquerait son absence | **Refus du saut** jusqu'à résolution des obligations, sans confiscation des marques. |

Le panneau ne donne pas la possibilité de « sauver » un personnage canon mort en mettant simplement sa mission en pause. On peut seulement **retarder le déclencheur**, finir une quête personnelle qui reste disponible, choisir de partir avec l'accord, puis suivre l'histoire mémorielle d'un personnage original.

## Tests ajoutés

`tests/temporal-departure-warning-v1.test.mjs` : sept tests couvrant les seuils 1987/1997/2004, le fait que seules les recrues réelles soient perdues, les contacts inachevés, le consentement lié au voyage/propriétaire, le manifest du journal spatial, l'indépendance du chronomètre de session, les rangs sans saut, les travaux prépayés, les chasseurs déployés et les boutons de confirmation.

**Recette supplémentaire obligatoire avant fusion :** jeu web avec souris, clavier, manette et lecteur d'écran ; vrai voyage du 3e au 4e, du 7e au 8e, et du 19e au 20e ; refus d'une route sans consentement ; double clic ; reprise après import ; attente du joueur devant l'alerte ; sauvegarde inaccessible au moment de la confirmation ; changement de profil pendant l'attente ; quarantaine/soins ; nombre de quartiers libérés.

**État honnête :** le code, l'UI et les tests sont commités dans la PR. Le contrôle statique des raccordements est effectué ; la **réussite des tests Node et du typecheck** n'est pas encore prouvée, tout comme la QA navigateur et une fusion. La PR présente actuellement des conflits avec la branche `main` évolutive, à résoudre avant toute fusion.

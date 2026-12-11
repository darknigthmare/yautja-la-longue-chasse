# Parcours de vie V9 — première piste du prototype et décès historiques

## Résultat

Cette continuation reprend la [V8](life-paths-v8-20261210.md) de la PR #315. Elle rend jouable le premier relevé du prototype Warp, corrige le passage du calendrier après le décès réel d'un compagnon historique et réunit la branche avec les changements de `main` examinés au commit `47e43fe35612d761af98f25980b3b424db43290c`.

Le premier relevé ouvre un dossier d'enquête. La fin Bad Blood **BB-E2, « La dernière traque »**, demeure non jouable : cette tranche ne fournit pas encore le duel terminal ni sa disposition d'héritage. Le [périmètre BB-E2 conservé depuis V8](../qa/life-paths-v8-20261210/bad-blood-e2-scope.md) explique les contrats encore nécessaires.

## Jouer le relevé du prototype

Depuis la **Chronique de campagne**, fermer au besoin le dossier de parcours de vie pour retrouver le bouton **Warp · expéditions temporelles**, puis ouvrir **Le relevé du prototype**. L'accès exige le rite Blooded, la nomination Adjutant et la coque personnelle effectivement remise. Le module Warp n'est pas exigé pour commencer cette recherche.

Le joueur entre dans l'Observatoire et rejoint successivement la console du signal, le registre du prototype et le relais de départ. Le personnage modulaire se déplace sur la passerelle ; les flèches du clavier et les boutons tactiles commandent les mêmes gestes. La touche E relève le poste indiqué lorsque le personnage se trouve à portée. Le retour à la table d'entrée permet de confronter les observations avant d'enregistrer une conclusion.

| Observation | Ce qu'elle permet d'établir | Ce qui reste inconnu |
| --- | --- | --- |
| Console du signal | Un passage porte la signature d'essai OR-7. | La position actuelle du vaisseau. |
| Registre du prototype | OR-7 est associé au prototype ; le feuillet mentionne son départ. | La suite de son parcours. |
| Relais de départ | La même signature apparaît sur une ligne sans autorisation renseignée. | L'identité du pilote et la raison de cette absence. |

Le rapport accepté relie ces traces et demande de vérifier l'autorisation de sortie. Accuser Spiked Tail ou annoncer un module récupéré ne clôt pas l'enquête : le jeu explique quelle preuve manque et conserve les observations acquises. La conclusion ne remet aucune pièce, ne change pas l'honneur, ne choisit pas une faction et ne débloque pas de fin de voie.

OR-7, les trois postes et leurs observations sont des créations pour la campagne. Les biographies NECA nourrissent le contexte du prototype volé et les personnages envisagés pour la suite ; elles ne décrivent pas cette investigation. Le décor et le marcheur utilisent les ressources déjà intégrées, sans nouvelle texture ni certification artistique 1:1.

## Interrompre, reprendre et conserver la campagne

Chaque déplacement accepté et chaque relevé appartiennent à la sauvegarde de la campagne. Mettre la scène en pause, revenir au dossier ou recharger conserve la dernière position enregistrée, le sens de marche et les observations. Un refus d'écriture affiche une reprise du même geste ; il n'annonce pas un mouvement ni une conclusion durable avant confirmation.

Si une autre session ou une restauration volontaire a changé le relevé, l'ancien ordre local est abandonné par **Reprendre le relevé confirmé**. Le nouveau dossier reste la référence. Un simple clic périmé ne peut pas effacer l'enquête, sauter plusieurs révisions ou écrire une récompense en même temps. Les réglages et le temps de jeu peuvent continuer à évoluer. L'import explicite d'une archive valide reste une opération distincte, protégée par le service d'import existant.

Une chasse Amengi, une chasse Réserve, une expédition de capture non terminée, un déplacement spatial, un débarquement, un abordage à reprendre ou un voyage Warp en cours suspendent les nouvelles actions du relevé. Les activités de vie actives et les chroniques déjà closes sont aussi prises en compte. Le dossier acquis demeure lisible. Les versions futures, archives incompatibles, propriétaires étrangers et identités de coque incohérentes ne sont pas remplacés par un journal neuf.

L'ancien dossier Tantalus conserve sa migration V167. Une migration vide compatible peut accompagner la première écriture du relevé ; une ancienne expédition avec retour encore attendu bloque l'entrée et garde ses preuves. Le module commun R2, les contrats Warp et les voyages déjà engagés ne sont ni fabriqués ni consommés par l'enquête.

## Le calendrier après un décès réel

Un compagnon historique pouvait mourir pendant une chasse puis empêcher une arrivée interstellaire lorsque sa date de départ historique approchait. Le calendrier tentait encore d'organiser son départ alors que son reçu de décès le rendait indisponible. Supprimer ce reçu aurait contredit la permanence de sa mort.

La V9 reconnaît séparément le décès réellement enregistré et le départ lié à l'époque. Le calendrier poursuit les arrivées confirmées sans demander un second départ ou une cérémonie d'adieu à un compagnon déjà mort. Le reçu de décès demeure dans la campagne après voyage, rechargement et export/import. Il ne rend pas le compagnon disponible et ne permet aucune résurrection.

| Situation | Comportement V9 |
| --- | --- |
| Compagnon historique vivant, encore présent | L'avertissement de départ, le consentement et l'arrivée continuent de suivre les règles existantes. |
| Compagnon historique réellement mort | Pas de nouvelle perte annoncée, de départ artificiel ou d'adieu proposé ; le décès reste visible. |
| Compagnon disparu ou en soins | Les protections et conditions de disponibilité existantes sont conservées. |
| Registre de compagnie illisible, étranger ou futur | La lecture reste protégée ; aucune disponibilité ni mort n'est inventée. |

La chronologie distingue les compagnons décédés des personnes encore rencontrables et des départs historiques. La résidence présente le décès, conserve les cérémonies antérieures et retire les nouvelles propositions devenues impossibles. Les recettes emploient de vrais résultats du runtime pour Jungle Hunter, City Hunter et Scar ; leurs admissions initiales et la limite du raccord après chasse figurent dans le [rapport dédié](../qa/life-paths-v9-20261210/historical-casualties-review.md).

## Intégration et qualification

La branche reprend le commit V8 publié `f24ccb7398c66593f54a0d544f36fe1d0ad04fee`. Les changements de `main` examinés sont intégrés dans le commit à deux parents `6b7c9e086bc4a9c1dd83f3aea992f59bb3eddf63`. Le seul chevauchement entre ces deux arbres concernait l'inventaire généré. La [note d'intégration](../qa/life-paths-v9-20261210/integration-merge.md) distingue sa composition initiale de la régénération officielle effectuée après les modifications V9.

Les suites de domaine, d'intégration Warp, de stockage réel de campagne et de présentation navigateur vérifient des couches différentes. Les recettes de campagne admettent un chasseur et des preuves d'accès déjà acquis ; elles n'affirment pas avoir rejoué une vie entière depuis la naissance. Les scénarios de navigateur exercent la vraie scène V9 avec son marcheur et son décor, dans une fixture de présentation. Le [rapport de qualification V9](../qa/life-paths-v9-20261210/qualification.md) donne les résultats exécutés, les empreintes et les limites exactes.

Le workflow de la PR conserve le contrôle TypeScript complet et les qualifications précédentes ; il ajoute les nouvelles suites et la recette clavier/tactile. Une qualification locale ne vaut ni fusion sur `main` ni déploiement public. Le statut distant est vérifié sur la tête publiée.

## Suite encore nécessaire

Le prototype doit encore être retrouvé par un parcours de campagne, avec les rencontres, alliances, choix de récupération et conséquences prévus par la bible. Les trois finales Bad Blood demandent leurs propres actes et résultats. Pour BB-E2, la mort normale ou Hardcore, la clôture du personnage, l'absence de mausolée et l'interdiction de transmettre masque et arme doivent être coordonnées sans réécrire un testament historique.

La V9 n'ajoute pas de vieillissement biologique continu, de généalogie étendue ou de nouvelles cinématiques funéraires. Les vingt profils d'apprentis, les parcours d'origine, leurs rites, la mémoire partagée V8 et la succession V6 restent les fondations existantes de cette continuation.

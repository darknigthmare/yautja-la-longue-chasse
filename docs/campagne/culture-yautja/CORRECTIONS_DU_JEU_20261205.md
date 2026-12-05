# Culture yautja : corrections du jeu du 5 décembre 2026

## Résultat et portée

Cette passe applique la bible culturelle aux comportements effectivement exécutés, aux réactions du clan et aux textes affichés. Elle part de la révision `46c95ce0b454e98ca93ae2ff728ac3a46a0980d3` de `claude/bible-manquants-v204`. Elle corrige 24 fichiers de production et huit fichiers de tests, dont deux nouveaux. Les identifiants des personnages, contrats, trophées et sauvegardes sont conservés ; aucune dépendance n'est modifiée.

Le travail conserve les approches, les combats, les choix et les suites des quêtes. Un chasseur peut vouloir survivre, recevoir un soin, reconnaître un partenaire ou contester une prise. La fidélité culturelle vient de ses perceptions, de ses motifs et des usages de son groupe. L'agressivité permanente, le mutisme et l'absence d'affection ne constituent pas une règle d'espèce.

Il s'agit d'un audit ciblé des chemins décrits ci-dessous. Le dossier ne certifie pas la conformité de toutes les quêtes, de tous les classeurs, de chaque boss ou de toutes les animations. Il ne prétend pas avoir relu intégralement les films, romans et comics pendant cette correction.

## 1. Percevoir, chercher, s'approcher et combattre

**Références :** [Perception et fausses pistes](PERCEPTION_ET_FAUSSES_PISTES.md), [groupe et rivalités](GROUPE_ET_RIVALITES.md), [relecture des créations](RELECTURE_DES_CREATIONS.md).

Le cerveau mémorisait une position, mais plusieurs décisions continuaient à consulter les coordonnées réelles de la cible devenue invisible. La visée, la distance d'approche, la couverture, la coordination et le retrait utilisent désormais la dernière position effectivement observée. Sans indice, le personnage garde sa direction de recherche ; un déplacement caché de la cible ne met pas sa mémoire à jour.

La chasse solo désactivait aussi une partie du contrôle de visibilité. Une attaque annoncée est maintenant interrompue lorsque le contact est perdu, en solo comme avec des compagnons. Le délai de récupération reste actif. Une nouvelle perception permet de reprendre le combat. Les murs et les couvertures opaques bloquent les canaux concernés ; les particularités du feuillage, du vide d'Acheron et des capteurs restent traitées par leurs systèmes.

Un bruit est localisé à son point d'émission. Son occlusion ne dépend plus de la position ultérieure de l'auteur. Les factions déjà équipées de radio transmettent la dernière observation connue. Un appel local doit être entendu et localise l'appelant ; il ne donne pas les coordonnées d'une proie cachée. Un personnage sans information ne crée pas de rapport, et un message reçu n'écrase pas une observation personnelle fraîche.

Trois défauts empêchaient ensuite ces décisions de produire une chasse crédible :

- Le poids visuel des bêtes les empêchait mathématiquement de franchir le seuil d'engagement. Le contact disponible est maintenant distingué de l'accumulation de suspicion.
- Certains chasseurs de mêlée s'arrêtaient au-delà de la portée de leur propre attaque. Leur distance d'approche est bornée par cette portée réelle, avec les mêmes dégâts et cadences.
- Le déplacement au sol pouvait traverser la structure qui cachait le joueur. La poursuite utilise maintenant la résolution de collision existante. Les mobilités aériennes et fouisseuses restent distinctes.

L'exclusion qui empêchait un Yautja d'utiliser son seuil de survie configuré est levée. Un chasseur gravement blessé peut interrompre son attaque et se retirer. Une configuration à seuil nul reste disponible pour un affrontement qui l'exige ; aucune pénalité d'honneur générique n'est ajoutée au retrait.

**Code :** [cerveau et perception](../../../app/game/systems/huntSystems.ts), [moteur de chasse](../../../app/game/HuntCanvas.tsx). Les boucles particulières des boss restent distinctes. Les tests de simulation ne remplacent pas une séance de réglage de la difficulté ni une validation artistique de leurs animations.

## 2. Victoire, duel et mise à mort

Une victoire de boss en mêlée portait automatiquement la catégorie `duel`. Elle reçoit maintenant la catégorie générique de victoire prévue par le jeu, dans le Canvas comme dans l'attribution des prises des chiens. Les valeurs de 18 points en mêlée et 10 à distance/par le chien restent inchangées. Le véritable duel du Paria demeure évalué par sa règle dédiée `accept-final-duel` / `duel-kept`.

L'annonce d'exécution constate désormais l'adversaire abattu. La technique employée ne certifie plus à elle seule une « prise honorable ».

**Code :** [attribution des prises des chiens](../../../app/game/systems/huntingHoundsV147.ts), [règles d'honneur des missions](../../../app/game/honorRules.ts).

## 3. Mira, Strand et les autres issues terrestres

Mira abandonnait son couteau et Strand posait son fusil ; le jeu permettait ensuite de les tuer en décrivant un combat loyal. Le champ de définition `defenselessAtDecision` distingue maintenant ces deux situations. Il ne crée aucun champ obligatoire dans les sauvegardes.

| Situation jouée | Réaction et présentation corrigées |
| --- | --- |
| Mira désarmée dans les tunnels | Silhouette à genoux, couteau au sol, épargne ou action explicitement nommée « Tuer après désarmement ». |
| Strand désarmé | Mains ouvertes, fusil au sol, mêmes issues distinguées. Son départ ne prédit plus automatiquement l'arrivée de son élève. |
| Élève de Strand à la dernière passe | Fusil encore en garde ; la posture seule ne suffit pas à en faire une reddition. L'épargne montre le retrait, puis l'abaissement de son arme. |
| Carver en reddition | La règle existante interdit toujours de le tuer, y compris au clavier. |
| Tigresse qui peut regagner les racines | Libellé adapté à l'animal, sans « cheffe » ni gage humain. |

Les prises de Mira et Strand gardent leur identité. Leur rapport et leur collection portent l'annotation factuelle **« Mise à mort après désarmement »**. Cette annotation n'accorde aucun nouveau mérite et ne promet aucune fonction de confiscation ou de présentation absente des anciennes archives.

La scène annonce un relevé de combat uniquement lorsque le chasseur porte réellement un biomasque. Sans masque, l'absence d'enregistrement est explicitée et la silhouette ne dessine pas cet équipement. Les récits rejoués ne supposent pas après coup qu'un masque était porté. L'identification de la prise compare les repères du combat au lieu de promettre une authentification automatique par un appareil absent.

**Code :** [chasses terrestres](../../../app/game/systems/earthFieldHunts.ts), [fiches jouées](../../../app/game/systems/earthFieldHuntsFichesV208.ts), [panneau de chasse](../../../app/game/EarthFieldHuntPanel.tsx), [scène et entrées](../../../app/game/EarthDuelSceneV208.tsx), [rapports](../../../app/game/EarthFieldPanel.tsx).

Les deux postures de désarmement utilisent la silhouette schématique native. Ce correctif ne fournit pas de nouveaux sprites cinématographiques et ne vaut pas validation artistique générale.

## 4. Le fait enregistré précède le jugement du clan

**Références :** [code et sanctions de la campagne](../BIBLE_DE_CAMPAGNE.md#honneur-bad-blood-et-enforcer), [tribunal](../BIBLE_DE_CAMPAGNE.md#tribunal-et-sanctions).

Le code reprend les interdits et le barème du clan jouable. Ses descriptions identifient les précédents et les décisions de campagne ; elles ne présentent plus ces sanctions comme une loi universelle de tous les Yautja. La référence à *Prey* précise le roman de 1994, et la perte de technologie de Scarface est distinguée de l'interdit local d'autodestruction dans une zone habitée.

Le nouveau [raccord au tribunal](../../../app/game/systems/earthHuntInfractionV171.ts) ne s'exécute qu'à la frontière d'une **nouvelle transaction de jeu validée**. Il vérifie le propriétaire de la campagne, le journal précédent, l'ordre ajouté, le désarmement effectivement atteint et le biomasque porté avant l'acte. Pour Mira ou Strand, un coup mortel consigné crée un dossier `kill-defenseless-or-unworthy` avec le relevé du masque, sans témoin inventé.

L'acte et le dossier sont sauvegardés ensemble. Un refus d'écriture ne confirme ni l'un ni l'autre ; une reprise n'ajoute pas deux dossiers. Une seconde écriture de la demande initiale ne peut pas effacer le dossier ajouté lors du premier succès. La conservation des actes, de leurs traces et des verdicts est contrôlée pour les écritures ordinaires.

Le relevé ne prononce aucun verdict et ne retire aucun point immédiatement. Le procès demeure joué : accusation, preuves, témoins éventuels, puis jugement. Dans le cas testé avec le seul relevé à charge, le barème local conduit à 500 points perdus et au gel des épreuves de rang, en conservant le rang acquis. Sans masque, aucun enregistrement ni témoin distant n'est inventé. L'épargne ne produit pas ce dossier.

Les lecteurs, replays et imports d'anciennes parties ne créent **aucune sanction rétroactive**. L'annotation d'une prise historique reste une information. Le tribunal affiche aussi un état distinct lorsque toutes les affaires sont déjà jugées.

**Code :** [transaction de sauvegarde](../../../app/game/save.ts), [dossier et sanctions](../../../app/game/systems/honorTribunalV147.ts), [écran du tribunal](../../../app/game/HonorTribunalPanelV147.tsx).

**Limite conservée :** cette intégration concerne ces deux actes identifiables, avec leur source réelle. Elle n'ajoute pas un enregistrement automatique de toute infraction de toutes les chasses. Les traques dynamiques d'Enforcers, le ralliement complet à la Rogue Space Tribe et le rôle de juge du joueur ne sont pas déclarés livrés ici. La réparation du tribunal reste l'implémentation provisoire existante ; une véritable mission de réparation dédiée n'a pas été créée par cette passe.

## 5. Retours, blessés et mémoire des interlocuteurs

[Suture Noire](../../../app/game/systems/clanShipDialogue.ts) considère tous les membres de terrain enregistrés, et plus seulement les deux membres du trio. Elle peut donc réagir à la convalescence de Trace Froide, Balafre de Cendre ou Lance-Fendue. La réaction dépend du registre réel ; parler ne guérit pas, ne téléporte personne et ne transforme pas une disparition en présence au poste de soins.

Le sujet de conversation sur le retour distingue un affrontement rapporté d'une opération toujours active. Un ancien succès reste racontable, avec son contexte d'archive. L'issue de l'engagement en cours reste inconnue jusqu'à son résultat.

Les invitations aux compagnons et la provenance des détails de Veille Partagée ont également été suivies jusqu'à leurs validateurs. Elles étaient déjà protégées : aucune restriction redondante ni nouvelle obligation de collecte de preuves n'est ajoutée.

## 6. Paroles, croyances et codex

Dans les 14 quartiers, **28 variantes de travail et dix réponses sur les usages** remplaçaient parfois la voix des habitants par des commentaires sur les récompenses ou les limites du système. Ces 38 répliques parlent maintenant d'objets, de personnes et d'actions de ce clan : une attache éprouvée avant un bond, une lame revenue fendue, le passage gardé pour les blessés, le récit d'une prise, la responsabilité d'un capitaine ou les limites d'un mandat. Les 98 résidents, leurs routes et leur horloge restent identiques.

Les quatre souvenirs C'ntlip sont des récits attribués à leurs hôtes, effectivement affichés après le partage. Les notes documentaires restent dans les détails du panneau. L'histoire d'une soigneuse peut contenir un secours et une reprise de la piste ; celle d'une artisane peut préserver une relation de formation sans lui attribuer les exploits de sa formatrice.

Le panneau Black God, les notifications de mort/sacrifice et les trois fins attribuent leur interprétation à la tradition ou au récit du clan. Les conséquences de la mort, du sacrifice, du refus et du legs restent celles de la campagne. Le glossaire distingue les notes historiques du registre V147 du degré de vérification courant, notamment pour Cetanu.

Trois entrées du codex précisent le jugement local de la valeur d'une proie, les limites des mesures du biomask et les actes du Paria de Cinder-12. Les portraits Shaman et Witch distinguent aussi leurs sources : le rôle spirituel développé par NECA appartient à cet individu ; le nom de Witch et son équipement osseux ne suffisent pas à lui inventer une fonction religieuse.

**Sources revérifiées :** [notice officielle IllFonic du 24 avril 2025, premier message](https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352), [biographie NECA de Shaman reproduite par OAFE](https://www.oafe.net/yo/necapred2ltu07sha.php). La seconde consultation est une reproduction identifiée de la biographie, pas une nouvelle lecture directe d'une page NECA. Les commentaires des lecteurs ne sont pas utilisés comme récit officiel.

**Code :** [conversations de quartier](../../../app/game/systems/homeworldResidentConversationsV75.ts), [souvenirs C'ntlip](../../../app/game/systems/cntlipV77.ts), [croyance et sacrifice](../../../app/game/systems/blackGodV162.ts), [portraits](../../../app/game/hunterLore.ts).

## 7. Vérification du correctif

Les groupes suivants totalisent **292 exécutions de tests réussies**, sans compter les reprises du même test comme de nouveaux cas. Le groupe texte a d'abord rencontré deux PNG absents du snapshot ; leur acquisition au commit exact, vérifiée par SHA Git et SHA256 du manifeste, a permis de repasser le seul fichier concerné. Aucun test ni asset substitut n'a été utilisé pour masquer cet échec de préparation.

| Groupe | Résultat | Ce qui est exercé |
| --- | --- | --- |
| Chasse, contact, insertion, corps, chiens et règles d'honneur | 175 réussis | Vraies fonctions de production du Canvas, murs, sons, radio, retrait, portée de mêlée, archives courantes et anciennes. |
| Dialogues du navire et scènes Terre | 35 réussis | Retours, blessures, épargne, mise à mort, capture, repli, anciens journaux, matériel réellement porté et rapports. |
| Sauvegarde Terre, tribunal et sources d'honneur | 28 réussis | Transaction, refus d'écriture, reprise, demande périmée, absence de masque, import, procès et conservation du rang. |
| Langue, résidents, C'ntlip, Black God et portraits | 54 réussis | Textes branchés, conditions, stocks, sauvegardes, épilogues, 98 résidents et 53 presets. |

Commandes de reproduction, depuis la racine du dépôt :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/hunt-systems.test.mjs tests/hunt-melee-combat.test.mjs tests/hunt-contact-runtime.test.mjs tests/hunt-insertion.test.mjs tests/corpse-discovery-v112.test.mjs tests/hunting-hounds-v147.test.mjs tests/mission-honor-rules.test.mjs tests/hunt-structural-gates-v94.test.mjs tests/hunt-pod-recovery.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/clan-ship-dialogue.test.mjs tests/earth-argos-duel.test.mjs tests/earth-fiche-hunts-v208.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/earth-hunt-tribunal.test.mjs tests/honor-tribunal-v147.test.mjs tests/honor-sources-v169.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/yautja-language-v147.test.mjs tests/yautja-translation-v67.test.mjs tests/homeworld-resident-conversations-v75.test.mjs tests/black-god-v162.test.mjs tests/black-god-epilogue-v222.test.mjs tests/cntlip-v77.test.mjs tests/hunter-lore.test.mjs
node --max-old-space-size=6144 node_modules/typescript/bin/tsc --noEmit --incremental false
```

Le contrôle TypeScript global passe sans diagnostic, y compris après stabilisation des derniers fichiers. ESLint passe sur les 31 fichiers JS/TS/TSX modifiés. La recette Chromium monte les vrais composants React hydratés avec les réducteurs de production : combat de Mira par clic/clavier, issue létale avec identification et prélèvement, autre parcours avec épargne, quatre échanges contre Strand puis épargne, impossibilité de tuer Carver avec E. Aucun débordement à 390 px, aucune erreur JavaScript. Les captures de la posture ont été examinées à 1100 et 390 px. Les dernières branches conditionnelles de texte et de dessin du masque ont ensuite été couvertes par les tests de rendu.

Cette recette navigateur concerne les composants de ces scènes. La transaction de sauvegarde/tribunal est vérifiée séparément avec les fonctions de production et des écritures réellement refusées/reprises. Aucun parcours complet de la campagne ni validation artistique humaine générale n'est revendiqué.

## 8. Garde de relecture pour les prochaines créations

Pour chaque nouvelle scène, relier **information accessible → décision → geste → état du partenaire ou de la proie → conséquence → souvenir du témoin**. Une correction doit atteindre le consommateur réel : cerveau, rendu, commande clavier, transaction et réplique de retour selon le cas.

Tester notamment la perte de vue, le changement de cible, l'absence d'appareil, le désarmement, la blessure, le retour d'une ancienne archive et la reprise d'une écriture refusée. Une note exacte dans la bible ne suffit pas si le code, l'image ou le dialogue affirme le contraire.

# Parcours de vie — audit du code et entrée dans l’enfance

**9 décembre 2026.** Inspection de la branche `feature/life-paths-20261209`, construite sur `290284a2580baf1058cb027208977b5da9cd9639` (consolidation de la PR #291). La référence de `main` comparée est `cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c`. Une présence dans cette consolidation ne constitue pas une fusion dans `main`.

Cet audit couvre l’origine, l’enfance, la formation, le guidage du pack et les fins de parcours. Les règles sociales et les nouvelles carrières développées dans le même chantier sont décrites séparément dans [le dossier de lore](life-paths-lore-v1.md) et leurs modules. Le constat ci-dessous distingue le code de départ des ajouts de cette livraison.

## 1. Ce qui était déjà raccordé au jeu

| Sujet | Dans `main` de référence | Dans la consolidation #291 | Portée réelle observée |
| --- | --- | --- | --- |
| Création et origines O1–O6 | Oui : `CampaignMainMenu`, `campaignSlots`, `originsV151`. | Contrat de création conservé. | L’origine choisie est attachée à la nouvelle chronique ; les maisons, souvenirs et scènes utilisent cette identité. Cela ne simulait pas la naissance elle-même. |
| Apparence de départ | Les morphotypes et gabarits existent. | Les variantes d’entraînement V214 accompagnent la présentation de l’enfance. | `trainingArchetypeV214` dérive une clé depuis l’apparence. Une présélection « Elder » ne donne pas naissance à un adulte ni un rang. Les six morphotypes ne constituent pas six espèces biologiques établies par cet audit. |
| Nurserie | Oui : `nurseryPrologue`, `nurseryOpening`, `nurseryContinuityV72`, `NurseryPrologueScreen`. | Socle conservé et autres contenus de cohorte. | Déplacement, gestes, incident avec la bête d’exercice, duel non létal, reprise et réception par le clan sont des systèmes jouables. Le combat ne se résume pas à un texte de quête. |
| Prologues personnels O1–O5 | `originProloguesV219` absent. | Ajout des cinq parcours, six missions chacun, avec `OriginProloguePanelV219`, dispositions V219 et callbacks de `GameClient`. | Les trente entrées appartiennent à cette branche de consolidation. O6 conserve son parcours natif ; l’ajout ne remplace pas toute sa formation. |
| Jeune pack | `homeworldPackTrialM029` présent. | Contrat de base conservé. | Douze jeunes, départ, déplacement, regroupement, abri et comptage du retour : une épreuve physique avec journal, pas seulement une promotion nominale. |
| Adjutant | `homeworldAdjutantM029` présent. | Module modifié dans la consolidation. | Chasses accomplies sur deux planètes différentes, retour du pack, coordination et parcours du dossier jusqu’à l’audience. La reconnaissance possède un ajournement et des preuves ; le rang ne vient pas d’un bouton de choix de carrière. |
| Mentorat Elder | `elderMentoringV168` présent. | Module modifié dans la consolidation. | L’exercice de mentorat a une scène, des positions, observations et commandes validées, via `commitElderMentoring` et `GameClient`. Il ne couvre pas à lui seul une carrière complète d’apprenti jusqu’au Blooded. |
| Cadets et mentors du clan | La résidence de compagnons existe. Les modules V23–V25 ne sont pas dans ce `main`. | `companionTrainingV23`, `cadetSparringV24` et `cadetMentorsV25` ajoutés, résidence étendue. | Recrutement des cadets originaux Saar-Kesh et Vrakh-Sen, sorties réellement accomplies en équipe, fatigue, exercices tactiques et joutes mobiles avec les mentors prévus. La disponibilité des participants reste vérifiée. |
| Black God | `blackGodV162`, `BlackGodPanelV162`, `BlackGodActionHandoffV1` et `BlackGodActionV1` sont déjà présents. | Ajout notamment de `BlackGodSceneV207` et `BlackGodEpilogueV222`, modifications des règles V162. | Il existe une épreuve textuelle **et une variante en temps réel sur le moteur de chasse**. Les commentaires historiques indiquant l’absence de combat ne suffisent pas à décrire le runtime actuel. Le système est annoncé hors canon. Les capacités générales de figure légendaire restent signalées non implémentées dans le panneau. |
| Legs et fin de partie | `heritageV152`, `campaignSlots` et leurs panneaux sont présents. | Contrat conservé et raccords de fin étendus. | Masque, arme et légende sont transmis à une nouvelle chronique ; les protections d’identité et d’unicité existent. Le sacrifice Black God et la mort Hardcore peuvent fermer le parcours. La retraite Elder scelle un legs mais ne constitue pas une simulation complète du vieillissement et de la fin de vie. |
| Chronologie | `galacticChronologyV1` absent. | Module et panneau ajoutés. | La chronologie du voyage et des arrivées n’est pas un âge biologique du personnage. Aucun âge maximal ne doit être inventé à partir de ces compteurs. |

Les propriétaires importants restent `GameClient.tsx` pour les callbacks, `save.ts` et `campaignSlots.ts` pour la sauvegarde, puis les systèmes concernés pour l’admissibilité. L’existence d’un catalogue ou d’une interface TypeScript a été distinguée de leurs appels effectifs.

### Documents de la PR #288

Le [lot R4 consacré aux carrières, aux responsabilités et aux époques](../campagne/approfondissement-systemique-20261207/LOT-PARALLELE-SYS14-SYS15-SYS16-R4-20261208.md), présent dans l’arbre inspecté, se déclare **« CONÇU, non implémenté par cette passe »**. Ses catalogues JSON ne sont pas importés par le runtime. Les 36 travaux de cette passe et les recettes associées décrivent du travail de production ; ils ne sont pas des missions jouables supplémentaires.

Ce dossier fournit des contrats utiles : séparer résultat de combat, preuve, reconnaissance et mandat ; préserver les indisponibilités et les consentements ; ne pas créer rétroactivement des morts, départs ou liens familiaux pour remplir une ancienne sauvegarde. Ces principes sont conservés sans reprendre les tests d’une branche voisine comme preuves de cette livraison.

## 2. Ajout de cette livraison : mémoire de naissance et premiers gestes

Le nouveau [système d’origines de naissance](../../app/game/systems/birthOriginsV1.ts) ajoute une entrée originale à une **nouvelle** partie possédant une origine de création. Elle apparaît avant le contexte déjà existant de la nurserie.

La naissance est racontée comme une mémoire du foyer. Une ellipse conduit ensuite à un enfant jouable dans la cour. L’acteur est le Youngling du manifeste natif ; aucun sprite de nouveau-né, accouchement animé ou détail de biologie canonique n’est revendiqué. La provenance du profil est `original-game-childhood`.

| Origine | Mémoire et interlocuteur du jeu | Deux approches proposées |
| --- | --- | --- |
| O1 | Maison de Varek, Dhera et attentes familiales | Examiner l’appui bas ; demander un relais adapté. |
| O2 | Masque de l’ancêtre, marques examinées avec Sael | Suivre la succession ; rapprocher les empreintes. |
| O3 | Communauté avant la catastrophe, exercice de Tava et Orem | Préparer la halte ; vérifier la corde. |
| O4 | Faute de l’ancêtre distincte des actes de l’enfant, Evar | Annoncer son nom ; employer son signe personnel. |
| O5 | Enfance yautja, échange surveillé par Saar | Essayer un appel ; montrer un geste et attendre la réponse. Mara reste une rencontre ultérieure, après le vaisseau et le voyage. |
| O6 | Cohorte de Saar avec Yena et Tov | Lire les appuis de tête ; préparer le retour. Aucune catastrophe ni disgrâce familiale forcée. |

Chaque approche comporte trois repères spatiaux, un geste validé sur place à chaque repère, puis une réponse à recevoir avant de rejoindre la nurserie. Les six morphotypes déjà disponibles modifient le point de départ ou l’agencement des premiers appuis et leur explication. Ils ne donnent ni faute, ni innocence acquise, ni alignement, ni autorité. Les tests parcourent six origines × six morphotypes × deux approches, soit **72 combinaisons** ; cela ne désigne pas 72 missions indépendantes ni 72 scènes artistiques distinctes.

Les différences sont visibles dans le menu de création et dans la scène. Les boutons, le clavier et la manette utilisent les entrées de la nurserie. Une flèche de déplacement ne confirme pas automatiquement un choix ou un geste. Les commandes de la scène restent bloquées pendant une pause.

Le chantier ajoute également une retraite explicite dans `lifePathsV1`, distincte du simple scellement d’un legs existant. Le menu dérive `lifePathRetiredV1` depuis le journal validé de la dernière campagne lisible du slot, affiche « Retraite · chronique close » et propose « Consulter la chronique ». La projection tolère les slots vides. Les offres d’héritage gardent leur propre contrat : la retraite ne désactive pas la sélection d’un legs disponible pour une nouvelle lignée. Les conditions et verrous de cette retraite sont vérifiés par le chantier des parcours de vie, séparément des tests de naissance ci-dessous.

### Contrat de sauvegarde et raccordement

- `birthOriginProfileV1(originId, trainingKey)` dérive le contexte depuis l’origine et l’apparence déjà possédées par la campagne.
- `opening.birthPreludeV1` contient seulement une version et le journal des commandes de l’exercice. L’origine, le morphotype, le rang et une valeur morale ne sont pas copiés dans un état parallèle.
- `replayBirthPreludeV1` reconstruit la position et les trois gestes. Un drapeau de réussite ou une interaction à distance ne suffit pas à valider le parcours.
- Les déplacements opposés encore non validés se compensent dans le journal. Le joueur peut explorer sans remplir la sauvegarde ; le choix et les gestes déjà accomplis restent immuables.
- `withNurseryCheckpoint` et `withNurseryCompletion`, dans [nurseryCampaign](../../app/game/systems/nurseryCampaign.ts), vérifient la cohérence du parcours avec l’origine et le morphotype de la vraie sauvegarde. Un passage au-delà de l’ouverture exige l’acquittement final.
- [NurseryPrologueScreen](../../app/game/NurseryPrologueScreen.tsx) transmet chaque action au propriétaire de la sauvegarde avant de déplacer le personnage. Si l’écriture échoue, l’appui précédent reste en place et le joueur peut réessayer.
- Le raccord d’entrée utilise la propriété optionnelle `originId`, reçue de `save.originV151` uniquement pour une origine de création. L’activation exige encore un checkpoint `loading`, tick 0, première tentative. Une ancienne partie déjà au prompt, au duel ou plus loin n’est pas renvoyée dans l’enfance.

## 3. Vérification du changement

Commande comportementale exécutée sur le worktree de cette livraison :

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/birth-origins-v1.test.mjs \
  tests/nursery-opening.test.mjs \
  tests/origins-creation-v151.test.mjs
```

**13 tests passent** : six nouveaux tests couvrent les 72 combinaisons, les gestes hors de portée, les journaux invalides ou futurs, la conservation de la progression, les allers-retours répétés, la sérialisation par `normalizeSave` et les anciennes parties. Sept tests existants couvrent l’ouverture M001, la reprise après intervention de Saar et le contrat de création des origines.

Les deux composants `NurseryPrologueScreen` et `CampaignMainMenu` et leurs imports ont été compilés avec esbuild en mémoire. Le `tsc --noEmit --incremental false` global a été interrompu avec le code 137 sans diagnostic ; ce contrôle n’est donc pas déclaré réussi ici. Les tests et la compilation ne prouvent pas la fidélité artistique 1:1.

ESLint ciblé a terminé avec zéro erreur et un avertissement existant sur le portrait `<img>` de la cohorte.

Le contrôle navigateur ciblé a réussi avec Chromium : vrai `NurseryPrologueScreen`, dix-neuf véritables ressources du dépôt et stockage de checkpoint dans la page de test. Il couvre O1/classique avec le premier choix au clavier et aux boutons, déplacement sans validation automatique d’un geste, échec d’écriture sans déplacement, reprise après rechargement, trois gestes puis accès au contexte de la nurserie existante. Sur écran mobile de 390 pixels, le second choix et le déplacement tactile fonctionnent ; les cibles mesurées font au moins 44 pixels, sans erreur JavaScript. Le propriétaire de sauvegarde de campagne est couvert par les tests comportementaux ci-dessus ; cette page de test ne constitue pas un parcours de création complet dans `GameClient`.

La revue des captures a ensuite motivé une correction locale de la largeur du récit mobile (`box-sizing`) et de son annonce au lecteur d’écran. Le contrôle navigateur n’a pas été prolongé au menu de retraite : une tentative de regroupement dans le même bundle a fait tomber la page Chromium sous la pression mémoire ; aucun succès de menu ou d’héritage au navigateur n’est revendiqué. La page et le serveur de test ont été fermés.

Le [script ciblé reproductible](../../scripts/qa-birth-origins-v1.mjs) conserve seulement le parcours de naissance. Commande : `BIRTH_QA_BROWSER=/chemin/vers/chromium node scripts/qa-birth-origins-v1.mjs`. Ses fichiers de travail vont dans `work/life-paths-v1/birth` (ou `BIRTH_QA_OUTPUT`). Les captures sont des preuves de la composition observée, sans statut de validation artistique humaine.

## 4. Lacunes à conserver visibles

1. **Cycle biologique complet.** Le code combine des ellipses, des rangs et des fins de campagne. Il ne simule pas encore de façon générale grossesse, naissance animée, vieillissement, longévité ou mort naturelle. Une future extension exige une politique narrative et des ressources documentées ; les compteurs d’année ne constituent pas une source de biologie.
2. **Apprentissage dans la durée.** Les exercices Elder, les cadets et les joutes apportent de vraies activités. Ils ne constituent pas encore, à eux seuls, une chaîne individuelle complète avec admission, objectifs propres, rupture du mentorat, épreuve finale et reconnaissance Blooded de chaque apprenti.
3. **Fin O5.** `originEndingsV170.ts` indique explicitement que la condition d’EXP10 réussie et de départ confirmé de Mara n’est pas produite. La mémoire d’enfance O5 et les prologues ne doivent pas être annoncés comme une résolution de cette fin.
4. **Après Black God.** Le panneau V162 indique encore des capacités légendaires non implémentées. La nouvelle retraite explicite ferme la chronique, mais ni ce statut ni un legs ne prouvent l’existence de pouvoirs ou d’une simulation complète de la vieillesse.
5. **Fidélité des créations nouvelles.** Les exercices ajoutés sont des créations du jeu raccordées à ses personnages. La ressemblance d’un morphotype et la réutilisation d’un sprite natif ne prouvent ni une naissance canonique reproduite à l’identique, ni une carrière officielle associée à ce morphotype.

L’objectif du raccord est de rendre l’entrée jouable et différenciée tout en conservant ces limites vérifiables. Les travaux encore décrits uniquement dans les documents de conception gardent ce statut.

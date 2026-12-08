# Abordage spatial V15 — clôture complète de la campagne

## État et portée

Branche : `feature/ship-boarding-sabotage-escape-v2-20261207`. PR : [#270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270), conservée en brouillon. Base du lot : `1b3e33bdbf5eb41005ea03489dae8cef4325253b`.

La V14 conservait le combat initial et la continuité native jusqu’au retour. Son parcours navigateur vérifiait la route, les marques et l’effacement du checkpoint, mais ne passait pas par tout le règlement de journal et d’équipage de GameClient. La V15 extrait cette préparation dans une fonction de production commune et qualifie son raccord au propriétaire de sauvegarde.

Le numéro de ce lot ne remplace pas les objectifs de cinématique, de prise et d’épave encore ouverts dans la feuille de route. Il ne crée pas de nouveau format de sauvegarde : les enveloppes d’abordage 1, 2 et 3 conservent leurs lecteurs.

## Une seule préparation pour le résultat de campagne

`prepareSpaceTravelContactSettlementV15(current, resolution, expectedContact)` reçoit le contact capturé par le host. Elle le compare au véritable contact encore présent sur la route : voyage, contact, route, étape, classe, graine, direction et attitude doivent correspondre. Recalculer simplement un contact actuel côté appelant ne suffirait pas à prouver qu’il s’agit de celui qui a été joué.

La fonction réunit dans un patch les champs qui doivent évoluer ensemble :

| Champ | Effet de la clôture |
| --- | --- |
| `spaceRoutesV159` | Règlement de la rencontre et progression de la route. |
| `profile.clanMarks` | Récompense ou pénalité calculée par le reducer existant. |
| `spaceBoardingJournalV2` | Identité du voyage, sort de la coque et décompte attesté des acolytes et captifs. |
| `expeditionRoster` | Retour, convalescence ou disparition des membres effectivement engagés. |
| `spaceBoardingResumeV4` | Retrait de l’archive vivante après clôture confirmée. |

La préparation ne touche ni le stockage ni l’état React. GameClient conserve ses gardes de session, d’import, de campagne et d’opération en cours. Il transmet ensuite ce patch à `persistSocialProgress` et annonce le résultat seulement lorsque l’écriture complète a été confirmée ou réconciliée.

Un journal étranger, illisible ou contenant déjà ce contact refuse la clôture. Les acolytes doivent encore disposer de leur recrutement, de leur affectation et de leur installation effective à bord. Le résultat ne peut pas attribuer une récompense tout en ignorant un roster devenu incompatible. Le sauvetage d’un captif est une inscription au journal ; il ne crée pas un membre d’équipage recruté.

## Raccord à l’engagement natif enregistré

Pour une archive version 3, le résultat final est aussi confronté au dernier checkpoint confirmé. L’approche, les personnes engagées, les alertes et les événements de déshonneur déjà enregistrés restent liés à cette rencontre. Omettre les témoins d’une triade ne permet plus de la régler comme un départ en solo ; une archive étrangère ne peut pas être effacée par la clôture d’un autre combat.

Une perte définitive peut suivre directement un checkpoint de combat encore vivant : le moteur applique le coup fatal après ce point. En revanche, un résultat de retour réussi doit suivre la décision, la phase de retour et la fermeture du sas déjà confirmée. Le moteur sauvegarde cette fermeture alors que la séparation reste en cours ; la transaction ne réclame donc pas un checkpoint terminal inexistant.

Les passagers déjà embarqués, abandonnés ou morts gardent leur sort irréversible. Les nouvelles blessures, les soins réellement joués et les poses finales ne sont pas figés aux valeurs du checkpoint précédent. Le transport d’un captif suit les bornes du chasseur, y compris sa vitesse d’esquive ; la borne de marche autonome du captif ne doit pas refuser un rapport natif légitime.

## Écriture refusée ou confirmation perdue

Un échec de `setItem` conserve tous les anciens champs et le même résultat en mémoire. Un nouvel essai peut reprendre la transaction sans crédit partiel.

Le cas d’une écriture réussie suivie d’une erreur de lecture est différent : les nouveaux octets existent déjà, mais le jeu n’a pas encore reçu leur confirmation. `reconcileSaveWrite` compare le reçu exact de cette tentative aux octets présents. Si ce sont les mêmes, le propriétaire les adopte sans réécrire ni payer une seconde fois. S’il récupère une tentative précédente alors que le joueur demande autre chose, il actualise la campagne et refuse cette demande devenue périmée.

La fermeture d’un rapport natif déjà réglé conserve son garde `resultRecordedV13`. Elle ferme l’interface sans exécuter une nouvelle transaction.

## Correctifs de qualification continue

Le workflow d’abordage V14 [48067709999](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48067709999) avait réussi 254 tests d’abordage et six tests de repli planétaire sous Node 22.23.5. Son échec TypeScript provenait de `scripts/native-asset-origin-v1.mjs`, omis du checkout réduit alors que `next.config.ts` l’importait déjà. Le chemin est maintenant inclus ; le contrôle TypeScript complet reste obligatoire.

Le workflow V94 [48067709208](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48067709208) révélait un autre décalage dans deux fixtures : le callback `completeMission` extrait depuis GameClient utilisait `huntCargoWasExtractedV1`, sans liaison correspondante dans leur module de test. Les fixtures importent désormais la vraie fonction. Aucun comportement de production n’est remplacé par un substitut.

## Vérification locale

**294/294 tests passent dans 22 fichiers**, sans échec, test ignoré ou annulé, en **35,26 secondes**. Ce total comprend les 260 régressions d’abordage et de repli, les 15 nouveaux tests de règlement, les sept nouveaux tests des callbacks de campagne et les 12 tests existants de conservation dont les liaisons de fixture ont été réparées. La matrice historique de 300 parcours demeure un test de la suite ; elle ne s’ajoute pas au total.

Les tests de propriétaire exécutent les expressions exactes de GameClient extraites par l’AST TypeScript avec les vraies dépendances de préparation, d’écriture et de réconciliation, dans le même environnement JavaScript. Ils isolent uniquement les notifications React et les écrans sans rapport avec cet abordage. Les essais contrôlent le snapshot sur disque, la référence de campagne en mémoire, les reçus en attente et le nombre réel d’écritures.

La fixture transactionnelle construit des témoins contrôlés : elle permet notamment de vérifier un règlement sans déshonneur à 60 → 120 marques. Le parcours navigateur ci-dessous obtient un véritable rapport du moteur, dont la pénalité produit un autre montant. Ces deux preuves ne doivent pas être confondues.

Le contrôle TypeScript complet local a été interrompu avec des plafonds de heap de 3 072, 2 048 et 1 536 Mio. Le relevé du troisième essai enregistre un arrêt par signal 9, après dix secondes, à environ 1,54 Gio de mémoire résidente. À 1 024 Mio, V8 signale explicitement que le heap est épuisé. Aucun de ces essais ne vaut un contrôle de typage réussi. Le workflow conserve son contrôle TypeScript complet dans son runner isolé ; son résultat distant doit être lu sur le commit publié.

**ESLint local réussit sur les huit fichiers de modules, fixtures et tests modifiés**, code 0 et journal vide. La passe incluant le grand GameClient a épuisé le heap à 1 024 Mio puis a été interrompue par signal 9 à 2 048 Mio ; elle n’est pas déclarée réussie. Le workflow exécute donc explicitement les neuf fichiers avec la configuration ESLint normale, avant son contrôle TypeScript. Aucun contrôle ni règle n’est retiré pour contourner ces limites locales.

Les commandes, les journaux et les empreintes sont conservés dans [le dossier de preuves V15](../production/ship-boarding-v2-20261207/qa-v15/). Les contrôles lourds et le navigateur ont été exécutés séparément. Node local : `24.22.3` ; le workflow utilise Node 22. Les anciennes preuves V12, V13 et V14 restent conservées sans réécriture.

## Parcours navigateur exécuté

**4/4 groupes de vérification dans trois scénarios, dix captures, Chromium `158.0.8127.0`, viewport `1440 × 1100`.** La passe complète dure **3 min 02 s**, du 8 décembre à 17 h 35 min 39 s au 8 décembre à 17 h 38 min 41 s, heure de Paris. Les horodatages UTC exacts figurent dans le rapport brut. Aucune erreur JavaScript ou console, aucune requête échouée et aucune ressource manquante n’ont été relevées. Les 156 ressources absentes du checkout ont été servies depuis leurs blobs Git exacts. Les 28 empreintes de sources correspondent aux fichiers livrés.

Cette passe utilise explicitement **le rendu logiciel** (`--disable-gpu`) et le partage mémoire normal de Chromium ; les arguments complets sont enregistrés dans le rapport. Quatre essais antérieurs avec le rendu normal ont subi un arrêt du renderer. Leurs diagnostics ne suffisent pas à attribuer ces arrêts à une cause mémoire ou GPU. La passe réussie qualifie donc les interactions et la persistance dans cette configuration logicielle, sans établir la stabilité du rendu accéléré ni une mesure de performance.

1. **Retour complet avec passagers réels.** Les deux acolytes sont recrutés, affectés au navire et disposent de couchettes financées puis installées par les reducers. Les 40 marques de refit sont déjà déduites : la campagne entre dans la rencontre avec 60 marques. Le captif est libéré puis embarqué avec Ka’rhek à 77/100 et Sa’keth à 120/120. Le maintien de fermeture du sas et la poussée produisent le véritable résultat de retour. Le rapport porte deux marques de déshonneur ; le règlement net est de +20, soit **80 marques** après sauvegarde. Ka’rhek devient convalescent, Sa’keth reste disponible et le journal compte un captif sauvé.
2. **Refus puis récupération exacte.** Deux écritures refusées laissent tous les anciens octets intacts. La tentative suivante écrit réellement le nouveau snapshot, puis sa lecture de confirmation échoue. Le réessai confirme ce reçu précis **sans nouvelle écriture primaire**. Le rapport se ferme une seule fois ; un doublon est refusé et le rechargement retrouve le journal, le roster, le montant et l’absence de checkpoint.
3. **Deux propriétaires et poursuite de route.** Le second onglet charge indépendamment la même campagne, enregistre le véritable résultat natif du premier, puis choisit l’option 0 de l’incident `SPACE-E24`, « détour de ressource ». Ce second geste ajoute une étape à la route et est écrit par le vrai writer. Le premier onglet reçoit les événements `storage` ; deux réessais y renvoient `save-conflict`. Les octets de cette progression ultérieure restent strictement identiques, y compris après rechargement, avec une seule rencontre au journal.
4. **Perte définitive.** Un projectile hostile produit une santé terminale de zéro dans un état où Second Wind a déjà été consommé. Après un premier refus, le règlement accepté enregistre **deux acolytes disparus et un captif manquant**, une variation de −40 marques (**60 → 20**) et le retrait du contact et de son checkpoint. Le rechargement ne recrée pas l’engagement. L’activation réelle de Second Wind reste vérifiée séparément dans les tests du moteur.

Les captures du sas avec les trois passagers, du refus de résultat, de la campagne rechargée et de l’onglet périmé ont été inspectées visuellement. La mise au point de la fixture a aussi retiré un champ `climbing` ajouté à tort au captif par une préparation générique de pose ; ce champ n’appartient pas à son schéma. La validation de production a été conservée.

## Portée du parcours navigateur et limites

Le parcours utilise la vraie Handoff, le host, le Canvas, les contrôles d’éligibilité, la préparation de règlement et le writer/loader. La campagne de départ emploie les reducers de réception du navire, de recrutement, d’installation payée des couchettes et de navigation. Elle utilise l’accès adulte historique du `defaultSave` ; cela ne constitue pas un parcours complet de la narration et des écrans de recrutement.

Les poses d’objectif et de corps sont contrôlées pour isoler les mécanismes de retour, dans les limites du temps réellement écoulé. La libération, l’embarquement, le sas, la poussée et les impacts terminaux utilisent le moteur. Le propriétaire léger de la fixture reprend l’ordre de réconciliation de GameClient ; les callbacks exacts de GameClient sont exercés séparément par les tests Node, et l’ensemble de son écran n’est pas monté ici.

La concurrence est vérifiée avec deux pages du même contexte navigateur et deux propriétaires indépendants, partageant le même `localStorage`. Un seul Canvas est joué ; l’autre propriétaire reçoit son véritable résultat. L’ordre des écritures est délibérément contrôlé pour vérifier le refus de l’onglet devenu périmé. Le writer synchrone ne fournit pas un verrou entre renderers couvrant toutes les écritures strictement simultanées : ce parcours ne prouve pas une sérialisation universelle.

La navigation globale multi-ponts, les ascenseurs dynamiques, les prises effectives, les épaves, les variantes de navires, la manette, le tactile, les petits écrans et la revue artistique restent ouverts. Aucun résultat de performance, build de production, déploiement Vercel ou fusion sur `main` n’est déduit de ces contrôles.

# PR #269 — Tranche verticale V7 : recrues rares, 42 contrats de loyauté, moto unique

**Version :** 7 décembre 2026. **Statut :** code de gameplay proposé sur la branche `docs/ownership-customization-alignment-20261207`, non fusionné sur `main`, non déployé. Les tests ajoutés attendent un résultat CI concluant. **Ne pas déclarer de sprites 1:1, de nouveaux mondes ou de loyauté complète Mass Effect livrés.**

## 1. Ce qui change réellement dans la mécanique de campagne

| Fonctionnalité | Autorité existante / fichiers | Situation du code V7 | Limites encore ouvertes |
| --- | --- | --- | --- |
| Deux Acolytes originaux | `companionResidence.ts`, `planetInsertion.ts`, `acolyteProfilesV1.ts` | Saar-Kesh et Vrakh-Sen recrutés après chasse liée et trois préparations, réserve, alcôve achetée puis expédition en triade | Equipement éditable par exemplaire, rites supplémentaires, nouveaux sprites certifiés et IA signature |
| Deux champions rares originaux | `rareHuntCompanionsV1.ts`, `companionResidence.ts`, `planetInsertion.ts` | Sevrak et Cendre-de-Fer avec rang Elite, honneur ≥ 5 000, missions préalables, nouvelle chasse avec seuils de score/scans, serment et quartier. Stats et rig standard d'identité propre | Missions de loyauté sur cartes inédites, skins 1:1 de la famille Serpent et du rite de confinement |
| Personnel de clan combattant | `clanShipOperations.ts`, `companionResidence.ts`, `planetInsertion.ts` | Ash-Scar et Cold-Trace conservent leurs **vrais contrats**, ne sont jamais créés une deuxième fois | PNJ de bord non combattants : suites de missions professionnelles, non insérés dans une triade |
| Contrats de loyauté de terrain | `companionLoyaltyContractsV1.ts`, `companionResidence.ts` | **7 arcs × 6 résultats de chasse = 42 étapes**. Recevables seulement après recrutement réel, présence dans l'équipe et extraction vivante, score/scans, debrief au poste des archives. `loyalty` optionnel et sauvegardé | Les 120 chapitres narratifs V2 attendent leurs cartes, dialogues, cinématiques, boss, VFX et SFX propres |
| Confiance et conséquences | `companionResidence.ts`, `HuntCanvas.tsx`, `huntInsertion.ts` | Deux conclusions après six étapes : `pledged` ou `independent`. Un indépendant ne prête plus automatiquement son service. Un compagnon assermenté **effectivement présent** reçoit +2 dégâts aux frappes défensives, au départ d'une vraie chasse | Conflits inter-compagnons, refus spécifiques d'ordres, missions de réconciliation et spécialités d'armes uniques |
| Coopération et XP | `companionLoyaltyContractsV1.ts` | XP de coopération calculée à partir des **reçus distincts** (pas un compteur mutable). Niveau calculé dans une courbe cible 1–50, sans rang Yautja gratuit | Arbres de talents, seuils et équilibrage réel, intégration complète aux métiers/RTS |
| Récompense liée à Sevrak | `mobility/ledger.ts`, `MobilityGarage.tsx` | Une **moto de clan ordinaire** au garage, une seule fois après le serment `pledged` et permis/rang. Si même moto déjà achetée : reçu d'hommage sans doublon ni réparations gratuites | Un authentique Blade Fighter NECA nécessiterait un autre chantier/source/animations et droit propre |
| Alignement et droit d'emploi | `rareHuntCompanionsV1.ts`, `companionResidence.ts` | Une recrue rare encore au quartier peut refuser un prochain embarquement si honneur, rang, statut judiciaire ou mission préalable incompatibles. **Exilé ≠ Bad Blood.** | Réhabilitations, mandats Enforcer nominativement émis et voies renégates spécifiques encore à produire |

## 2. Conditions cumulatives pour une sortie personnelle

1. **Avoir vraiment rencontré** le candidat (pas un simple catalogue), accepté son appel et effectué la *nouvelle* chasse liée à la prise de contact ;
2. Avoir validé les étapes qui sont propres à sa situation (rang/honneur/mission précédente, puis épreuves et accord) ;
3. Avoir choisi un lieu réel, payé les fournitures et confirmé une **alcôve compatible** sur la coque du joueur ;
4. Avoir la personne enregistrée **une seule fois** dans `expeditionRoster` avec une affectation correspondant à cette même coque ;
5. Ne pas être mort, blessé en récupération, absent, engagé ailleurs, suspendu ou devenu allié indépendant qui refuse la subordination ;
6. Choisir la triade d'insertion avec au maximum deux partenaires ; le combat continue à utiliser les animations, VFX et points de pivot actuellement disponibles, sans trompeuse promesse de sprite 1:1 nouveau.

Les compagnons ordinaires ou rares ne sont ni des marchandises ni des clones de personnages du cinéma. Sevrak est un champion **original** influencé par la culture du clan Serpent ; **Viper reste une autre personne**. Cendre-de-Fer porte un serment mémoriel **original** autour du confinement ; **Wolf reste mort** dans sa continuité.

## 3. Mission de loyauté de terrain : protocole vérifié avant commit

L'arc est une suite de six **reprises à objectifs renforcés sur les missions existantes**, pas six cartes entièrement nouvelles : chaque chapitre fixe une mission, un score minimal et un nombre de scans, demande une équipe sélectionnée avec le vrai personnage puis un retour aux archives pour accepter une décision.

La preuve de terrain nécessite :
- une tentative `missionProgress` avant/après réellement avancée, avec `outcome=success` ;
- un `runId` identique à la session du jeu, un `encounterRun` lié au déploiement et une `insertionOutcome` de la triade vérifiée par le moteur de campagne ;
- un état `extracted` et une vie positive de **cet** individu précis, et non seulement du joueur ;
- score et scans requis et un reçu unique `LOYPLAY-<ALLY>-<CHAPTER>` ;
- dialogue de retour sur le vrai poste `clan-archives` ou `archives`, avec validation `expectedRevision`.

Un mauvais choix qui contredit directement le code ou la conviction du compagnon est refusé avec explication, sans faux bonus. La fin `pledged` crée un petit effet de soutien uniquement au compagnon présent (+2 points sur une attaque défensive). L'issue `independent` respecte son autonomie et bloque l'embarquement automatique ultérieur, tout en préservant son dossier et son quartier.

## 4. Récompense de mobilité du Serpent : preuve et non-duplication

Un serment de Sevrak `pledged`, les six reçus de terrain, un permis de circulation valide, le rang Elite et l'absence de dette de remorquage donnent droit à une **seule remise** au vrai garage des Forges.

- Si `clan_hoverbike` n'existe pas dans le registre, le garage inscrit **un seul** véhicule d'origine `quest`, avec état initial et modules de base.
- Si une moto identique a déjà été achetée, la gratification est consignée comme reconnaissance de serment **sans deuxième véhicule**, sans remise en état ni recharge.
- Le reçu `serpentHuntRewardV1` est optionnel pour sauvegardes anciennes, versionné par identité de mission, date de fin de la vraie chasse et type de remise. Les duplications, révisions dépassées, anciennes sauvegardes et changements de propriétaire sont refusés.
- Ce n'est **pas** le Blade Fighter de Viper, qui reste un modèle de catalogue à rendre pilotable, animer et attribuer via son propre dossier de clan.

## 5. Tests créés et encore à valider en CI

- `tests/companion-residence.test.mjs` : rang/honneur/justice/contrats des champions, alcôves, retour de terrain, six étapes, états de serment, Ash-Scar et sa source clanique, extraction vivante, sauvegarde import/export, refus de duplication ou de départ Bad Blood ;
- `tests/hunt-insertion.test.mjs` : dommage d'escorte normal vs compagnon assermenté vs autre membre absent ; pas de frappe infinie ;
- `tests/companion-residence.test.mjs` vérifie également le reçu de véhicule offert, le claim rejoué, la conservation de la moto déjà possédée et de ses dégâts.

Tests CI attendus : `npm run typecheck`, `node --test tests/companion-residence.test.mjs tests/hunt-insertion.test.mjs tests/mobility-core.test.mjs tests/acquisition-progression-v1.test.mjs`. **Ne pas déclarer les tests passés** tant qu'ils sont encore en file d'attente ou annulés.

## 5.1. Progression professionnelle réelle du personnel du Clan Ship

**Ajout V7 complémentaire :** `app/game/systems/clanCrewMasteryV1.ts` produit une vue **en lecture seule** des six spécialistes nommés déjà présents dans `clanShipOperations.ts`. Cette progression de métier (0 à 4) provient exclusivement des faits enregistrés : contrat achevé, recrutement individuel, présence reconnue au poste et validation du cercle par le conseil. Elle ne modifie **ni le rang Yautja, ni l'XP de chasse, ni les bonus de poste en dehors de leur autorité**.

`ClanHullProjectPanel.tsx` affiche maintenant l'étape et la prochaine condition de chaque membre. Ash-Scar et Cold-Trace peuvent également montrer leur **niveau de coopération de chasse réellement gagné**, sans remplacer les compétences professionnelles de leurs collègues. Un vétéran ayant choisi l'indépendance n'apporte plus de service de bord automatique, même avec un ancien poste historique reconnu.

`tests/clan-ship-operations.test.mjs` ajoute une vérification d'un armurier : état neuf, contrat réel, recrutement confirmé en réserve et **absence de bonus de poste avant affectation physique**. Les arcs professionnels originaux de Star-Watch, Iron-Claw, Black-Suture et Threshold-Guard restent à produire : missions de navigation, forge, soin ou confinement, et non simple réutilisation d'arènes de combat.

## 6. Manquants explicites à reprendre

Le contenu V7 n'est pas une livraison de tous les éléments de lore. Restent :
- 120 vrais scénarios de loyauté V2 sur leurs cartes et boss originaux (les 42 contrats V7 ne remplacent pas ces niveaux), dialogues/voix/expression et animations des mandibules/yeux ;
- missions de loyauté de bord pour les pilotes, armuriers, ingénieurs, navigateurs, médecins, techniciens ou hounds avec actes de service authentiques (pas de combat forcé) ;
- 48 dossiers lore V5, 22 archétypes, races/morphs à réconcilier, rigs corporels et armes individuelles PHG/NECA, 1:1 à certifier ;
- acquisition multi-voies dans les autres catégories (événements, exploration, captures sauvages, épaves, vente de Clan Ships sous mandat, boutiques pour la maison) ;
- XP individuelle complète et statistiques par instance, personnalisation ADN, nouveaux mouvements et animation d'équipage ;
- conformité des Excel et bibles par feuille/cellule, sauvegardes importées anciennes/futures, performance mobile, collision et tests visuels 1:1.

**Résumé de preuve :** fichiers TypeScript/TSX et tests enregistrés dans la branche PR, pas nécessairement exécutés ; pas de fusion, pas de déploiement Vercel, pas de validation artistique implicite.

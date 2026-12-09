# V26 — Réconciliation réelle : loyauté, maîtrise de terrain et serment Yautja

**Projet :** Yautja — La Longue Chasse. **Date :** 8 décembre 2026.  
**Portée du code :** base de la PR #283 (V25.1 tactique + plafond de dégâts) issue de la PR #269 (V22 progression de terrain). L'ancienne PR #281 (V23 maîtrise de loyauté) est une **source de conception et de tests**, pas une branche à fusionner brute avec le moteur V22.

**Statut :** code du pont V26, HUD, quartiers, contrat de campagne et tests déposés sur une PR de travail non fusionnée. L'exécution GitHub Actions, la recette navigateur et la compilation du SHA définitif sont à confirmer. Ce document ne certifie pas les assets 1:1, dialogues ou cinématiques.

## 1. Pourquoi V26 est nécessaire

Le dépôt contenait trois mécanismes distincts :

1. **Maîtrise de terrain V22** : réussites et extractions de chasse réellement enregistrées, niveaux 1–50, bonus de dégâts 0–4 et cadence jusqu'à ×0,94. Cette piste appartient au registre compagnon existant ; elle est réservée aux personnages originaux éligibles, pas aux héros morts.
2. **Loyauté personnelle V1/V23** : chaque allié dispose de six épisodes de terrain, un vrai membre de la triade, un résultat/scans/extraction et un **débrief au quartier**. Les XP de coopération sont déjà calculés à partir des reçus, indépendamment du rang Yautja. La PR #281 proposait +1/+2/+3 dégâts après des étapes prouvées.
3. **Serment de loyauté V1** : conclusion personnelle pledged ou independent, avec +2 dégâts de soutien déjà existants pour un partenaire sworn effectivement déployé. Ce serment ne donne ni masque, ni navette, ni arme de film.

**Problème évité :** additionner V22 (+4) + ancien V23 (+3) + serment (+2) aurait produit +9 sur une frappe et encouragé le cumul de deux XP représentant une même maîtrise technique. La V25.1 a préparé un moteur plafonné ; **la V26 branche effectivement le producteur de bonus de loyauté sur ce moteur**.

## 2. Barème de loyauté et règle finale de dégâts

| Chapitres terminés **avec débrief** | XP minimum de coopération | Candidat de maîtrise personnelle |
| ---: | ---: | ---: |
| 0–1 | — | +0 |
| ≥2 | 375 | +1 |
| ≥4 | 900 | +2 |
| 6, six débriefs et décision | 1 500 | +3 |

Une chasse déjà réussie, mais dont le débrief est **en attente**, n'augmente PAS le candidat de dégâts. Le score de terrain reste enregistré et consultable. L'individu qui choisit **independent** conserve ses six chapitres, ses XP, son nom et son histoire, mais n'obtient aucun bonus de combat au sein de la triade du joueur.

**Combat final :**
- Bonus de technique gagnée = max(V22 terrains valides (0..4), V26 loyauté confirmée (0..3)), plafond **+4**.
- Bonus de serment pledged confirmé = **+2**, toujours distinct.
- **Maximum possible : +6 dégâts sur une frappe réellement autorisée**, et **aucune** multiplication cachée de cadence par la loyauté ; la réduction de cooldown V22 demeure inchangée.
- Ni un nouveau rang, ni un corps plus grand, ni une teinte de masque, ni un équipement non obtenu ne sont créés par ces deux nombres.

Ces valeurs sont un **équilibrage original du jeu**, non des statistiques établies par la franchise.

## 3. Autorité et anti-fraude avant toute mission

**Source unique :** le SaveGame actuel, ses reçus de mission et la même instance de compagnon dans companionResidence / expeditionRoster. La V26 ne sauvegarde aucun champ :

- Le plan d'insertion doit être **une triade valide**, avec les deux participants effectivement prêts et affectés à **la coque choisie**.
- La résidence et son historique doivent être **lisibles et appartenir au même créateur de campagne** ; le validateur existant exige les vraies missions, le nombre de tentatives et les reçus de score/scans.
- Un membre reçoit un profil de loyauté uniquement s'il **a été recruté**, dispose d'un quartier installé et affecté au bon vaisseau, a un accord actif et n'est pas en refit incompatible.
- Si une chasse est déjà commencée, son lease de déploiement doit correspondre à la **même mission, au même nombre de tentatives et au même vaisseau**. Une location historique ancienne ne prête pas de pouvoir à la nouvelle mission.
- Les héros historiques de films sont bloqués après leur **départ prévu** dans la chronologie principale ; les héritiers originaux continuent leur propre histoire sans hériter des biens ou XP du mort.
- Un allié missing, recovering, suspended, independent ou d'un autre vaisseau n'a pas de prime simplement parce qu'il apparaît dans un codex.
- Les checkpoints antérieurs restent compatibles : le bonus est calculé dans le contexte de mission, et non ajouté aux PV, armes, scores, loot, contrats ou dans un objet de sauvegarde opaque.

**Règle de lecture importante :** un membre peut être prêt avant la mission ou avoir déjà un lease sur cette **même sortie** lors d'une reprise. Le preflight refuse seulement un lease *étranger ou périmé* ; il ne rend pas silencieusement les compagnons moins puissants à la reprise de leur propre chasse.

## 4. Fichiers réellement modifiés et responsabilité

- app/game/systems/companionLoyaltyMasteryBridgeV26.ts : valide la progression réelle et construit **une seule** projection (membres éligibles, niveau/XP confirmés, candidat 0–3, liste des serments). Aucun nouveau registre de propriété, de personnage ou d'XP.
- app/game/GameClient.tsx : remplace le filtrage brut de statuts pledged par le **préflight vérifié** avec mission, nombre de tentatives, plan et vaisseau réellement engagés.
- app/game/HuntCanvas.tsx : fige à l'ouverture de la chasse la liste de participants, leur maîtrise et leur serment ; transmet le candidat de loyauté au moteur et affiche le bonus **réellement plafonné** au HUD.
- app/game/systems/huntInsertion.ts : seul point de calcul par frappe ; la V25.1 y choisit la meilleure des deux maîtrises, puis le serment, sans ajouter deux fois +1/+2/+3.
- app/game/CompanionResidencePanel.tsx : montre les six débriefs confirmés, les XP persistants, la progression de loyauté et le fait que sa maîtrise est **alternative** à celle du terrain ; les archives de héros disparus restent lisibles sans les rendre jouables.
- tests/companion-loyalty-mastery-bridge-v26.test.mjs : scénario de campagne complet, test de combat réel, archivage, ancienne sauvegarde, frais/soins, fraude et absence de mutation.
- .github/workflows/yautja-companion-loyalty-v26.yml : tests ciblés + régressions + typecheck/lint ; code et dossiers de preuve en checkout sparse pour éviter les gigaoctets d'art.

## 5. Parcours de recette dans le jeu

**Recruter Saar-Kesh :** voyager/rentrer dans les bons quartiers, accomplir sa preuve de terrain et ses trois décisions de consentement, installer et payer son alcôve, recruter la triade. Sans recrutement, aucune maîtrise V26 ne s'active.

**Terminer les chasses :** faire six sorties avec Saar-Kesh *physiquement présent* ; ramener le compagnon et les scans, valider la mission puis décider aux archives. Après deux débriefs : candidat +1. Après quatre : +2. Après six : +3. Au retour de terrain mais avant les archives, le HUD ne peut pas afficher le palier suivant.

**Équiper la maîtrise de terrain :** faire monter sa piste V22 par d'autres réussites de chasse. Par exemple, V22 +4, V26 +3, serment +2 donnent **+6**, pas +9. Les stats sont constantes pendant une sortie déjà commencée.

**Tester l'autonomie :** laisser un allié historique choisir independent à son épisode final. Son journal garde ses six actes et son XP, mais il n'entre plus dans les deux slots du joueur par une validation de menu. Aucune arme, masque, métier ou grade officiel n'est dérobé.

**Vérifier la chronologie :** les personnages authentiques avant film peuvent participer pendant leur fenêtre, mais leur départ filmique retire leurs droits de triade à la date du jeu. V26 ne modifie ni les dates de source ni les décisions d'héritier.

## 6. Limites et chantiers suivants

- La nouvelle maîtrise V26 **ne fournit aucune mission narrative/cinématique 1:1** ; elle se base sur les six contrats de campagne déjà présents. Les cartes uniques, voix, dialogues, poses, SFX/VFX de chaque compagnon sont des travaux d'art et de gameplay séparés.
- Les armes signatures, gabarits exacts, prothèses, véhicules, maisons, vaisseaux et Clan Ship conservent leurs registres ; pas de déblocage depuis un XP de compagnon.
- **PR #281** : sa fonctionnalité de loyauté est maintenant représentée par le pont V26. Ne pas la fusionner directement : elle utilise une base ancienne et peut ajouter le même bonus une seconde fois. Ses dépendances (#280 puis #282 pour les biomasks) demandent une réconciliation branch-by-branch, sans jeter les contenus de V22/V24.
- **PR #279** : pigments et pièces personnelles V21/V23 restent un développement séparé ; sa validation/merge doit respecter la résidence et ne pas écraser le preflight V26.
- **PR #283** : V25 ordres physiques (Couvrir/Regrouper/Extraction) est le parent du pont. Les gestes individuels et leurs animations restent à générer selon les sources.
- **QA obligatoire avant fusion :** typecheck, lint, test des six contrats, combat, anciennes sauvegardes, extraction, tests de départ historique, recette visuelle en navigateur, statut GitHub Actions sur le SHA définitif. Un workflow queued/pending/cancelled ne vaut pas une validation.

**Livré dans cette tranche :** une réconciliation de gameplay **raccordée dans le code** et vérifiable par des tests. **Non livré :** fusion dans main, Vercel, voix, cinématiques, sprites modulaires UHD 1:1 ou certifications artistiques.


## V26.1 — Validation unique de la maîtrise de terrain V22 et de la loyauté

L'audit du raccord a identifié un risque résiduel : la V26 vérifiait les six reçus de loyauté, mais GameClient transmettait encore les **reçus de maîtrise de terrain V22 bruts** séparément à HuntCanvas. Ces reçus sont déjà bien normalisés par le moteur de campagne ; néanmoins, deux sources de préflight différentes pouvaient attribuer des chiffres à des équipages différents en cas de sauvegarde incohérente.

**Correction codée :**
- verifiedLoyaltyCombatForHuntV26 retourne désormais à la fois les candidats de loyauté **et les fieldRecords V22**, filtrés pour **les mêmes deux individus physiques**, le même vaisseau, les mêmes alcôves, la même mission et les mêmes statuts de disponibilité.
- La vraie vérification passe par inspectCompanionResidence, evaluateCompanionResidenceCampaign, isCompanionMasteryEligibleV22 et validCompanionMasteryRecordV22 ; aucune copie libre de l'XP d'un personnage historique vers un jeune chasseur.
- GameClient **ne transmet plus** directement le tableau raw masteryV22. HuntCanvas choisit les reçus attestés de la projection V26, puis fige les bonus V22 et V26 à la même ouverture de chasse. Ses anciens props restent compatibles pour les autres consommateurs, sans régression de la sauvegarde native.
- **Important :** une maîtrise de terrain peut être gagnée **sans avoir accepté l'histoire personnelle de loyauté**. Ce droit a été conservé explicitement : le filtre V22 valide un chasseur original extrait vivant **même si son arc de six quêtes n'a pas encore été commencé**. Il n'obtient alors aucun bonus de loyauté ni serment.
- Les tests V26 vérifient le scénario « expérience de terrain sans arc de loyauté », le même duo lors de la reprise, la conservation import/export, l'exclusion d'un score falsifié et le refus d'une coque différente.

La source de la valeur combinée est donc cohérente au lancement : **V22 = maitrise de terrain validée ; V26 = loyauté validée ; V25.1 = plafond de dégâts réel**. Aucun XP, grade, équipement, ressource ou PNJ n'est créé par cette projection.

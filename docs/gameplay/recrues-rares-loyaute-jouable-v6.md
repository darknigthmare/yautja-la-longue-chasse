# V6 — Recrues rares originales et contrat de loyauté : première boucle de chasse réellement raccordée

**7 décembre 2026 · Branche PR #269 · Statut : code intégré sur branche, non fusionné, vérification CI à venir.**

## 1. Ce qui existe effectivement maintenant dans le code

**Deux nouveaux Yautja originaux, uniques, de rang Elite requis :**
- **Sevrak — Lame du Serpent** (`serpent-vanguard`). Nouvelle identité distincte du personnage Viper/NECA, liée par tradition de clan (et non parenté canonique attestée). 145 PV, 15 dégâts, 1,65 s par attaque ; gabarit classique avec équipements natifs en attente d'art spécifique 1:1.
- **Cendre-de-Fer — Veilleur des Cendres** (`cinder-warden`). Porteur original d'un vœu de confinement inspiré du défunt Wolf. **Wolf ne revient pas à la vie**, aucun de ses masques ou canons n'est donné gratuitement. 155 PV, 12 dégâts, 1,5 s par attaque, tenue modulaire existante de secours.

**Prérequis réellement appliqués lors de la découverte, acceptation et recrutement :**
- Rang Elite **gagné** selon rang de personnage conservé, pas simplement couleur ou bouton ;
- honneur actuel ≥ 5 000 ;
- statut de justice `recognized` ou `conditional` (une accusation non prouvée, un exil ou Bad Blood ne sont pas interchangeables) ;
- missions initiales : Sevrak `jungle-vey` + `ruins-ancient-guardian`, Cendre-de-Fer `fungal-hivemind` + `ice-cryostalker` ;
- nouvelle chasse après acceptation : Sevrak `fungal-hivemind` ≥ 3 scans et score 80, Cendre-de-Fer `volcano-bad-blood` ≥ 3 scans et score 85 ;
- trois dialogues/épreuves distincts aux archives et terrain d'entraînement ; choix illégitimes refusés ;
- accord de recrutement individuel conservé dans `companionResidence` et **entrée en réserve uniquement** ;
- alcôve de champion **60 marques** payées et travaux confirmés au vrai quai, puis affectation de la coque et inscription `expeditionRoster` ;
- IA, santé, dégâts, extraction, soins et disparition/rapatriement du roster de chasse natif. Aucun 11e Yautja réclamé par l'achat du seul Blade Fighter.

**Référence NECA Viper** : voir `docs/v33-vehicles-production-spec.md` et la source NECA primaire `https://necaonline.com/2014/09/closer-look-viper-predator-action-figure-series-12/`. Elle soutient le design de Viper et de son engin, **pas** l'existence canonique de Sevrak ni un niveau canonique. Le lien à Wolf est une adaptation originale, **pas** une preuve de parenté officielle.

## 2. Contrats de loyauté réellement jouables : quatre arcs × six chasses

Le module `app/game/systems/companionLoyaltyContractsV1.ts` décrit quatre **parcours de chasse sur les cartes de campagne déjà jouables** :
- Saar-Kesh, pisteur novice : six chasses/pistes et épreuves de retraite ;
- Vrakh-Sen, gardien novice : six protections de seuil et prises de décision d'honneur ;
- Sevrak : six chasses du Serpent, preuve de rivalité/traque et justice ;
- Cendre-de-Fer : six épreuves de confinement, preuves et mémoire de chasseurs morts.

**Total : 24 contrats de terrain configurés sur huit missions sources existantes**. Il ne faut **pas** les annoncer comme 24 nouvelles cartes ou comme les **120 missions personnelles entièrement scénarisées V2**.

### 2.1. Machine à états V1

La sauvegarde V1 `companionResidence` porte une **extension optionnelle** `loyalty` :
```text
unstarted -> active (S1) -> awaiting-debrief (preuve S1) -> active (S2)
 -> awaiting-debrief (preuve S2) -> ... -> awaiting-debrief (preuve S6)
 -> pledged | independent
```
- Démarrage **uniquement** pour le compagnon effectivement recruté (pas de contact/vêtement seul), présent et soigné, aux archives du vaisseau ou du clan.
- Chaque chapitre exige **la mission source précise** indiquée dans le dossier, une chasse **réellement commencée après l'offre**, la présence du compagnon dans les deux partenaires du plan `triad`, la sortie liée à l'ID/numéro de la rencontre, une **extraction vivante** constatée par le bilan natif, le score, les scans et le résultat de mission réellement validés.
- Les conséquences sont enregistrées **dans la même transaction** que le résultat de la chasse, pas après une animation fictive ou par un ancien score.
- Débrief **physiquement dans les archives**, quand le compagnon est disponible et soigné, avec choix significatifs acceptés/refusés. Un dialogue invalidé ne consomme aucun reçu.
- **`pledged`** : serment de partenaire, vrai déploiement toujours soumis aux règles de l'escouade et à la santé.
- **`independent`** : le compagnon reste une personne autonome avec son histoire et un éventuel quartier réservé ; le départ militaire ordinaire est désormais refusé par `expeditionBoardingIssue`, même si un ancien roster ou quartier l'affiche.
- Les 6 reçus restent par individu ; aucune récompense de clan ou d'objet accordée par la seule ouverture du catalogue.

### 2.2. Niveau de coopération réellement calculé depuis les preuves

- Un score/scan issu d'un vrai résultat de chapitre confère une quantité **bornée** de points de coopération par mission ; **pas d'XP pour discuter ou recharger**.
- `loyaltyExperienceV1` et `loyaltyCooperationLevelV1` dérivent les totaux de **l'historique des reçus uniques** du compagnon (1 à 50, formule du jeu), sans écrire un deuxième compteur falsifiable.
- **Ce niveau est celui de la coopération**, pas son niveau biologique, son grade Yautja, sa vie ou ses dégâts. Il ne donne **aucune promotion Elder/Elite**, pouvoir, argent ou arme historique.
- Le terminal d'acquisition et la fiche des quartiers affichent l'XP vérifié et son niveau. Une sauvegarde antérieure ne reçoit rien par migration.

## 3. Sauvegardes, sécurité et compatibilité

- Les contacts, membres et contrats existants V1 gardent leurs IDs ; extension `loyalty` **facultative** ajoutée seulement à la demande explicite du joueur.
- Le même inspecteur strict contrôle l'owner, la révision, quatre arcs max à ce stade, ID de contact réellement recruté, ordre des six chapitres, score, scans, correspondance de la mission, absence de doublons et les reçus de terrain.
- `begin-loyalty` et `loyalty-respond` exigent une action d'utilisateur physique à portée des archives, `expectedRevision` et un compagnon disponible.
- La progression de chasse et la sauvegarde de la loyauté sont écrites ensemble par `GameClient.completeMission` déjà existant, après règlement du plan de triade, conservation de l'owner et contrôle de l'issue.
- À la reprise/échec d'une chasse, aucune preuve de loyauté ne se crée si le score ou l'extraction manque.
- Aucun nouveau `SaveGame` champ ni réécriture brutale de `types.ts` en dehors des mécanismes existants ; les anciennes parties dépourvues de `loyalty` restent valables.
- Aucun nouveau personnage connu décédé n'est ressuscité ; les alliés originaux ont des identifiants distincts.

## 4. Limites de cette tranche — backlog restant

**À ne pas prétendre terminés :**
- Les scènes spécifiques des 120 missions V2 : nouveaux niveaux, boss, cinématiques, nombreuses répliques, musique et sons personnalisés. La tranche V6 ajoute 24 **contrats jouables sur terrains déjà existants**, avec choix de débrief, pas de nouveaux biomes.
- Silhouettes, biomasks et armes 1:1 des chasseurs connus, création de sprites en pièces séparées, cycle complet façon BlazBlue/Guilty Gear, expressions, VFX camouflage et SFX.
- Les talents passifs/actifs de loyauté modifiant la chasse : aucun bonus fantôme donné depuis la réserve. Le prochain lot doit développer la coopération en attaque/soin/traque de manière contrôlée dans `huntInsertion`.
- Les vingt premières personnalités déjà connues du Clan Ship et les figures de franchise vivantes doivent recevoir des arcs V1 sur mesure, pas devenir automatiquement adeptes.
- Achats supplémentaires de vaisseaux, nouvelles espèces officielles, stats biologiques complètes, épaves, événements, véhicules de factions, maisons/palais modulaires et intégration des 48 candidats V5 restent le gros du backlog.
- Validation TypeScript, tests Node et QA navigateur **doivent être prouvés pour le SHA de la branche** avant de fusionner et déployer. Le fait d'avoir codé la fonctionnalité ne constitue pas un test vert.

## 5. Fichiers et preuves

Code métier : `app/game/systems/rareHuntCompanionsV1.ts`, `companionLoyaltyContractsV1.ts`, `companionResidence.ts`, `planetInsertion.ts`. UI : `CompanionResidencePanel.tsx`, `CompanionQuartersScene.tsx`. Statistiques consultables : `acquisitionProgressionV1.ts`.

Tests : `tests/companion-residence.test.mjs`, `tests/ownership-workshops-v1.test.mjs`. Attendus : aucun rare sur simple compte, refus Enforcer/Bad Blood illégitime, nouvelle chasse liée, scores et scans, contrat signé, 60 marques de quartier, roster unique, blessures/extraction, six débriefs et deux issues, XP 100 % dérivé des preuves.

**Commande prévue après checkout :**
```sh
npm run typecheck
node --test tests/companion-residence.test.mjs tests/ownership-workshops-v1.test.mjs tests/acquisition-progression-v1.test.mjs
```

**Référence de conception principale** : [Acolytes/héritiers et loyauté V2](acolytes-loyaute-heritage-narration-v2.md) ; [300 tâches V5](plan-production-ecosysteme-v1.csv) ; [races/archétypes V5](audit-franchise-races-archetypes-vehicules-v5.md).

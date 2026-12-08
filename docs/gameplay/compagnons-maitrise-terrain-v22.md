# V22 — Maîtrise réelle, progression individuelle et compétences des compagnons Yautja

> **Statut au 8 décembre 2026 :** code V22, tests et workflow enregistrés dans la branche [PR #269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269). Le lot n'est ni fusionné, ni déployé. Un test ajouté ne prouve pas sa réussite : suivre le job GitHub Actions V22 du dernier SHA. **Aucun sprite UHD 1:1 inédit n'est généré par ce lot.**

## 1. Objectif et frontières

La version V21 fournit des tenues individuelles réellement sauvegardées et visibles sur le terrain. La V22 ajoute une progression **effective** au même personnage physique, sans ajouter de second roster, sans faire d'un allié un article de boutique et sans attribuer de niveau social (Young Blood, Blooded, Elite, Elder).

**Trois nombres à ne jamais fusionner :**

1. **Rang Yautja** = statut social, cérémonies, droits, politique et chronologie ; la V22 ne le modifie jamais.
2. **Loyauté** = six chasses personnelles avec dialogues et preuves au retour, ou indépendance. Le serment peut octroyer son petit bonus natif (+2 aux frappes de défense), mais ne vaut pas rang.
3. **Maîtrise V22** = expérience réelle de terrain issue de missions jouées **avec extraction de ce combattant vivant** ; peut octroyer des techniques défensives bornées.

## 2. Bénéficiaires admissibles

**Inclus :**
- les premiers membres originaux de la triade, Ka’rhek et Sa’keth ;
- les originaux de clan pouvant réellement être déployés : Ash-Scar, Cold-Trace, Lance-Fendue ;
- Saar-Kesh et Vrakh-Sen (les deux Acolytes) ;
- les champions originaux Sevrak et Cendre-de-Fer ;
- les héritiers et représentants **originaux** `sourceStatus: original...` disposant d'un vrai dossier, d'un contrat et d'un quartier.

**Exclus :** acteurs directement issus des films, héros invités non canoniques encore soumis à leur destin, antagonistes historiques, PNJ sans présence dans la triade, chiens, montures, synthétiques, véhicules, vaisseaux et maisons. Leurs propres progressions sont des chantiers séparés et doivent respecter leurs sources.

Les héros de cinéma ne deviennent pas des combattants « ré-évolués » artificiellement, et leur identité n'est jamais copiée sur un héritier.

## 3. Acquisition des XP : une vraie mission terminée

Chaîne d'autorité exacte :

`offre/accord réel → installation et affectation sur la coque → équipe de mission → mission liée à un numéro d'essai → succès réellement inscrit au journal → résultat d'extraction du bon runId → compagnon extrait vivant → reçu de maîtrise V22`.

La progression est donc refusée pour :
- une reconnaissance seulement « découverte », un compagnon affiché dans le Codex ou recruté mais pas déployé ;
- une chasse solo, un coéquipier absent de l'équipe physique, un acteur resté à bord ou un remplacement d'ID ;
- une chasse échouée, abandonnée, une sortie sans preuve d'extraction, un allié laissé au sol ou mort ;
- une tentative déjà payée ou rejouée avec le **même `missionId + encounterRun`** ;
- un personnage historique ou une recrue hors continuité ;
- un faux `runId`, un niveau stocké arbitrairement, un score hors limites.

Chaque reçu contient seulement `missionId, encounterRun, runId, score, scans, completedAt`. Le moteur **recalcule** XP et niveau : pas de propriété persistante `xp = 99999` susceptible d'être modifiée depuis un panneau.

## 4. Barème V22 (valeurs du fan-game, non officielles)

Récompense d'une extraction en chasse réussie :

```ts
XP = 15 + Math.floor(score / 20) * 3 + Math.min(scans, 5);
```

- score de 80 / 3 scans = **30 XP** ;
- score de 100 / 5 scans = **35 XP** ;
- score invalide, tentative sans extraction ou chasseur non admissible = **0 XP** ;
- le bonus est lié à une seule extraction véritable, sans monnaie, achat ni promotion.

Seuil du niveau `n` : `18 × (n − 1) + floor(0.4 × (n − 1)²)`. Plafond **50** ; historique limité à **128 reçus par individu** pour borner les sauvegardes. Les anciens compagnons commencent à 0 XP de maîtrise V22 à moins de posséder des reçus acquis **après** installation du système : aucune ancienneté inventée à partir d'une simple victoire du joueur.

## 5. Paliers, effets réellement branchés sur le moteur

| Niveau | Technique | Effet sur le personnage physiquement déployé |
|---:|---|---|
| 1 | Apprentissage | Stats natives, aucun bonus |
| 5 | Premier sang partagé | +1 dégât de frappe d'assistance |
| 15 | Discipline de la traque | +2 dégâts cumulés |
| 20 | Cadence maîtrisée | +2 dégâts, temps entre frappes ×0,97 |
| 30 | Geste du vétéran | +3 dégâts, cadence ×0,97 |
| 40 | Précision du chasseur | +3 dégâts, cadence ×0,94 |
| 45 | Maîtrise du clan | +4 dégâts, cadence ×0,94 |
| 50 | Plafond V22 | Aucun dépassement des bornes |

Le bonus de loyauté déjà gagné reste **indépendant** : `damage = dégâts de base + (serment ? 2 : 0) + bonus de maîtrise 0..4`. Les attaques conservent leur détection hostile, visibilité, murs/portes, collision, cooldown et distances. Aucun bonus global d'équipe, respawn, vie immortelle ou coup hors portée.

Les intitulés de techniques sont des libellés de progression de conception **et non** des nouvelles attaques signatures 1:1 déjà animées. L'intégration de vrais mouvements spécifiques à chaque Yautja reste un chantier art/code futur.

## 6. Modèle de sauvegarde et intégrité

Extension facultative de `SaveGame.companionResidence` :

```ts
interface CompanionResidenceState {
  // Champs existants V1, loyauté et tenues V21 inchangés…
  masteryV22?: CompanionMasteryRecordV22[];
}
interface CompanionMasteryRecordV22 {
  id: ExpeditionMemberId;
  receipts: CompanionMasteryReceiptV22[];
}
```

La résidence reste **l'unique propriétaire du dossier de ce compagnon**. Le résultat de mission n'écrit que le reçu V22 ; le moteur de combat lit une image figée au début de la session ; le catalogue et les écrans sont en lecture seule. Pas de nouvelle boutique ni seconde instance d'un héros.

**Réconciliation :** une importation contrôle identité, propriété de campagne, recrutement, format, doublons, tentative déjà achevée et capacité. Un état invalide n'est pas silencieusement transformé en récompense. Les sauvegardes sans champ `masteryV22` restent acceptées.

## 7. Raccordements réalisés

- `app/game/systems/companionMasteryV22.ts` : niveaux, validation des preuves, récompenses, milestones, combat borné.
- `app/game/systems/companionResidence.ts` : enregistrement au débrief **uniquement après la vraie extraction**, protection du domaine et importation.
- `app/game/systems/huntInsertion.ts` : frappes et cooldown du bon acteur, sans franchir les règles de furtivité.
- `app/game/HuntCanvas.tsx` et `app/game/GameClient.tsx` : snapshot figé au début de la chasse, y compris reprise ; HUD de triade affichant niveau, XP et effets du Yautja réellement présent.
- `app/game/CompanionResidencePanel.tsx` : niveau, XP, paliers et bonus effectifs par allié.
- `app/game/systems/acquisitionProgressionV1.ts` : fiches inter-domaines source-aware, `levelSource: earned-field-mastery` seulement après accord réel.
- `tests/companion-residence.test.mjs`, `tests/hunt-insertion.test.mjs`, `tests/acquisition-progression-v1.test.mjs` : preuve positive et négative.
- `.github/workflows/yautja-companion-mastery-v22.yml` : tests Node, Next typegen, TypeScript, ESLint, checkout partiel du code.

## 8. La prochaine vague ne doit pas tricher sur le mot « complet »

### Acolytes et compagnons

- **Nouvelles attaques propres aux archétypes** : pisteur (relevé de traces, piège non mortel), garde (interception de coup, maintien du couloir), vétéran (parade de groupe), Exalted/Dark avec équipement de source séparé, jamais arme débloquée par teinture.
- **Entraînement réel et mentorat** : séances physiquement jouées sur les bonnes salles, variation de discipline, blessures et fatigue ; preuve distincte du reçu de chasse ; coût de formation sans achat de personne.
- **Six cartes de loyauté inédites par personnage**, avec script de terrain, événement choisi, boss spécial, cinématique, extraction, dialogue et retour au foyer. Les chasses de loyauté existantes passent par des cartes de campagne déjà existantes ; ne pas les présenter comme six cartes nouvelles.
- **Conséquences relationnelles** : désaccord, honneur, abandon, survie, maison et postes de clan ; un Elder garde son indépendance et son titre.

### Vaisseaux personnels et Clan Ships

- Formation d'équipage en ponts, exercices de dépressurisation, navigation autonome et pilotage, postes de combat et droits de propriété. Les systèmes de bord consultent les vrais `member.id`, pas une deuxième progression.
- Vaisseau personnel : livre de bord et mémoires des anciens compagnons, statuts des quartiers et réservation d'alcôves, changements de coque qui n'effacent pas la maîtrise.
- Clan Ship : chaîne de commandement, contremaître, armurier, guérisseur, pilotes, opérations économiques, contrat de service, répartition de talents **seulement lorsqu'ils sont physiquement présents**.

### Montures, animaux, véhicules, maisons

- Hounds : compétences de piste par espèce et BOND, état médical et mort persistante ; ne pas réutiliser l'XP Yautja.
- Montures : endurance, paniques, blessures, charge, sellerie et orientation de rig ; progression par vrai dressage.
- Véhicules : maîtrises de conduite et entretien d'un châssis individuel, sans acheter le niveau d'un autre véhicule.
- Maison : atelier, trophées et amélioration des pièces selon ressources/possession, sans dupliquer l'inventaire.

### Assets et fidélité visuelle

- **Sources vérifiables** (film, scène, comics, PHG, NECA, création originale) avec un rig/morphologie et des pivots par acteur, armes signatures modulaires.
- Dreadlocks indépendantes, masque porté/retiré, face non humaine, filets/armure/poignets/bottes, rangements, sac et arme à la main.
- Animations 2D et vues de dos pour toutes les poses chasseur, accroupi, course, saut, esquive, blessure, chef de clan, monture et sortie de vaisseau.
- Pipeline source → découpe → fond transparent → dimensions/masques → gabarit d'équipement → animation → rendu chasse/quartiers/PIT → tests de fidélité ; **pas de certification 1:1 par simple génération d'un manifeste**.

## 9. Critères QA de clôture

1. Un succès avec extraction du bon compagnon ajoute exactement un reçu et lui seul gagne des XP.
2. Mort, abandon, absence, film passé, mauvais ID, mission non liée et double passage de résultat n'accordent rien.
3. Niveau, XP, étapes, dégâts et cadence restent dans les plafonds.
4. Passage au Clan Ship, réserve, soins, nouvelle coque et import/export conservent les reçus, mais une absence ne confère aucun buff fantôme.
5. Les anciennes sauvegardes restent compatibles ; contrefaçons et état d'un autre propriétaire sont rejetés.
6. Rendu de l'avatar, combat réel et registre affichent le **même individu** ; aucune image ou anim 1:1 n'est revendiquée sans production et contrôle.
7. Le HEAD de la PR passe les tests, le typecheck et le lint, sans conflit de fusion, avant d'annoncer déploiement.

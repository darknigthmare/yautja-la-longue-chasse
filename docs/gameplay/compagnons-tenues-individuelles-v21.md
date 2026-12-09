# V21 — Tenues individuelles des alliés Yautja originaux

> **Statut au 8 décembre 2026 :** raccordement métier, interface et rendu enregistré sur la **branche PR #269**. Ni fusion dans `main`, ni publication Vercel, ni nouveaux sprites 1:1 ne sont revendiqués. Les tests ajoutés attendent un résultat CI sur le HEAD courant.

## 1. Pourquoi cette passe

La personnalisation du chasseur joueur est déjà riche, mais les alliés Yautja originaux de la triade, les deux cadets et les partenaires rares étaient jusque-là représentés par un **profil fixe**. Le nouveau catalogue `companionWardrobeV21.ts` décrivait les pigments, sans autorité d'enregistrement. Cette passe relie l'éditeur aux décisions réelles de campagne et aux trois lieux où l'allié est visible :

1. sa fiche de résidence (aperçu et réglages) ;
2. son avatar dans les quartiers du vaisseau et dans la zone médicale ;
3. sa silhouette pendant la chasse active, où l'apparence est figée au lancement.

Pas de silhouette générique substituée à une identité filmique ; pas de combat amélioré par un coloris.

## 2. Contrat et identité

`isOriginalYautjaWardrobeEligibleV21(id)` accepte uniquement :
- les **cadets originaux** déjà définis par `acolyteProfilesV1` ;
- les **champions originaux** de `rareHuntCompanionsV1` ;
- les **héritiers ou alliés originaux** du registre `knownYoungBloodCompanionsV1` marqués `sourceStatus: original...`.

Une identité de film, comme Jungle Hunter, City Hunter, Scar, Celtic, Chopper, Wolf, Exalted ou Dark, conserve son apparence de source : **l'éditeur ne peut pas fabriquer ou récupérer leurs pièces uniques**. Un héritier original ne partage pas l'ID ni le contrat du chasseur historique qu'il honore. La provenance est une contrainte métier, pas une simple mention UI.

## 3. Éditeur de tenue

| Paramètre | Valeurs acceptées | Effet |
|---|---|---|
| Organisation des dreadlocks | `classic`, `ringed`, `braided`, `veteran` | Rig/dreadlocks de l'allié |
| Pigment des dreadlocks | `obsidian`, `umber`, `ashen` | Teinture visuelle |
| Pigment d'armure | `bronze`, `gunmetal`, `obsidian` | Teinte de la matière |
| Couleur de visée | `amber`, `cyan`, `crimson`, `violet`, `electric` | Visée cosmétique |

Le panneau propose aperçu non sauvegardé, réinitialisation de l'aperçu et confirmation. La confirmation est refusée lorsque le compagnon n'a pas été réellement recruté et consenti, qu'il n'a pas d'alcôve installée sur le **navire actuellement visité**, qu'il est absent, blessé, suspendu, en mission ou en réaménagement.

La station de confirmation doit être **physiquement proche du joueur** : `appearance-forge` dans le vaisseau personnel, `armurerie` à bord du Clan Ship. Une requête falsifiée ne peut pas réutiliser un avatar d'un autre vaisseau, créer une personne, débloquer de la propriété ou passer outre la sauvegarde.

## 4. Données et transactions

La propriété de l'état reste `SaveGame.companionResidence`, pas un deuxième « inventaire d'êtres ».

```ts
interface CompanionResidenceState {
  // Champs de résidence V1 inchangés…
  wardrobesV21?: CompanionWardrobeRecordV21[];
}

interface CompanionWardrobeRecordV21 {
  id: string;                  // identité physique du Yautja original
  style: {
    dreadStyleId: "classic" | "ringed" | "braided" | "veteran";
    dreadTintId: "obsidian" | "umber" | "ashen";
    armorTintId: "bronze" | "gunmetal" | "obsidian";
    laserColorId: "amber" | "cyan" | "crimson" | "violet" | "electric";
  };
}
```

- **Compatibilité :** champ facultatif ; les anciennes campagnes restent valides sans migration destructive.
- **Intégrité :** vérification des clés exactes, de chaque enum, de l'ID d'original admissible et de l'existence d'un contrat réel dans la même sauvegarde. Un enregistrement en double ou copié d'un autre personnage invalide le lot.
- **Révision :** la même révision que les autres actions de résidence interdit une commande ancienne et le double-clic en conflit.
- **Coût et stats :** aucun débit d'argent, aucune nouvelle arme, aucun pouvoir, rang, XP, santé, attaque, dégât ou propriété. Les coloris ne se monnayent pas artificiellement.
- **Persistant :** le quartier déplacé, la réserve et le retour des soins ne suppriment pas la tenue. L'apparence d'une chasse reste **figée** au début de la session.

## 5. Raccordements au moteur existant

- `app/game/systems/companionResidence.ts` : `equip-wardrobe`, validation stricte, identité, station, transactions.
- `app/game/CompanionResidencePanel.tsx` : prévisualisation, sélection, feedback et commande existante `onAction`.
- `app/game/CompanionQuartersScene.tsx` : le véritable `ResidentActor` utilise le dossier individuel, y compris au quartier médical.
- `app/game/GameClient.tsx` : instantané de la campagne active transmis à la chasse.
- `app/game/HuntCanvas.tsx` : apparence de chaque partenaire figée et banque d'assets existante chargée selon ses pièces réelles.
- `tests/companion-residence.test.mjs` : rétrocompatibilité, provenance et restrictions, station, anti-fraude, no-stat, persistance, réserve et import.

Ces raccordements doivent passer **Node, Next typegen, TypeScript, ESLint, rendu navigateur et sauvegardes réelles** sur la branche avant une déclaration de livraison finale.

## 6. Chantiers volontairement toujours ouverts

### Assets fidèles aux œuvres et animation modulaire

- Corps complets et gabarits de Yautja par sexe, clan, race, archétype et corpulence, dans toutes les vues de jeu.
- Dreadlocks en mèches superposables ; protections de torse, épaules, brassards, cuisses, tibias, ceintures, sacs et attaches, avec points de pivot uniformes.
- Biomasks en deux états (porté/retiré), mandibules et visages non humains, armures endommagées, équipements adaptés à la morphologie.
- Animations **idle, marche, course, saut, accroupi, esquive, attaque, blessure, soins, embarquement et cheval/monture**, y compris vues de dos.
- Palettes, éclairages, ombrages et exports bitmaps avec manifeste de sources : `candidate`, `needs-cutout`, `runtime`, `qa-approved`, jamais « 1:1 » sans comparaison visuelle documentée.

### Équipement, acquisition et progression

- Coût de *fabrication* de véritables accessoires par artisan et matériaux, sans vente de compagnon ;
- pièces d'équipement avec restrictions de rang, de volume, de slots et de discipline ;
- provenance de chaque accessoire (craft, butin légitime, récompense, terrain, événement, héritage consenti, clan) ;
- statistiques réellement calculées uniquement pour les **pièces de gameplay** approuvées, indépendantes de la couleur ;
- collisions et overlaps des accessoires lors des animations, hand-offs avec montures et véhicules.

### Relations et continuité

- Six missions personnelles propres à chaque compagnon avec décors, dialogues et phases de chasse inédits (les contrats existants utilisent encore les missions du jeu et des preuves de terrain réelles).
- Les départs historiques restent obligatoires ; un saut temporel avertit de l'indisponibilité, des débriefs et des adieux non faits.
- Les héritiers sont des personnages nouveaux, pas des copies du nom, de l'XP, de l'arme ou du masque de l'ancêtre.
- Déploiement d'équipe, postes de Clan Ship, maisons et véhicules doivent consulter les IDs stables du registre existant.

## 7. Critères d'acceptation pour clôturer V21

1. Un original recruté sur la bonne coque peut enregistrer ses quatre choix au bon poste ; un deuxième original ne change pas.
2. Aucun personnage historique n'accepte cette commande.
3. Départ / reprise de chasse, visite du quartier, séjour médical, sauvegarde / export / import et retour en réserve conservent le même look.
4. Aucune différence de dégâts, PV, rang, Marques ou inventaire à la suite d'une teinture.
5. Les états corrompus (duplicata, membre non recruté, enum inventée, ancienne révision, mauvais poste, autre coque) sont rejetés.
6. Tests de source + CI TypeScript/ESLint + captures du rendu navigateur validés avant intégration à `main`.

Voir [PR #269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269) pour le suivi du chantier, les conflits GitHub et les contrôles du HEAD courant.

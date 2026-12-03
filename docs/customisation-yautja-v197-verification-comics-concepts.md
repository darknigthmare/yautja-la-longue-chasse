# Bible V197 — Vérification technique, verrous de la forge, recheck, comics, designs abandonnés et concepts de fans

> Suite de [V196](customisation-yautja-v196-verifications-comics-fabricants-forge.md). Date : 30 novembre 2026.
> Code : `app/game/comicsConceptsV197.ts`, `app/game/data/comicYautjaPartsV197.json`, `progressFromSaveV196` dans `hunterAssembliesV188.ts`.

## 1. Vérification technique (point 2)

Sur un clone de travail de la branche (sans les gros fichiers binaires), dépendances installées par `npm ci` :

| Contrôle | Résultat |
|---|---|
| `tsc --noEmit` (projet entier) | **0 erreur** |
| ESLint sur les fichiers modifiés | propre (2 erreurs `react/no-unescaped-entities` **préexistantes** dans `HunterLookBasics.tsx`, présentes aussi sur la branche de base) |
| `vinext build` | **réussi** (avertissements sur des images absentes du clone allégé) |
| Tests de la personnalisation (V187 → V197) | **49 / 49** |
| Tests existants sauvegarde / apparence / personnalisation | 203 / 205 ; les 2 échecs (M029, bitmap youth V69) échouent **aussi sur la branche de base** (fichiers PNG absents du clone, logique M029 sans lien) |
| Navigateur (Chromium, `/dev?lieu=dev-hunter-appearance`) | Atelier affiché en **390 px** et **1440 px** ; choix d'un backpack → case « Ouvert » apparaît ; choix d'un montage de caster → 3 réglages apparaissent. Captures jointes. Erreurs console : uniquement des images 404 du clone allégé. |

## 2. Verrous de la forge (point 3)

- `progressFromSaveV196(save)` : rang (rang acquis V166 prioritaire, young-blood = 1 … elder = 4) et trophées comptés par espèce (« xenomorph » détecté dans l'identifiant de la cible, sinon human / beast / yautja).
- `GameClient.tsx` transmet cette progression à `HunterLookBasics`, qui la passe à l'atelier : les accroches non débloquées apparaissent **grisées « (verrouillé) »**.
- Le chargement de sauvegarde reste structurel : rien n'est supprimé si la progression baisse.
- Limite : le jeu n'a pas encore de notion de clan du joueur ; la plaque de crête (condition « clan ») reste donc verrouillée.

## 3. Recheck jeux et films

- **Films** : ajout des Yautja du **flash-back d'AVP** (Ancient Warrior, Temple Guard) et du **Youngblood** d'AVP, connus par NECA (Séries 15 et 17) et Hot Toys.
- **Jeux** : le Predator d'AvP2 s'appelle **Prince** ; le Predator de MKX est surnommé **Apex** ; **Claw** (AvP 2010) a un profil propre.
- **Vérifiés absents** : *Dead by Daylight* (« Predator » n'y est qu'une compétence) et *Aliens: Fireteam Elite 2*.

## 4. Comics : premier passage pièce par pièce

**46 Yautja** de comics (profils AvP Central) × 26 familles : **427 cases renseignées** automatiquement.
- « Fiche : » = rubrique Armes / Armure de la fiche (20 personnages ont cette rubrique) ;
- « Texte : » = phrase extraite automatiquement, **à relire** ;
- le reste est à relever sur les planches.

## 5. Designs abandonnés (14)

Créature d'origine de 1987 (tête de chien, yeux jaunes), croquis préliminaires, masque d'origine du Jungle Hunter (réemployé par Guardian et Celtic), designs Edge FX d'AVP, Prédatrice de Michael Broom et recherches d'Alex Toader (*Predators*), Emissaries et **hybrides** (Gekko, Harpee, Bull, Preda-pede) de *The Predator*, premiers croquis du Feral, **visières de Dek**, masques et armures abandonnés de Njohrr, armures « high-tech » et armes improvisées de *Badlands*, **Air Attack Predator** (Kenner, jamais sorti), série 2 annulée de Hive Wars. Chaque entrée propose l'usage en personnalisation (préréglage rétro, accessoire, variante de masque).

## 6. Concepts de fans (8)

Films de fans (*Batman: Dead End*, *Predator: Dark Ages*, *Hunters Match*, *Halo*, *Dark Jungle*, *Celtic Days*, *A New Enemy*, *AvP Redemption*). Ils servent **uniquement d'inspiration thématique** (époques, cultures, camouflages) : les designs appartiennent à leurs auteurs et ne sont pas reproduits. Exception : Wasp et Big Red, rendus officiels par NECA.

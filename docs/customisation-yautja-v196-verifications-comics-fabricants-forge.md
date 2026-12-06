# Bible V196 — Vérifications, Yautja des comics, autres fabricants et branchement de la forge

> Suite de [V195](customisation-yautja-v195-figurines-comics.md). Date : 30 novembre 2026.

## 1. Vérification des figurines « à vérifier » (V195)

**15 → 2.** Confirmés par des sources directes : Ultimate Armored Lost (deux têtes, masque LED rouge), figurine du jeu Predator de 1987 (2014), Batman vs Predator (SDCC 2019 : deux têtes, backpack amovible, wristblades rétractables), Sinestro Corps Predator (NYCC 2019, d'après Green Lantern #24), Ultimate Njohrr (révélée au Toy Fair 2026), variantes NECA de Wolf (masqué, démasqué, half-cloaked, endommagé), Warrior au 1/4 (2012), Renegade (pack Kenner Aliens vs Predator).

**Corrections** : la figurine Kenner par correspondance est **Ambush** (1993), pas un « Elder » ; **Hornhead** vient du comic *Life and Death* et pas de Kenner ; **Hive Wars** est une gamme Kenner distincte de 1998 (Kay Bee Toys) avec **Warrior** et **Night Recon**.

Restent à vérifier : Wolf « cape » (NECA AVPR) et l'origine Kenner de **Ghost**.

## 2. Yautja des comics relevés nommément (48)

Source : liste « Predators From The Comics » d'AvP Central. Exemples : Dachande (Broken Tusk), Top-Knot, Tichinde, Light-Stepper, Three-Spot (*Aliens vs. Predator*), Ahab, Hornhead, Infected Predator (*Fire and Stone*, *Life and Death*), Springheeled Jack (*Nemesis*), Gollywomp, Hook et Pig Iron, Splitter, Sky Devil (*Superman*), See-through Slasher (*Batman*), Mega-City One Predator (*Judge Dredd*), Meta-Predators (*JLA*), Predator Prince (*Black Panther*), Predator X (*Wolverine*), Skinner (*Spider-Man*), Graveyard Predator (*X-Men*), Sister Midnight, Big Mama, Big Game (Adilgashii), Shorty, Lefty, Smiley, Predator King, Bloodshed Predator…

Ils sont ajoutés comme **personnages de référence** déclinés sur les 26 familles (onglet `V196_Comics_Pieces`).

## 3. Autres fabricants (52 références)

| Fabricant | Contenu |
|---|---|
| **Hot Toys** (1/6) | Jungle Hunter (MMS90, 2.0), Celtic, Scar, Chopper, **Ancient**, Elder AVP (diorama trône), Elder P2, Wolf (dont Heavy Weapon, Cleaner), Berserker, Tracker avec chien, Lost / Shadow / Stealth, **Samurai**, **Akaoni Samurai** (création Hot Toys), **Broken Tusk**, Feral, Dek (et Thia, Bone Bison et Bud), Njohrr |
| **Hiya Toys** (1/18) | Jungle Hunter (4 versions), City Hunter (3), Elder (2), toute la Lost Tribe, Berserker, Crucified, Falconer, Tracker, chien, Wolf et Chopper camouflés |
| **McFarlane** (2004–2005) | Predator, Predator the Hunter, Stealth, Scar, Stealth Scar, Celtic, Chopper |
| **Prime 1 Studio** (statues) | Jungle Hunter, City Hunter, Wolf, Assassin, Fugitive, Elder, Ahab, Cracked Tusk, Big Game, Machiko & Broken Tusk |
| **Sideshow** (statues) | Predator 1987, Celtic, Fugitive, Cracked Tusk |

Nouveaux personnages utiles : **Akaoni Samurai** et **Samurai** (Hot Toys), **Ancient Predator**, variantes **Stealth / Shadow / camouflage actif** (utiles pour l'effet de camouflage par pièce).

## 4. Branchement dans le jeu (sauvegarde et forge)

- `app/game/types.ts` : champ optionnel `assembliesV188` dans `HunterAppearance`.
- `app/game/save.ts` : `normalizeAssembliesV188(source.assembliesV188)` dans `normalizeAppearance`. Normalisation **structurelle** au chargement (les conditions de déblocage ne retirent rien) ; une tenue qui contient ces choix devient `custom`. Les anciennes sauvegardes restent identiques.
- `app/game/hunterLookAppearance.ts` : nouveau champ de choix `assembliesV188`.
- `app/game/HunterAssembliesForgeV188.tsx` : nouvel atelier dans la forge (tri-laser, plasmacaster en sous-pièces, wristblades par avant-bras, backpack ouvrable, accroches du masque avec affichage des verrous si la progression est fournie, ceinture et trophée suspendu dans le dos, couleurs des dreads et ornements).
- `app/game/HunterLookBasics.tsx` : l'atelier est affiché après les prothèses.

**Limite** : tant qu'aucun sprite n'est validé, le rendu garde la pièce par défaut (repli V187). La progression du joueur (trophées, rang, clan) n'est pas encore transmise à la forge.

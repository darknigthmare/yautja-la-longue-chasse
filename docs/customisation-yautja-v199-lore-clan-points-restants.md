# Bible V199 — lore, clan d’origine et points restants

> 30 novembre 2026. Complète V187–V198.

## 1. Lexique lore
Voir [docs/campagne/LEXIQUE_LORE_YAUTJA.md](campagne/LEXIQUE_LORE_YAUTJA.md).

## 2. V197-04 — clan d’origine et crête (proposé, à valider)
- Bible : « Le clan d'origine est tiré au hasard parmi les 15 clans ». `originClanIdV199(createdAt)` tire CL1–CL15 de façon déterministe, sans champ de sauvegarde ni migration.
- Le clan reconnaît le chasseur au rite Blooded : `progressFromSaveV196` ne transmet `clanId` qu’à partir du rang 2.
- La plaque de crête pleine reste refusée (règle V188 §5 : elle masque le tri-laser). Ajout d’un **bandeau de crête du clan** (`clan-crest-band`, création du projet) qui ne masque rien. Infobulle de condition sur les accroches verrouillées.

## 3. V189-03 — 12 entrées « to-verify »
| Entrée | Verdict | Source |
|---|---|---|
| Ancien du vaisseau (AVP 2004) | confirmé : offre sa lance à Lex | Wikipedia (Alien vs. Predator) |
| Chasseurs de Killer of Killers (2025) | corrigé : 3 chasseurs (841 arme sonique, 1609, 1942 pilote) + « Grendel King » (hache d’os, lance), soldats au lance-harpon ; les armures d’époque sont celles des humains | Wikipedia |
| Père de Dek (Badlands) | confirmé : Njohrr, chef de clan (cornes, cape sombre, dreads blancs) | AvP Central, AvP Galaxy |
| Concrete Jungle « clan Borgia » | corrigé : Borgia est une entreprise humaine ; adversaires yautja = Prédateurs cyborgs du Dark Blade Clan (ex. Stone Heart) | AvP Central, Villains Wiki |
| AVPR PSP | confirmé : on incarne Wolf | Wikipedia, AvP Galaxy |
| Mortal Kombat X | corrigé : variantes Warrior, Hunter, Hish-Qu-Ten (pas « Enforcer ») | Xenopedia, Prima |
| Call of Duty | confirmé : Ghosts (2013), DLC Devastation, carte Ruins, Field Order | CoD Wiki |
| Sinestro Corps Predator | corrigé : figurine NECA NYCC 2019 (anneau, backpack amovible, épée, lance), pas un comic publié identifié | Impulse Gamer, AvP Galaxy |
| Batman Versus Predator (1991) | confirmé (Gibbons / Kubert) | Wikipedia |
| Predator vs. Judge Dredd (1997) | confirmé (3 numéros, Dark Horse/Fleetway) | Wikipedia, Dark Horse |
| Kenner Cracked Tusk | confirmé (1994, canon à impulsion) | FigureRealm |
| Kenner Ambush | confirmé (gamme Kenner 1994–1996, réédition NECA) | Wheeljack’s Lab |

Les corrections sont à reporter dans `yautjaSourceTiersV189.ts` (confidence) au prochain lot ; le classeur porte le verdict.

## 4. V187-12 — catégories PHG hors corps
- **Confirmé :** roue de cris/mimétisme du Predator (touche Y sur PC : rugissement, sons, répliques imitées) ; animation de prise de trophée.
- **Non trouvé :** poses de victoire, cartes/bannières de joueur, choix de voix. Non ajoutés (fidélité 1:1).
- Proposition (P2) : « roue de cris » reliée au leurre audio existant.

## 5. Tâches artistiques (V187-06 → 11, V188-06)
Bloquées : aucun outil de génération ni d’accès aux images dans cette session. La spécification (vues, toiles, calques, arborescence) est prête dans la bible V187 ; rien n’est présenté comme produit.

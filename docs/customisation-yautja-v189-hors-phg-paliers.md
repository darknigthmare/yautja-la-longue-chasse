# Bible V189 — relevé PHG complémentaire et contenu hors PHG par paliers

> Suite de la [bible V188](customisation-yautja-v188-pieces-composees.md). Date : 30 novembre 2026.
> Code : `app/game/phgCosmeticsRecheckV189.ts`, `app/game/yautjaSourceTiersV189.ts` + `tests/yautja-source-tiers-v189.test.mjs`.
> Rappel : ce sont des **références** de personnalisation. Aucun asset tiers n'est importé, rien n'est certifié 1:1, et un personnage n'est jamais converti en espèce (règles V180/V185).

## 1. Relevé PHG (étape 3 de V188)

Sources consultées : notes de mise à jour 2.05 et 2.19 (forum IllFonic), mise à jour gratuite de juin 2020 (PlayStation Blog), site officiel IllFonic, guide GameRevolution (trophées-crânes), AvP Galaxy (trophées de sept. 2021 et [guide des armes et équipements](https://www.avpgalaxy.net/games/predator-hunting-grounds/predator-weapons/)), [liste des trophées du forum officiel](https://forum.predator.illfonic.com/t/trophy-list/9585). La vidéo YouTube fournie n'a pas pu être consultée (service indisponible pour l'outil) ; Xenopedia (avp.fandom.com) refuse l'accès automatique.

| Catégorie | Déjà dans le dépôt | **Nouveau, sourcé** |
|---|---|---|
| Teintes d'armure | Paroxysm, Tyrant, Warlord, Requiem, Nova | **Crimson, Sage** (juin 2020), **Platinum** (niveau 100), **Golden** (niveau 150) |
| Teintes de masque | Requiem, Nova, Ogre, Instinct, Glypic, Tyrant, Warlord, Paroxysm, Obsidian | **Platinum** (niveau 100), **Golden** (niveau 150) |
| Teintes de motif de peau | Ivy, Hydra, Mottle Ash, Raptor Putrid, Shatter Bleak, Shatter Tsunami, Waves (Gator) | — |
| Shaders d'arme | — | **Obsidian** |
| Trophées (20 + trophée par défaut) | Massacre Machete, Russian Pernach, Lorena's Amorcito, Prehistoric Mace, Prehistoric Knife, Alien Hunter's Trophy | **14 trophées de lancement** : African dagger, Bobcat skull, Coyote skull, Flintlock pistol, Kopesh, Nunchuks, Ottoman dagger, Samurai sword, Spartan spear, Tomahawk, Viking axe, Warhammer, Western revolver, Wolf skull |
| Arsenal de base (10 armes) | formes propres au jeu | Wrist Blades, Plasma Caster, Net Gun (niv. 15), Combistick (42), Elder Sword (22), Smart Disc (27), Handheld Plasmacaster (11), War Club (54), Yautja Bow (38), Self-Destruct |
| Équipement (6) | — | Healing Kit, Audio Decoy (31), Bear Trap (9), Motion Detector (49), Vision Modes, Cloak |

**Précision sur les trophées PHG :** ils pendent **dans le dos** du chasseur. Un point d'attache `back-hanging` est ajouté au contrat (il complète la ceinture et le râtelier de V188).

**Toujours ouvert, à relever directement en jeu** (aucune source publique ne donne les noms) : les 16 teintes d'armure du DLC Samurai, les 16 teintes d'armure et 9 teintes d'arme du DLC City Hunter, les teintes des autres DLC, et le nom du trophée par défaut. Rien n'a été inventé pour combler ces trous.

## 2. Contenu hors PHG — trois paliers en parallèle

Ordre de priorité demandé : **films**, puis **jeux vidéo**, puis **comics et figurines NECA/Kenner**. Les trois paliers peuvent être produits en parallèle ; en cas de conflit de ressources, le palier inférieur passe d'abord.

| Palier | Personnages | Déjà référencés (V181) | Nouveaux | À vérifier |
|---|---:|---:|---:|---:|
| 1 — Films (9 films, de *Predator* 1987 à *Badlands* 2025) | 20 | 18 | 2 | 3 |
| 2 — Jeux vidéo hors PHG (arcade 1994 → Fortnite 2021) | 12 | 5 | 7 | 4 |
| 3 — Comics + NECA/Kenner | 23 | 19 | 4 | 5 |

Chaque personnage porte : œuvre, année, **pièces signature** (ex. Wolf : double plasmacaster, liquide de nettoyage, fouet, cape), et les **familles V187** concernées, donc ses vues obligatoires. La liste complète est dans le code et dans l'onglet `V189_Hors_PHG` du classeur.

### Constats principaux

- **Films** : le registre V181 ne contenait que 31 fiches « film », souvent via des figurines. Ce lot donne une entrée par personnage filmé, avec ses pièces signature, pour que le film reste la référence principale.
- **Jeux vidéo** : en dehors de PHG, seuls l'arcade 1994 et AvP 2010 étaient référencés. Ajouts : AvP 1999, AvP2 2001, Concrete Jungle (adversaires), AVP Requiem PSP, Mortal Kombat X, Fortnite, Call of Duty.
- **Comics** : jusqu'ici ils n'existaient qu'à travers leurs figurines NECA. Ajouts directs : Batman versus Predator, Judge Dredd vs. Predator ; Broken Tusk, Ahab, Golden Angel et Sinestro Corps sont rattachés à leur comic d'origine.
- **Kenner** : ajout de Cracked Tusk et Ambush (à vérifier).

## 3. Raccord avec V187/V188

- Les familles de chaque personnage sont contrôlées contre la matrice V187 (test).
- Les pièces signature qui sont des sous-pièces (plasmacaster double de Wolf, gauntlet 2-3 lames d'Ahab, râtelier dorsal de Snake, masque osseux de Feral, accroches de masque) utilisent le modèle V188.
- La production suit l'ordre V187 §6, palier par palier.

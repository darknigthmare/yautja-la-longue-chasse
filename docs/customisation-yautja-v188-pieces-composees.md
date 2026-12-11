# Bible V188 — pièces composées, accroches et couleurs fines + recheck PHG

> Complète la [bible V187](customisation-yautja-v187-vues-interchangeabilite.md) et la [bible V180](customisation-yautja-v180-bible.md). Date : 30 novembre 2026.
> Code : `app/game/hunterAssembliesV188.ts` (pur, sans rendu) + `tests/hunter-assemblies-v188.test.mjs`.
> Statut : données, règles et validation livrées ; **aucun sprite**. Chaque sous-pièce suit le contrat de vues V187 (une sous-pièce = une « pièce » au sens V187, avec ses vues, calques et masque de zones).

### Avenant du 11 décembre 2026 — plasmacasters

Le statut et les propositions ci-dessous décrivent le lot du **30 novembre 2026**.
Le chantier [Plasmacasters V1](plasmacasters-articulation-v1.md), porté par la
[PR 330](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/330), raccorde
depuis les modèles existants, la fixation d'épaule, les pigments, la sauvegarde,
les articulations disponibles et la bouche du tir à l'atelier et à la chasse.
La note historique du §10 ne doit donc pas être lue comme l'état actuel de ce
raccordement. Le choix de segments interchangeables entre modèles reste ouvert.

Les quantités et animations du §2 restent un **contrat de production** : elles ne
prouvent pas que chaque modèle dispose déjà de ces sprites, de toutes ses vues ou
d'une glissière de recul. Boar conserve son image monobloc ; Wolf V1 est une seule
instance, sans double montage autonome ni conversion animée en pistolet. Les
états artistiques historiques du classeur ne sont pas clos par les tests.

La reprise **V2** ajoute ensuite deux instances Wolf, un tir alterné ou une salve,
et leur chauffe/récupération séparées. Elle réutilise le dessin latéral courant :
vues inverses, conversion en pistolet et recul mécanique Wolf restent ouverts.

Voir la [réconciliation datée V2](plasmacasters-articulation-v2.md) et l'onglet
`Plasmacasters_20261211` du [catalogue de production](production/Yautja_PHG_Personnalisation_Audit_Production_V138.xlsx)
pour les identifiants, preuves et travaux ouverts. La fidélité artistique 1:1
reste soumise à comparaison et validation humaine.

## 1. Recheck : le contenu PHG est-il entièrement intégré ?

Recoupement du 30/11/2026 entre les registres du dépôt (V177 `phgCustomizationReferencesV177.ts`, V141 `phgOfficialCosmeticsV141.json`, inventaire V181–V186) et les sources officielles en ligne (page DLC Steam / SteamDB, site IllFonic).

| Domaine | État dans le dépôt | Verdict |
|---|---|---|
| **Prédateurs DLC** | Les 17 DLC Prédateur listés par Steam (Samurai, City Hunter, Viking, Valkyrie, Cleopatra, Exiled, Wolf, Emissary, Bionic, Feral, Gladiator, Anubis, Exalted, Witch, Oni, Jotun, Father) sont tous dans les 34 références V177, avec les classes de base H/F et les autres personnages. | **Couvert** (références ; corps non dessinés) |
| Packs « Hunting Party Bundle » 1, 2, 3 | Le registre V177 cite une source « hunting3 » (Scar, Celtic, Chopper) ; le contenu exact des packs 1 et 2 n'est pas recoupé. | **À vérifier** |
| **Trophées portés** | 6 trophées PHG : Massacre Machete, Russian Pernach, Lorena's Amorcito, Prehistoric Mace, Prehistoric Knife, Alien Hunter's Trophy + 12 trophées NECA/films (crânes et colonnes, colliers…). | **Partiel** |
| Trophées animaux PHG | Catégorie de personnalisation signalée par des joueurs (déblocage par Field Locker) ; aucune entrée dans le registre. | **Manquant** — liste à relever en jeu |
| Trophées de mise à mort (crâne + colonne sur l'équipe adverse) | Système de trophées de chasse existant côté gameplay ; pas encore de lien vers l'affichage porté. | **Manquant** — relier au §7 (râtelier, ceinture, masque) |
| Teintes d'armure | 5 teintes nommées (Requiem, Nova, Paroxysm, Tyrant, Warlord). Les DLC Samurai et City Hunter annoncent **16 teintes d'armure chacun** (site IllFonic). | **Très partiel** — relever les teintes par DLC |
| Teintes d'arme | Aucune ; le DLC City Hunter annonce 9 teintes d'arme. | **Manquant** |
| Teintes de masque, motifs et teintes de peau, warpaints, predlocks | 9 teintes de masque, 8 motifs + 9 teintes de peau, 9 warpaints/cicatrices, 9 predlocks PHG. | **Partiel** (noms recoupés, pas d'UV) |
| Armes DLC | Katana, Classic Combistick, Wrist Launcher, Battle Axe, Norse Hammer, skin Smart Disc, Hook, Chain Whip, Eye of Ra, Yautja Sword, Dual Swords, Drone, Crossbolt Gun/Arrow, Feral Spear, bouclier Feral, Shock Gauntlet. | **Couvert pour les DLC recensés** |
| Arsenal de base du Prédateur (plasmacaster, wristblades, combistick, smart disc, lances, etc.) | Présent dans le jeu sous des formes propres ; pas de fiche PHG par arme de base dans l'inventaire. | **À recouper** arme par arme avant ajout |

**Conclusion :** les personnages PHG sont tous référencés, mais le contenu cosmétique ne l'est pas : il manque surtout les **teintes d'armure et d'arme par DLC**, les **trophées animaux** et le **lien trophées de chasse → trophées portés**. Ces lignes sont ajoutées au classeur (onglet `V188_Recheck_PHG`) avec le statut « à relever ». Aucun nom n'a été inventé : ce qui n'a pas de source reste « à vérifier ».

## 2. Plasmacaster en sous-pièces

| Sous-pièce | Nombre | Os du rig (`hunterRig.ts`) | Rôle |
|---|---|---|---|
| **Socle** (épaulière de montage) | 1 | `casterShoulderMount` | Fixé à l'épaule, côté anatomique au choix (gauche/droite) |
| **Articulations** | 1 à 3 | `casterUpperArm`, `casterLowerArm`, `casterYoke` | Bras, coude, joug ; chaque articulation interchangeable et animée (visée, repli) |
| **Canon** | 1 à 4 segments | `casterCannon`, `casterBarrel`, `casterMuzzle` | Corps, fût, bouche, carénage optionnel ; chaque segment interchangeable |

- Couleurs indépendantes : socle, articulations, canon, énergie (charge / tir).
- Un canon à 4 segments réutilise l'os `casterBarrel` pour le carénage (pas de nouvel os tant que le rig n'est pas étendu).
- Animations : déploiement (articulations une par une), visée, recul (le canon recule sur son os, le socle reste fixe), repli. Règle V180 inchangée : canon et support restent mécaniquement raccordés.

## 3. Tri-laser coloré

- Une **couleur commune** pour les trois points, **surchargeable point par point**, et une intensité (0,2 à 1, purement visuelle).
- Rendu dans le calque `fx` (canal émissif V187) ; visible en `SR/SL/F/F34*` et en gros plan visage.
- Aucune accroche du masque ne doit masquer le laser (§5).

## 4. Wristblades : boîtier + lames

- **Boîtier** (base fixe sur l'avant-bras, côté anatomique) + **1 à 4 lames** indépendantes.
- Chaque lame a sa propre sous-pièce et sa propre animation : `retracted → extending → extended → retracting`, avec un **décalage par lame** (déploiement échelonné).
- Un seul ensemble par côté ; gauche et droite peuvent être équipés simultanément (ex. Ahab 2 ou 3 lames).
- Couleurs : boîtier, lame, tranchant.

## 5. Biomask : accroches conditionnelles

- **7 points d'accroche** : front, crête, joue G/D, menton, tempe G/D. **4 accroches max**, une par point.
- Types : mâchoires, os, crânes, cornes, défenses, dents, plumes, plaques.
- **Conditions d'accès** liées aux systèmes du jeu : trophée d'une espèce (ex. mâchoire de Xénomorphe après 1 Xénomorphe), nombre total de trophées, rang minimal, appartenance à un clan, épreuve réussie.
- Une accroche qui masquerait le tri-laser ou la visière est refusée.
- Chaque accroche a sa couleur (os, patine) ; elle suit le contrat de vues V187 de la famille *biomask*.
- Au chargement, une accroche devenue verrouillée est retirée sans erreur.

## 6. Backpack ouvrable et matériel intérieur

- Modèles : aucun, sac de terrain, sac de survie, râtelier à trophées (non ouvrable), support de caster (compartiment d'énergie).
- États **fermé / ouvert** ; ouvert, l'intérieur et son matériel sont visibles (vues `B`, `B34*`, gros plan dos).
- Compartiments avec **capacité** et **types acceptés** (medicomp, lance-filet, piège, mine, outil, cellule, injecteur, bobine de câble, petit trophée). Chaque objet est une pièce indépendante.
- Couleurs : coque, rabat, sangles, intérieur.

## 7. Ceinture et équipement porté

- Points de fixation : avant, hanche G/D, dos, cuisse G/D ; **2 objets max par point**.
- Objets : medicomp, smart disc, combistick replié, lance-filet, poche, petit trophée, crâne-trophée, couteau, cellule, injecteur, piège, mine. Chaque type n'accepte que des points plausibles (ex. combistick : hanches ou dos).
- Couleurs : sangle, boucle, pagne avant, pagne arrière, et une couleur par objet.

## 8. Dreads : couleur des mèches et des ornements

- Couleur des **mèches**, couleur des **pointes** (optionnelle, dégradé), couleur **commune des ornements**, et **surcharge par ornement**.
- S'ajoute aux 8 styles et 7 attaches existants (V63) et aux ornements V180.

## 9. Autres raffinements retenus

- Gauntlet : capot, boîtier et afficheur déjà séparés (V146) ; l'ouverture du capot suit le même principe de sous-pièce animée.
- Cape et pagne avant/arrière : couleurs indépendantes (ceinture §7).
- Les sous-pièces ne modifient ni hitbox, ni portée, ni dégâts (règle V180 §8).

## 10. Sauvegarde

Champ optionnel proposé : `appearance.assembliesV188`, normalisé par `normalizeAssembliesV188` (valeurs invalides retirées, backpack ramené à « fermé » s'il est incohérent, accroches verrouillées retirées). Le branchement dans `save.ts` / `types.ts` est la prochaine étape ; il n'est pas fait dans ce lot.

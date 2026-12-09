# Predator: Badlands — références et limites de fidélité

Date de recherche : **9 décembre 2026**. Ce registre relie les 26 demandes au Codex et aux sources observées. Les concepts, photos de fabrication et plans VFX sont distingués. Une source confirme un détail précis ; elle ne valide pas automatiquement sa reconstruction ni la totalité d’une entrée.

## Fichiers livrés

- `dlc/predator-badlands/runtime/codex-data.js` : `globalThis.BADLANDS_CODEX`, 15 sources et 26 entrées avec provenance, état artistique et état du gameplay.
- `dlc/predator-badlands/runtime/new-sprites.json` : **six sprites** créés ou édités individuellement avec Imagegen intégré, prompts, dimensions, empreintes SHA-256, résultats d’inspection et exports WebP.
- `dlc/predator-badlands/runtime/new-backdrops.json` : **quatre décors** générés et référencés.
- `public/game/badlands-codex-20261209/` : les **dix assets nouveaux** de ce lot. Les images officielles ont servi de références et ne sont pas distribuées comme assets du joueur.
- La galerie du Codex expose **100 illustrations** : 76 entrées de l’atlas historique, 18 du supplément et les six nouveaux sprites. Les quatre nouveaux décors sont comptés séparément dans le lot de dix assets.

## Corrections factuelles à préserver

- Les statues sont **Amengi**, selon [Dan Trachtenberg dans son AMA](https://www.reddit.com/r/movies/comments/1op4y4q/hey_rmovies_dan_trachtenberg_here_my_new_film/) et son [entretien AVPGalaxy](https://www.avpgalaxy.net/website/interviews/dan-trachtenberg-2/). Elles ne doivent pas être nommées statues yautja.
- [The Yard](https://theyard-vfx.com/2026/04/15/designing-environments-predator-badlands/) décrit un littoral aride et une grotte de cristaux ambre sombre partiellement translucides. Le parcours et la variante The PIT sont des adaptations.
- [Wētā](https://www.wetaworkshop.com/projects/predator-badlands) montre une épée métallique à charnière et un concept à tranchant rouge. Le prop fermé n’est pas un simple poignard ni une lame entièrement faite de lumière.
- Le concept de bouclier inspecté chez Wētā est **bleu**. La couleur rouge demandée doit rester une adaptation tant qu’un plan final ne l’a pas confirmée.
- Les créatures publiées par [The Yard](https://theyard-vfx.com/2026/04/01/creatures-take-the-lead-in-predator-badlands/) sont des **concepts**. Le nombre final d’yeux du lézard, les détails des appendices et la silhouette du prédateur intermédiaire restent à confirmer.
- Le serpent vivant est une **création originale du jeu**. La référence VFX confirme un squelette allongé, pas l’espèce vivante reconstruite.
- Les intérieurs de [Benjamin Last](https://www.benjaminlast.com/work/predator-badlands) sont des concepts précoces. Leur géométrie n’est pas certifiée identique au montage final.

## Entrées du Codex et provenance

Les états ci-dessous reprennent les métadonnées du Codex dans leur périmètre décrit. Ils ne constituent pas une approbation artistique ni une certification de fidélité au film. L’inventaire expert `BADLANDS_PRODUCTION_20261209.json` conserve une appréciation plus large de la production : **16 demandes implémentées, 7 partielles et 3 documentaires**. Ces catégories incluent les limites d’animation et d’interaction et ne doivent pas être confondues avec les seuls états gameplay du Codex.

| ID | Demande | Provenance | État visuel | Sources |
|---|---|---|---|---|
| `codex_yautja` | Codex yautja | Adaptation du jeu | Sans objet | `codex-secondary` |
| `yautja_prime` | Yautja Prime | Référence confirmée | Référence visuelle inspectée | `yard-environments`, `director-lore` |
| `coastal_badlands` | Littoral aride de Yautja Prime | Référence confirmée | Image générée, revue artistique en attente | `yard-environments`, `yard-film` |
| `food_chain` | Insecte → prédateur intermédiaire → lézard | Adaptation du jeu | Images partielles générées, revue en attente | `yard-creatures`, `yard-film`, `sdcc-eyewitness` |
| `skiff` | Skiff / hoverbike de surface | Référence à compléter | Référence manquante | `yard-environments`, `karl-lindberg-hover` |
| `serpent_skeleton` | Squelette côtier allongé | Référence confirmée | Image générée, revue artistique en attente | `yard-film`, `yard-environments` |
| `living_serpent` | Serpent côtier vivant | Création originale | Image générée, revue artistique en attente | `yard-film` |
| `entrance_statues` | Deux statues monumentales Amengi | Référence confirmée | Image générée, revue artistique en attente | `director-amengi`, `director-lore`, `yard-environments` |
| `grapple` | Grappin énergétique | Adaptation du jeu | Référence visuelle inspectée | `weta-weapons` |
| `tunic` | Tunique noire modulaire | Adaptation du jeu | Image générée, revue artistique en attente | `yard-creatures`, `hottoys-dek`, `weta-project` |
| `plasma_sword` | Épée repliable et tranchant rouge | Référence confirmée | Image générée, revue artistique en attente | `weta-project`, `weta-weapons`, `hottoys-dek` |
| `nearby_planet` | Astre proche dans le ciel | Référence à compléter | Référence manquante |  |
| `cave` | Grotte de cristaux ambrés | Référence confirmée | Image générée, revue artistique en attente | `yard-environments`, `yard-film` |
| `pit_cave` | The PIT — arène de cristaux | Adaptation du jeu | Image générée, revue artistique en attente | `yard-environments` |
| `biomask_triangle` | Biomask — détection triangulaire | Adaptation du jeu | Référence partielle | `weta-project` |
| `dreadlocks` | Dreadlocks — mouvement et inertie | Adaptation du jeu | Référence partielle | `hottoys-dek` |
| `wrist_release` | Wristblade — détachement et recharge | Adaptation du jeu | Référence partielle | `weta-weapons` |
| `wrist_launch` | Wristblade — lancer et récupération | Adaptation du jeu | Référence partielle | `weta-weapons` |
| `trophy_room` | Vaisseau — salle des trophées | Adaptation du jeu | Image générée, revue artistique en attente | `benjamin-last-ship` |
| `dangerous_toy` | Jouet dangereux — épreuve de jeune chasseur | Adaptation du jeu | Référence partielle | `sdcc-eyewitness` |
| `cockpit` | Cockpit holographique | Adaptation du jeu | Image générée, revue artistique en attente | `benjamin-last-ship`, `benjamin-last-cockpit` |
| `prey_hologram` | Sélection holographique de proie | Adaptation du jeu | Référence partielle | `sdcc-eyewitness`, `benjamin-last-cockpit` |
| `dek_ritual_intro` | The PIT — accueil rituel de Dek | Référence à compléter | Référence manquante |  |
| `triangle_trap` | Piège énergétique triangulaire | Adaptation du jeu | Référence partielle | `weta-weapons`, `set-visit` |
| `energy_shield` | Bouclier énergétique de bras | Adaptation du jeu | Référence partielle | `weta-weapons`, `weta-project` |
| `ship_events` | Annonces et événements du vaisseau | Création originale | Sans objet |  |

## Sprites générés et inspectés

Les six sprites portent `generated-review-pending`. Les contrôles techniques constatent une vraie transparence, une silhouette non vide et aucun pixel de bord supérieur au seuil alpha 16. Ils ne valent pas revue artistique humaine. Le cadrage, le détourage et la lisibilité à taille réelle restent soumis au contrôle navigateur final et à la revue artistique.

| Sprite | Fichier PNG | Dimensions | Taille | Provenance |
|---|---|---|---:|---|
| `folded_sword` | `public/game/badlands-codex-20261209/folded-sword.png` | 2172 × 724 | 1782826 octets | adaptation |
| `prime_serpent` | `public/game/badlands-codex-20261209/prime-serpent.png` | 2172 × 724 | 1237097 octets | original |
| `prime_beetle` | `public/game/badlands-codex-20261209/prime-beetle.png` | 1361 × 1156 | 1675327 octets | adaptation |
| `prime_lizard` | `public/game/badlands-codex-20261209/prime-lizard.png` | 2172 × 724 | 1402045 octets | adaptation |
| `tunic` | `public/game/badlands-codex-20261209/tunic.png` | 1086 × 1448 | 1830887 octets | adaptation |
| `dek_unarmed` | `public/game/badlands-codex-20261209/dek-unarmed.png` | 1024 × 1536 | 1810090 octets | adaptation |

### Base de Dek sans arme incrustée

Le sprite historique `dek` contenait une longue épée rouge ouverte dans la main. Cette arme peinte contredisait le mode replié et le changement d’équipement. `dek_unarmed` est une édition Imagegen localisée de cet asset du projet : épée, poignée et lueur rouge retirées, main vide détendue. La pose et le costume restent visuellement cohérents avec la base, sans prétention de conservation pixel par pixel.

- Source historique : `public/game/imports/v85/library/621ddd9dddd6d385d0beaf2c01398a10088297ee57a319024007f1a46b72e469.png`, empreinte `621ddd9dddd6d385d0beaf2c01398a10088297ee57a319024007f1a46b72e469`.
- PNG édité : empreinte `520dd1106f6308fa281f6a20229d7c6223a6237c6f6113c31287b7da15fbfd90` ; cadrage `frameRect: [336, 21, 481, 1457]`.
- Transparence confirmée : alpha nul aux points échantillonnés hors silhouette ; aucun rectangle opaque. Les RGB bruns visibles dans certains aperçus sont sous alpha nul aux points contrôlés.
- Export WebP : cadrage mis à l’échelle `[224, 14, 321, 972]`, utilisé par le build pour ancrer les pieds sans les marges du PNG.
- Les rôles utilisent cette base pour l’expédition et Dek initial. Les variantes historiques organique, finale, avec Thia et en vol conservent leurs branches propres.

### Exports utilisés par le runtime

Les PNG sources sont conservés ; le joueur autonome embarque les exports WebP déclarés dans le manifest. Les empreintes détaillées figurent dans les manifests et dans l’inventaire de production.

| Sprite | Export | Dimensions | Taille |
|---|---|---|---:|
| `folded_sword` | `dlc/predator-badlands/runtime/sprite-sheets/folded_sword.webp` | 1024 × 341 | 89888 octets |
| `prime_serpent` | `dlc/predator-badlands/runtime/sprite-sheets/prime_serpent.webp` | 1024 × 341 | 71298 octets |
| `prime_beetle` | `dlc/predator-badlands/runtime/sprite-sheets/prime_beetle.webp` | 1024 × 870 | 214600 octets |
| `prime_lizard` | `dlc/predator-badlands/runtime/sprite-sheets/prime_lizard.webp` | 1024 × 341 | 82934 octets |
| `tunic` | `dlc/predator-badlands/runtime/sprite-sheets/tunic.webp` | 768 × 1024 | 178038 octets |
| `dek_unarmed` | `dlc/predator-badlands/runtime/sprite-sheets/dek_unarmed.webp` | 683 × 1024 | 104872 octets |

### Quatre décors

| Décor | PNG source | Dimensions | État |
|---|---|---|---|
| `prime-coast` | `public/game/badlands-codex-20261209/prime-coast.png` | 1672 × 941 | `generated-review-pending` |
| `kwei-cockpit` | `public/game/badlands-codex-20261209/kwei-cockpit.png` | 1672 × 941 | `generated-review-pending` |
| `amber-cave` | `public/game/badlands-codex-20261209/amber-cave.png` | 1672 × 941 | `generated-review-pending` |
| `kwei-trophy-room` | `public/game/badlands-codex-20261209/kwei-trophy-room.png` | 1672 × 941 | `generated-review-pending` |

**Non généré :** scorpion. Le prédateur intermédiaire n’a pas de silhouette suffisamment observable dans les fichiers retenus. La tunique a été ajoutée après inspection d’une vue complète Hot Toys et du double numérique The Yard ; seules les parties masquées et la construction modulaire restent interprétées.

### Corrections d’intégration relues

- Épée repliée orientée à la hanche ; arme déployée inclinée et lueur rouge appliquée au prop, sans segment rouge indépendant décalé.
- Arc et combistick sélectionnés visibles dans la couche d’équipement lorsque le bouclier est inactif.
- Nouvelle tentative : conservation de la proie choisie et de l’option de tunique.
- Serpent : texte corrigé en « assaut » et gabarit de rendu dédié de hauteur 140 / largeur maximale 360. Les deux suivis sont marqués résolus dans le JSON de production.

## Points à compléter avant toute affirmation 1:1

- Captures finales du skiff entier, de l’astre proche et de l’accueil rituel de Dek.
- Séquence complète de la chaîne de prédation et anatomie finale de ses trois créatures.
- Capture du HUD biomask, du piège triangulaire et du bouclier rouge.
- Vue arrière et mouvement de la tunique ; la vue complète de face est désormais documentée.
- Comparaison des concepts cockpit/trophées avec les plans finaux.
- Vérification en jeu du port de l’épée au repos, des animations, du détourage et des VFX.
- Validation humaine des éléments générés ; aucun de ces sprites ne porte le statut `validated`.

## Sources

### `weta-project` — Predator: Badlands — Wētā Workshop

[Predator: Badlands — Wētā Workshop](https://www.wetaworkshop.com/projects/predator-badlands) — primary-production.

- Physical sword folded and extended; red energy edge concept
- Armor, black knitted tunic, biomask, shuriken and combistick reference photos
- Shield concept is blue; do not identify it as the final red effect

### `weta-weapons` — Predator: Badlands — Yautja Weapons

[Predator: Badlands — Yautja Weapons](https://wetaworkshopdesignstudio.artstation.com/projects/rlxRPa) — primary-design-studio.

- Grappling Cannon, Gauntlet, Wristblade, Shield, Sword, Combistick, Bow, Shuriken, Net Ball and Plasmacaster labels
- Copper-tone metals, bone, filigree and Yautja inscriptions
- Technology belongs to the most advanced, far-future film iteration; no exact story year established

### `yard-environments` — Designing Yautja Prime in Predator Badlands

[Designing Yautja Prime in Predator Badlands](https://theyard-vfx.com/2026/04/15/designing-environments-predator-badlands/) — primary-vfx-studio.

- Arid homeworld with salt, limestone, inclined fractured rock, beaches and cliffs
- Monumental entrance statues and hoverbike shots
- Cave: translucent dark amber crystals, cathedral scale, horizontal light opening

### `yard-film` — PREDATOR: Badlands — The Yard

[PREDATOR: Badlands — The Yard](https://theyard-vfx.com/title-item/predator-badlands/) — primary-vfx-studio.

- Opening homeworld environments and three original creatures
- Crystal cave duel Dek/Kwei
- Final VFX comparisons and source-linked designs

### `yard-creatures` — Creatures take the lead in Predator: Badlands

[Creatures take the lead in Predator: Badlands](https://theyard-vfx.com/2026/04/01/creatures-take-the-lead-in-predator-badlands/) — primary-vfx-studio.

- Three original opening creatures, developed from concept through animation
- Creature concepts; do not assume every concept anatomical detail survived final production

### `director-amengi` — Dan Trachtenberg verified AMA

[Dan Trachtenberg verified AMA](https://www.reddit.com/r/movies/comments/1op4y4q/hey_rmovies_dan_trachtenberg_here_my_new_film/) — primary-director-ama.

- Director explicitly identifies opening ruined statues as Amengi, not Yautja

### `director-lore` — Dan Trachtenberg Interview — AVPGalaxy

[Dan Trachtenberg Interview — AVPGalaxy](https://www.avpgalaxy.net/website/interviews/dan-trachtenberg-2/) — primary-director-interview.

- Amengi statues
- Yautja Prime naming
- Nomadic clan buildings and nature integration; not a universal ban on cities

### `benjamin-last-ship` — Benjamin Last — Predator Badlands

[Benjamin Last — Predator Badlands](https://www.benjaminlast.com/work/predator-badlands) — primary-concept-artist.

- Early ship, trophy room and cockpit concepts; not final film geometry

### `benjamin-last-cockpit` — Yautja Cockpit Design

[Yautja Cockpit Design](https://blast.artstation.com/projects/eRBLJw) — primary-concept-artist.

- Early cockpit with pod-like holographic interfaces, no traditional screens; concept-stage symbiotic chair ideas

### `karl-lindberg-hover` — Njohrr Hoverbike Design

[Njohrr Hoverbike Design](https://karllindberg.artstation.com/projects/gRzveQ) — primary-concept-artist.

- Named artist design for Njohrr hoverbike; geometry not visually inspected during this audit

### `hottoys-dek` — Dek Sixth Scale — Sideshow / Hot Toys

[Dek Sixth Scale — Sideshow / Hot Toys](https://www.sideshow.com/collectibles/predator-dek-hot-toys-915076?var=9150762) — licensed-merchandise-primary.

- Black tunic
- Folded sword attaches at waist
- Folding bow at back, two wristblades, alternate dreadlocks

### `set-visit` — The Creatures, Weapons, and Unconventional Yautja Hero — set visit

[The Creatures, Weapons, and Unconventional Yautja Hero — set visit](https://bloody-disgusting.com/interviews/3907407/the-creatures-weapons-and-unconventional-yautja-hero-of-predator-badlands-set-visit/) — primary-interviews-in-press.

- Props master explains netball and laser bow
- Alec Gillis describes Squirt as organic explosive spray substitute for shoulder cannon
- Pre-release interview includes discarded details; do not import blind-in-one-eye without final-film verification

### `sdcc-eyewitness` — SDCC Badlands Hall H panel

[SDCC Badlands Hall H panel](https://www.avpgalaxy.net/predator-movies/predator-badlands/sdcc2025-hall-h-immersive-experience/) — eyewitness-footage-report.

- Toy kept as memento; lost tusk while saving Kwei
- Cockpit hologram of prey and planets
- Not proof that the toy is a standardized rite for every youngling

### `codex-secondary` — Yautja Codex — Known Entries

[Yautja Codex — Known Entries](https://www.avpcentral.com/yautja-codex) — secondary-lore-index.

- Badlands epigraph 0422/25 and Killer of Killers 0522/74
- Holographic prey catalogue is not explicitly identified as the Codex
- No confirmed meaning for numbering; no invented canonical entry numbers

### `official-press` — Disney UK press — Badlands trailer and stills

[Disney UK press — Badlands trailer and stills](https://press.disney.co.uk/news/ll-new-trailer-and-stills-for-20th-century-studios-action-thriller-predator-badlands-available-now) — primary-distributor.

- Official stills and trailer gateway

## Références visuelles inspectées

Ces liens servent à revoir les sources. Ils ne sont pas des assets distribués dans le jeu. Les empreintes des fichiers locaux et les notes détaillées sont conservées dans l’audit de recherche temporaire de cette session.

| Référence | Nature | Source | Taille consultée |
|---|---|---|---:|
| [coast-final-vfx.png](https://theyard-vfx.com/wp-content/uploads/2025/02/Env1-3.png) | final-vfx-comparison | `yard-film` | 396710 octets |
| [amengi-statues-concept.webp](https://theyard-vfx.com/wp-content/uploads/2026/04/TheYardArt_PredatorBadlands_BeachStatues_Concepts-2.webp) | concept | `yard-environments` | 97390 octets |
| [cave-amber-concept.webp](https://theyard-vfx.com/wp-content/uploads/2026/04/TheYardArt_PredatorBadlands_CaveConcept-2.webp) | concept | `yard-environments` | 63762 octets |
| [cave-final-vfx.webp](https://theyard-vfx.com/wp-content/uploads/2026/03/apres_01.webp) | final-vfx-comparison | `yard-film` | 27016 octets |
| [weta-1.webp](https://www.wetaworkshop.com/web/image/133194-786da094/1.webp) | physical-prop-photo | `weta-project` | 113672 octets |
| [weta-5.webp](https://www.wetaworkshop.com/web/image/133192-5be67ffb/5.webp) | concept | `weta-project` | 89436 octets |
| [weta-04a.webp](https://www.wetaworkshop.com/web/image/133196-b0892c85/04a.webp) | concept | `weta-project` | 148908 octets |
| [weta-costume-01.webp](https://www.wetaworkshop.com/web/image/133207-d341d828/01.webp) | physical-costume-photo | `weta-project` | 492894 octets |
| [kwei-cockpit-concept.jpg](https://images.squarespace-cdn.com/content/v1/5e0a7b4e001f2e07b12ba3fb/b745f632-e0aa-4d8e-90b3-1d271ff3ec13/102_Art_KweisShipINT_Cockpit_V043_WIP_240223.jpg) | early-concept | `benjamin-last-ship` | 365493 octets |
| [kwei-trophy-room-concept.jpg](https://images.squarespace-cdn.com/content/v1/5e0a7b4e001f2e07b12ba3fb/6a871c89-df51-4f29-b1e5-2088590de1da/240206_INT_TrophyRoom-KweisShip_v033_BLAST.jpg) | early-concept | `benjamin-last-ship` | 352365 octets |
| [hoverbike-environment-concept.webp](https://theyard-vfx.com/wp-content/uploads/2026/04/TheYardArt_PredatorBadlands_HoverbikeView_Concept-2.webp) | concept | `yard-environments` | 49426 octets |
| [creature-concepts-03.webp](https://theyard-vfx.com/wp-content/uploads/2026/04/Art_concepts_03.webp) | concept | `yard-creatures` | 227006 octets |
| [creature-lizard.webp](https://theyard-vfx.com/wp-content/uploads/2025/02/design_lezard.webp) | concept | `yard-film` | 99226 octets |
| [cave-amber-concept-4.webp](https://theyard-vfx.com/wp-content/uploads/2026/04/TheYardArt_PredatorBadlands_CaveConcept-4.webp) | concept | `yard-environments` | 66932 octets |

### Références complémentaires de tunique

- [Double numérique de Dek (The Yard)](https://theyard-vfx.com/wp-content/uploads/2026/04/Art_concepts_07.webp), galerie de créatures/doubles numériques : personnage de droite, vue complète de face, tunique courte noire sous armure.
- [Vue complète sous licence Hot Toys](https://www.sideshow.com/storage/product-images/915076/hot-toys-predator-dek-sixth-scale-figure-scale-691758902a692.jpg), [fiche produit officielle](https://www.sideshow.com/collectibles/predator-dek-hot-toys-915076) : silhouette sans manches, maille noire, pans courts. La production du sprite repose sur ces références inspectées, avec interprétation des zones occultées.
- [Vue trois-quarts avec arc et épée rangée](https://www.sideshow.com/storage/product-images/915076/hot-toys-predator-dek-sixth-scale-figure-gallery-691755d7a4c83.jpg) : épée repliée suspendue à la hanche droite, poignée vers le haut et lame vers le bas. Cette photo est marquée comme prototype de figurine ; elle complète les sources de fabrication et ne remplace pas un plan du film.

## Méthode et contrôles

Les fichiers AGENTS.md et GAMEDEV_AGENT_GUIDE.md ont été consultés. La récupération des guides amont épinglés create-game-assets / custom-engines a échoué ; les consignes locales et le skill Imagegen intégré ont été appliqués. La création et l’édition du contenu visuel utilisent Imagegen intégré. Les lectures de dimensions, alpha et empreintes ne constituent pas une retouche artistique. Pour `dek_unarmed`, les contrôles d’alpha ont été lus avec ImageMagick, sans retouche bitmap Python ni chromakey.

Les 26 identifiants du Codex sont uniques et les sources déclarées se résolvent. Le dernier inventaire recense six sprites, quatre décors et 100 illustrations de galerie. Les empreintes du snapshot de code ont été rafraîchies après les corrections d’intégration.

### Résultats communiqués par l’intégrateur

Ces comptages sont rapportés par root et n’ont pas été réexécutés par cet audit documentaire.

| Groupe | Contrôles réussis rapportés |
|---|---:|
| Hunt-kit | 101 |
| Rôles | 2 |
| Héritage / legacy | 88 |
| Natif ciblé | 13 |
| Physique native existante | 2 |

Le **contrôle navigateur final reste en attente** à cet état du registre. Les contrôles techniques ne constituent ni approbation artistique humaine ni certification de fidélité au film.

La page avpunknown.com/movies/predatorbadlands.htm et une image générique de moto 3dmgame ont été écartées : elles ne constituent pas une base fiable pour cette reconstitution.

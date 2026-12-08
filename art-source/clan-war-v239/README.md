# Art V239 — attaques, franchissements et proie

Lot créé le 4 décembre 2026 à partir du dépôt `a4c2465094c94d9a7f627a4132e1e8fd25a2a6cb`. Les fichiers sont prêts à intégrer ; cette note ne constitue ni une validation artistique humaine, ni une certification canonique, ni une preuve de déploiement.

## Livrables effectifs

| Groupe | Sources conservées | PNG runtime indépendants | Usage |
| --- | ---: | ---: | --- |
| U08, Duelliste des braises | 2 | 8 | Quatre phases par sens, `wrist-blade-strike` |
| U10, Portes-boucliers de forge | 2 | 8 | Quatre phases par sens, `shield-bash` |
| Objets de mission | 4 | 7 | Ancrages, plateforme, leviers et remparts |
| Proie de sous-bois originale | 2 | 8 | Quatre phases par sens, `ground-crossing` |
| **Total** | **10** | **31** | **41 fichiers PNG dans ce lot** |

Les sources représentent **14 050 743 octets** et le runtime **16 087 619 octets**, soit **30 138 362 octets** de PNG dans le dépôt. Les dix planches originales restent sous `art-source/clan-war-v239/` et ne sont pas comptées comme sprites runtime. Le registre cumulatif du jeu est produit séparément par l'intégration racine.

Les trois contrats consommables sont `app/game/data/clanWarUnitArtV239.json`, `clanWarMissionArtV239.json` et `clanWarFaunaArtV239.json`. Chaque frame dispose de son propre `src`, de ses dimensions, d'un rectangle local et d'un pivot. Les fichiers PNG sont sous `public/game/clan-war/v239/`.

## Identité, action et sources

Les attaques U08/U10 utilisent les deux profils de marche V236 comme références. Leur `identityFamily` reste `generated-v236`, tandis que leur provenance réelle est `generated-v239`. Les quatre phases sont anticipation, engagement, extension du coup et récupération. Les lames restent associées au bras droit d'U08 ; le bouclier reste associé au bras gauche d'U10. Aucune image n'a été retournée horizontalement. Les variations fines de cuirasse, notamment le recouvrement des épaulières d'U10 lors de la rotation du torse, restent une limite de la génération et demandent une revue artistique.

| Livrable | Sources fonctionnelles | Références visuelles |
| --- | --- | --- |
| U08 | `W3-U08:C13`, `I13`, `K13` | Marche V236, gauche et droite ; le choix des lames provient de ces images existantes |
| U10 | `W3-U10:C15`, `I15`, `K15` | Marche V236, gauche et droite ; le bouclier provient de ces images existantes |
| Ancrages et plateforme | `W3-RTS09:F14/I14/J14/L14`, `W3-MAP05:G10/K10` | Bois/racines du pont V238 et matériaux de mission existants |
| Leviers de quai | `W3-RTS13:E18/I18/L18`, `W3-MAP07:G12/J12` | Alliage sombre et bronze des objets V238 |
| Rempart intact/ouvert | `CW120-A-OR-001`, `CW120-A-OR-006` | Panneau de relais et verrou V238 |
| Proie | `W3-RTS09:I14`, `W3-MAP05:I10` | Nouvelle création originale ; la seconde vue utilise la première comme référence d'identité |

La Bible décrit un événement de proie au sol, sans préciser d'espèce. Le quadrupède brun de ce lot est donc une **adaptation originale non nommée**. Il n'ajoute pas une espèce canonique, une formation ou des renforts. Son anatomie détaillée, dont le nombre de doigts lisibles selon les poses, n'est pas une donnée de la Bible ni un modèle biologique certifié. La mission actuelle utilise le profil droit pendant la traversée réelle ; le profil gauche est disponible séparément en galerie.

Les propositions initiales U02/U04 ont été écartées avant génération : les références inspectées ne présentaient pas l'équipement permettant le geste offensif envisagé. Aucun essai U01 ou U15 n'a été relancé. Ce lot ne contient ni refus, ni source remplacée.

## Objets et échelle commune

| IDs | Changement visible | `referenceHeight` |
| --- | --- | ---: |
| `mission-canopy-anchor-intact`, `mission-canopy-anchor-cut` | Corde tendue / deux extrémités coupées et mécanisme libéré | 692 |
| `mission-canopy-platform` | Plancher continu avec bords de racines et accès dégagés | 709 |
| `mission-dock-lever-idle`, `mission-dock-lever-held` | Levier relevé / abaissé, témoin éteint / ambre | 823 |
| `assault-breastwork-intact`, `assault-breastwork-breached` | Paroi continue / passage central transparent jusqu'au sol | 479 |

Le levier abaissé mesure seulement 637 pixels de haut après découpe mais conserve la référence de 823 pixels du levier relevé. Le renderer peut ainsi garder la même échelle mécanique. Les hauteurs servent à la présentation ; les empreintes, niveaux de canopée, blocages, places de transport et possibilités de passage viennent du moteur.

Les objets déjà adaptés sont réutilisés sans copie : `mission-coastal-transport`, `mission-collapse-rubble`, `mission-lock-active/inactive`, `bridge`, `relay-active/disabled`. Aucun second bateau ou occupant décoratif n'est créé.

## Génération et traitement

Toutes les images proviennent de l'outil intégré **`image_gen.imagegen`**. Les trois fichiers `*-generation-prompts.json` conservent les prompts exacts, les références, le chemin du résultat, le SHA256 et l'état de chaque sortie. La copie de chaque original a été comparée au résultat de l'outil, puis vérifiée à nouveau au moment de l'extraction.

`extract-art.mjs` découpe uniquement des rectangles avec Sharp. Il ne redimensionne, ne repeint, ne recolore, ne retourne et ne remplace aucun alpha. Les séparations de cellules suivent une vallée vide de projection alpha plutôt que la grille nominale : cela conserve notamment l'extrémité des lames d'U08 qui dépasse légèrement la demi-planche théorique.

Le seuil **alpha >16** sert seulement à mesurer les silhouettes et les espaces entre elles. Une marge de huit pixels est ajoutée autour de ces limites. Les valeurs de tous les pixels contenus dans chaque rectangle restent strictement celles de l'original, y compris les franges de très faible opacité.

Pour les cycles, le pivot horizontal est commun aux cellules nominales et le sol utilise la médiane des pieds opaques du groupe de quatre poses. La hauteur de référence est la médiane de leurs silhouettes mesurées : U08 droite/gauche 545/549 ; U10 droite/gauche 550/537 ; proie droite/gauche 302/298. Ces pivots sont des ancrages de présentation, pas des volumes de collision. Un léger mouvement de pieds ou de volume peut subsister et doit être apprécié en jeu.

## Contrôles effectués

Commande d'extraction : `node art-source/clan-war-v239/extract-art.mjs`.

Commande de test : `node --test tests/clan-war-art-actions-v239.test.mjs` — **4 tests réussis, 0 échec** au moment de la clôture de ce lot.

- 31 fichiers runtime distincts et 31 empreintes RGBA distinctes ; 10 originaux séparés.
- **0 échantillon RGBA différent** entre chaque PNG et son rectangle source.
- Alpha réel sur toutes les sources et découpes ; alpha maximal aux bords des découpes **2/255**.
- Avec le critère rouge saturé `R>200, G<45, B<45`, alpha maximal **3/255** dans les PNG runtime ; aucun pixel de ce critère au-dessus de 16.
- Résolution des quatre bindings U08/U10, sémantique du reçu de combat correcte, famille V236 conservée, marche V236 toujours disponible. Une sémantique incompatible produit une pose fixe.
- Sept objets enregistrés, échelle partagée par paire, absence de pixels significatifs au centre du passage du rempart ouvert.
- Deux séquences de faune enregistrées, quatre frames par sens, progression et bouclage vérifiés.
- SHA256, SHA Git des blobs, rectangles sources, pivots, mesures d'alpha et hashes des références dans `art-extraction-audit.json`.

Ces contrôles établissent une **fidélité pixel à pixel de la découpe**. Ils ne certifient pas une reproduction artistique 1:1, une anatomie parfaite, une animation approuvée humainement ou le rendu final à toutes les échelles. Les gestes de soutien, blessures, morts et autres attaques manquantes ne sont pas couverts par ce lot.

## Guides consultés

Instructions locales `AGENTS.md`, `docs/yautja-visual-fidelity-rule.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, skill `imagegen` et documentation locale Next sur `public`.

Guide `gamedev-skills/awesome-gamedev-agent-skills`, révision épinglée `19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`, récupéré via GitHub : `create-game-assets/SKILL.md`, `references/raster-pipeline.md` et `references/provenance.md`. Les pratiques retenues sont l'inspection des références, les lots cohérents, la séparation des états, les ancrages communs, la transparence vérifiée et la provenance explicite.

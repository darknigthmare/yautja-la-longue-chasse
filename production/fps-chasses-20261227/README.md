# La Longue Chasse · FPS fixe et mobile

Le [chapitre 27 de la bible](../../docs/MODE_FPS_YAUTJA.md#27-du-geste-à-la-mémoire) indique les six itinéraires, les neuf objectifs de garde, le nouveau relais du convoi et les conditions de lecture des marques.

| Au repos | Départ du coup | Retour de l’arme |
| --- | --- | --- |
| ![Fusil au repos](arsenal/classic-burner-repos.webp) | ![Impulsion du tir](arsenal/classic-burner-tir.webp) | ![Retour de la culasse](arsenal/classic-burner-retour.webp) |

| Commande au poignet | Lames déployées | Médicomp |
| --- | --- | --- |
| ![Quatre touches de charge](arsenal/classic-computer-action.webp) | ![Lames en garde](arsenal/avp-wristblades-action.webp) | ![Geste des deux mains](arsenal/feral-medicomp-action.webp) |

## 103 captures dans ce dossier

- [Arsenal](arsenal/) · 42 images. Le [contrôle de 72 vues](arsenal/controle.json) compare la matière au repos et en action dans les pixels sources. Il vérifie la répétabilité de la couche et son confinement aux pixels visibles. La chaleur et les instants de tir sont imposés pour la comparaison.
- [Prises](mains/README.md) · 21 images et 84 silhouettes contrôlées. Les griffes sont articulées pendant la transition et sur les mains libres séparées. La main intégrée dans chaque illustration complète conserve son dessin. L’arc de base reste pixellisé à fort agrandissement.
- [Adversaires](adversaires/) · 4 planches, de gauche à droite. Les réactions sont obtenues avec des positions et des événements préparés dans les moteurs de la campagne et des Îles.
- [Terrains](terrain/) · 9 décors isolés pour lire les appuis, les différents plans et la position des sorties. Les contrôles des occasions de jeu emploient les objectifs d’origine et leur état de progression.
- [Mémoires](memoires/) · 27 images. Le chasseur est placé près de la marque par le banc de test de la mission. Le scan, la lecture, les trois arrêts sur indice, le redémarrage du fragment et le retour à la chasse passent par les commandes du jeu. Les trois parcours sont rejoués dans Chromium sur ordinateur, avec mouvements réduits et en portrait tactile simulé.

![La proie s’approche du chasseur posté, menace, puis bondit](adversaires/fixe-approche-menace-bond.webp)

| Chemin de la forge | Galerie de glace | Souterrain des Îles |
| --- | --- | --- |
| ![Forge](terrain/forge.webp) | ![Givre](terrain/descente.webp) | ![Métro](terrain/metro.webp) |

| Premier porteur | Deuxième porteur | Troisième porteur |
| --- | --- | --- |
| ![Balise dans la cendre](memoires/indice3-bureau-1-mobile.jpg) | ![Tir depuis le pont](memoires/indice3-bureau-2-fixe.jpg) | ![Trois foyers](memoires/indice3-bureau-3-mobile.jpg) |

## Reproduire les contrôles

Base de travail `47193ff9`, tête de la PR #495 lors de la reprise du 27 décembre 2026. Node 24, dépendances du verrou npm et Chromium. Le fichier [tests.txt](tests.txt) recense les 87 fichiers retenus. Les 906 tests de cette sélection ont réussi sans omission. Les 42 fichiers TypeScript, TSX et JavaScript modifiés ou créés ont passé ESLint. Exécuter depuis la racine du dépôt.

```sh
dir=production/fps-chasses-20261227
node "$dir/gallery.mjs" Yautja-FPS-27.html
node scripts/measure-fps-contacts-20261227.mjs
node --experimental-strip-types --test --test-reporter=tap --test-concurrency=2 $(cat "$dir/tests.txt")
node scripts/qa-fps-arsenal-20261227.mjs
node scripts/qa-fps-fingers-20261227.mjs
node scripts/qa-fps-adversaires-20261227.mjs
node scripts/qa-fps-passages-20261227.mjs ./controle-passages
node scripts/qa-fps-mask-memory-20261222.mjs --fragments --save ./controle-memoires
```

La galerie HTML autonome regroupe 35 vues et vérifie leurs empreintes dans [checks.json](checks.json). Le nom du fichier de sortie doit être disponible. Les 35 sélections ont été vérifiées à 1 440 × 940 et 390 × 844. Les captures n’établissent ni une partie complète, ni une cadence d’affichage, ni un essai sur appareil physique ou sur l’application PC installée.

Les cinq références fournies par le joueur guident la composition. Les armes et les personnages reposent sur les ressources déjà présentes dans le jeu. Les finitions, les mouvements, les indices et la salle de purge sont des interprétations. La comparaison visuelle ne certifie pas une correspondance exacte avec chaque modèle d’origine.

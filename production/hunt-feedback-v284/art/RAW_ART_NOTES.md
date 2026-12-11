# V284 — Quatre trophées bruts générés

Date de production : 11 décembre 2026. Base du dépôt inspectée : `7f7c6b76bdf4554be04779d9360c9ca4f11fd86d`.

## État de production

Les quatre PNG ont été réellement générés avec l'outil intégré `image_gen.imagegen`, un appel distinct par objet, avec `transparent_background: true`. Chaque résultat a été copié à l'identique depuis le chemin de sortie de l'outil vers `public/game/assets/v284/hunt-trophy-art/`. Aucune retouche, suppression de fond, recoloration, découpe ou réduction de dimensions par script n'a été appliquée.

Les fichiers ont été inspectés avec `view_image`. Le contrôle technique utilise `sharp` pour lire les dimensions, l'empreinte SHA-256 et le canal alpha. Les points de prise ci-dessous sont des propositions d'intégration sur la matière visible. Ce dossier ne prouve pas encore leur placement en jeu, la continuité d'une animation ni une validation artistique humaine.

## Fichiers et affectation exacte

| PNG | Espèce | Partie et état | Dimensions | Prise proposée, pixels |
| --- | --- | --- | --- | --- |
| `raw-badblood-left-mandible.png` | `bad-blood-duelist` | `mandible`, `raw` | 1024 × 1536 | 520, 238 |
| `raw-xeno-drone-inner-jaw.png` | `xeno-drone` | `jaw`, `raw` | 1024 × 1536 | 496, 300 |
| `raw-weyland-synth-optic.png` | `weyland-synth` | `eye`, `raw` | 1199 × 1312 | 575, 436 |
| `raw-weyland-synth-secondary-coupler.png` | `weyland-synth` | `component`, `raw` | 1312 × 1199 | 626, 196 |

La mandibule de Bad Blood est un seul appendice inférieur gauche avec sa défense. La pièce xénomorphe est une mâchoire interne reliée à sa tige biomécanique, sans crâne ni mâchoire extérieure. L'optique Weyland est un module artificiel avec raccords courts et résidu blanc. Le coupleur est un bloc rectangulaire à connecteurs, distinct du noyau mnésique V18.

La main humaine nue initialement envisagée a été retirée avant toute génération : le catalogue permet la prise sur un marine sans préparation préalable et l'objet sauvegardé ne conserve pas l'état du gant. Aucun fichier de main nue n'a été produit dans ce lot.

## Références et provenance

Les planches exactes du Bad Blood duelliste, du drone xénomorphe et du synthétique Weyland ont été extraites avec `git show HEAD:<chemin>` puis ouvertes avec `view_image` avant les appels. Elles servent de références pour la variante, les matériaux et la palette. Le catalogue anatomique V282 établit les identifiants de parties ; il ne constitue pas un document anatomique de cinéma.

Les quatre images sont des adaptations originales de ces références du jeu. Les petites pièces internes ou cachées par la planche d'acteur nécessitent une interprétation graphique. Aucune fidélité canonique 1:1, identité de pixels avec une pièce source, nouvelle espèce admise ou nouvelle règle culturelle universelle n'est revendiquée.

- `references.json` : chemins source, rôles, dimensions et empreintes des références consultées.
- `raw-prompts.json` : texte intégral de chaque prompt final, références utilisées et correction du quatrième élément.
- `raw-generation-results.json` : chemins originaux retournés par l'outil, chemins de destination et absence de transformation.
- `raw-asset-measurements.json` : empreintes des PNG livrés, dimensions réelles, statistiques alpha, limites visibles, marges et alpha aux points de prise proposés.

Le guide local de développement et la fiche culturelle de relecture ont été consultés. L'ouverture de la référence distante épinglée `create-game-assets` a échoué ; ce lot ne lui attribue aucune validation.

## Contrôle de transparence et cadrage

Le seuil de mesure des limites visibles est `alpha >= 24`, comme les enregistrements de cellules source V282/V283. Les quatre images ont un canal alpha réel, des pixels visibles et aucun pixel au-dessus de ce seuil sur les bords. La proportion strictement transparente varie de 76,6121 % à 88,5805 %. La marge la plus courte mesurée est de 111 pixels ; les valeurs exactes sont conservées dans le JSON plutôt que déduites du cadrage demandé.

Les pixels de matière atteignent un alpha de 254 ou 255 suivant le résultat ; les quatre points proposés ont un alpha de 252 ou 253. Les couleurs RGB conservées derrière un alpha nul ne constituent pas un fond visible. Le résultat ne doit pas être aplati sur noir lors de l'intégration.

## Limites d'intégration

Ce lot ne modifie aucun module d'exécution. Il ne remplace pas automatiquement les fragments exacts déjà enregistrés de carcasses V283. Une correspondance doit rester limitée à l'espèce, la partie et l'état indiqués ; l'absence de sous-parties et le mode de gore réduit restent des décisions du système existant.

Les versions nettoyées de la mandibule et de la mâchoire interne sont produites séparément, à partir de ces PNG bruts, par le responsable du lot préparé. Leurs fichiers et leur revue ne sont pas inclus dans la présente attestation des quatre bruts.

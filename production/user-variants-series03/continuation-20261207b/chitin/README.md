# Chitine verte — nouvelle base corporelle

La nouvelle demande explicite a produit **une base adulte de créature fictive**, en un seul appel au générateur intégré. La silhouette complète est frontale, sans armure, arme ou dreadlock fixe, avec un pagne opaque permanent. Les refus précédents restent archivés ; cette réussite ne permet pas de déduire la cause de ces refus.

## Sources et sorties natives

Le prompt exact est dans `prompt.txt`. Les deux références fournies au générateur étaient l’original `source/3dd93bfd7fe59b6c532c3ba083d7aa5c.webp` et l’étude entière `generated/series03-green-chitin-warrior-equipped-20261207.png`. Leurs empreintes et le reçu de génération sont dans `generation-result.json`.

Le master `master.png` est une copie native exacte de `/workspace/scratch/301673352241/generated_images/exec-49909931-f134-4b64-b2d5-8b09458466ff.png`. La seconde copie native est `generated/series03-green-chitin-warrior-body-20261207b.png`. Les deux ont le SHA-256 `ec13f462900504c6fcf9bd04e948768ff96370bcd29719cb171026928892b4c7`.

L’alias `generated/series03-green-chitin-warrior-kit.png` est une copie exacte de l’ancienne étude équipée, SHA-256 `e5564fbc05f5455c1b58e639d70f55450a10ea848c9e320c74d410b21602ecd7`. Cet alias répond au chemin historique du compilateur ; il ne contient pas une deuxième silhouette corporelle. Le champ `bodyFile` du nouveau layout désigne explicitement la nouvelle base.

## Transparence et découpe

Le master mesure **1024 × 1536**, en RGBA, avec alpha natif **0–254**. Sa silhouette au seuil alpha >16 est entièrement dans le canevas : bbox `[28,11,996,1526]`, soit **968 × 1515**. Aucun pixel alpha >16 ne touche les quatre bords. L’image contient 545 840 pixels au-dessus de ce seuil et 65 170 pixels de résidu entre alpha 1 et 15.

`body-normalized-review.png` est une copie de revue issue du nettoyage déjà utilisé par le projet : alpha inférieur à 16 mis à zéro, alpha supérieur à 240 rendu opaque, puis recadrage de la bbox. Les couleurs utiles, proportions et textures ne sont ni repeintes ni déformées ; les fichiers natifs restent inchangés. Les mesures complètes sont dans `raster-report.json`.

Le script local `inspect-body.py` produit `segmentation-review.json` et `fifteen-segments-review.png`. Il utilise les masques historiques avec les pivots source mesurés et les caps de pixels opaques. Les **15 segments reconstituent exactement la base nettoyée**, avec erreur RGBA maximale **0** au repos. Les rectangles de chaque segment sont consignés dans les coordonnées de la bbox et du master natif.

## Tête et articulations

La grande plaque verte, la crête et les épines périphériques sont traitées comme l’anatomie de la tête. Les deux yeux jaunes et les mandibules restent sur `head`. Les crops `source-head-review.png` et `generated-head-review.png` permettent de comparer le visage d’origine et la reconstruction.

La revue initiale a révélé que le cap de cou générique de rayon 0.075 de la largeur reprenait le bas de la bouche dans `torso`. Le layout place maintenant le pivot de tête à `[0.5,0.207]` dans la bbox corporelle et limite ce cap à **0.025 de la largeur**, soit 24,2 pixels source. Le contrôle final retrouve **zéro pixel de la bouche recopié sur le torse** dans la région mesurée `[438,215,587,300]`. Les autres pivots et caps conservent leurs mesures explicites ou les rayons historiques.

Le large pagne permanent présente une limite : ses pans latéraux sont répartis sur les segments de cuisse par les masques historiques. La reconstruction exacte au repos ne certifie pas la continuité de ce vêtement pendant tous les mouvements. Les articulations et le raccord des équipements doivent être revus dans le jeu.

## Réutilisation des équipements et limites artistiques

Le layout `layouts/series03-green-chitin-warrior.json` exporte 15 segments corporels et référence la collection existante `series03-green-chitin-warrior-equipment`. Les **12 équipements hors `head-crown`** sont dans les défauts ; les trois modèles d’armes déjà produits restent associés par la collection. La coiffe reste une adaptation détachable dont le caractère canonique n’est pas établi ; son exclusion évite de doubler la plaque biologique. Aucune nouvelle copie d’équipement ou d’arme n’est créée par ce lot.

Les surfaces cachées dans la référence sont reconstruites. La base présente un visage plus symétrique, des dents et certains volumes différents ; les pieds et la pose suivent l’adaptation de travail. L’identité canonique de ce sujet n’est pas établie. Le statut reste **generated-unvalidated**, avec **fidélité 1:1 non certifiée**. Aucune nouvelle animation n’est revendiquée.

## Export réel — 7 décembre 2026

La compilation réelle a réussi avec `python scripts/build-user-variants-series03.py --only series03-green-chitin-warrior --no-aggregate`. Le compilé `compiled/series03-green-chitin-warrior.json` et les PNG publics dans `public/assets/user-variants/series03-green-chitin-warrior/` sont produits. Ce passage n’a modifié aucun catalogue partagé.

Le résultat comporte **15 pièces corporelles propres**, **12 équipements existants liés**, soit **27 pièces par défaut**, sans coiffe `head-crown`. Le champ propriétaire `weaponEntryIds` du corps reste vide parce que les trois armes appartiennent à la collection ; l’éditeur les retrouve dans les armes associées des équipements portés. Leurs identifiants et sauvegardes restent inchangés.

Le `full.png` réel a été inspecté : silhouette entière dans le canevas, yeux et bouche lisibles, plaque biologique présente, raccord des armures et échelles revus. La reconstruction corporelle RGBA vaut **0** et le contrôle sur le `torso.png` effectivement exporté retrouve **zéro pixel de bouche** dans la zone mesurée. `export-review.json` consigne le compilé, les empreintes, les bords transparents et les résultats de cette revue. Les limites artistiques et la réserve sur les mouvements du pagne restent applicables ; aucun test global en jeu n’est revendiqué par ce passage.

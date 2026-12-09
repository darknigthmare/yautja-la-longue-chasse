# Traversée libre V232 — dix stations régionales

Date de production : **4 décembre 2026**.

Ce lot ajoute dix sprites indépendants de lieux d’exploration, une silhouette propre à chacune des dix régions du monde natal. Il prolonge la direction artistique des éléments V231 : basalte, bronze usé, volumes anguleux, matériaux organiques et végétation propre au biome. Les constructions sont des créations du jeu.

## Fichiers et provenance

- `originals/` : les dix PNG retournés par l’outil intégré Imagegen, conservés à l’identique.
- `prompts.json` : les dix prompts complets effectivement soumis.
- `generation-receipt.json` : correspondance entre identifiant régional, fichier source et nom du résultat de génération.
- `catalogue.json` : dimensions, alpha réel, limites de contenu, pivots, tailles de rendu et empreintes SHA-256.
- `visual-review.json` : revue visuelle effectuée par l’assistant, avec ses limites.
- `contact-sheet.png` : montage d’inspection des dix sprites, sans retouche des illustrations.

Les PNG runtime et leurs encodages WebP se trouvent dans `public/game/homeworld/traversal-v232/`. Un sprite correspond à un fichier. Aucune découpe d’une planche composite n’est utilisée. Les WebP conservent la transparence et limitent le grand côté à 1 024 pixels.

| Identifiant | Lieu représenté |
| --- | --- |
| `cold-crown-waystation` | Bivouac de basalte enneigé, abri et brasero |
| `storm-chain-waystation` | Vigie des hauteurs avec trois paratonnerres |
| `leviathan-coast-waystation` | Balise côtière en os et bronze |
| `forbidden-reserve-waystation` | Poste de gardien et grille ancienne ouverte |
| `luminous-marshes-waystation` | Halte sur racines, cache sèche et champignons lumineux |
| `pillar-jungle-waystation` | Abri de chasse bas, amarré à un arbre et ses racines |
| `glass-desert-waystation` | Abri de roche vitrifiée avec voile de chasse |
| `thermal-caves-waystation` | Source géothermale, conduites et valve |
| `ash-marches-waystation` | Petite forge de terrain avec braises et soufflet |
| `first-city-ruins-waystation` | Archive sculptée sur un socle ancien |

## Contrat de présentation

Les éléments sont des poses fixes en vue orthographique oblique. Le sol de la scène emploie une projection verticale de 0,8 ; la structure elle-même reste verticale. Le pivot de présentation est `[0.5, 0.83]`. La largeur conseillée est de 160 unités pour la balise côtière, la source, la forge et l’archive, et 180 unités pour les abris et vigies. Ce réglage vise une entrée compatible avec le chasseur haut de 68 unités ; sa vérification finale appartient au rendu de la scène.

Le contour transparent conserve le pied et les projections du sprite. Le feu, les braises, les lueurs, le feuillage et la vapeur inclus dans les PNG sont fixes. Aucun rig animé ou nouvelle séquence d’animation n’est déclaré par ce lot.

## Reconstruction et contrôle

Depuis la racine du dépôt :

```bash
node tools/build-homeworld-traversal-art-v232.mjs
```

La commande copie les sources PNG sans modification, génère les WebP et recalcule les inventaires. Elle refuse les fichiers sans pixels visibles, sans transparence réelle, avec des pixels opaques sur le bord ou dépassant la taille de rendu prévue. Les empreintes séparent l’original, son encodage runtime et le texte du prompt.

## État artistique

Statut : **généré, encodé et vérifié techniquement**, avec inspection visuelle par l’assistant. Les dix stations sont des créations originales cohérentes avec la direction artistique du jeu. Elles ne constituent pas des lieux canoniques attestés par un film. Aucune certification de fidélité canonique 1:1, validation artistique humaine ou animation complète n’est revendiquée.

Les références V231 inspectées avant génération étaient `ancient-hunt-obelisk.png` et `thermal-vent.png`. Elles ont servi à décrire la direction artistique ; aucune de ces images n’a été modifiée.

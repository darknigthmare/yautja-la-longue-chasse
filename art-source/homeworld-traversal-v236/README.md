# V236 — Sites fonctionnels de la Traversée libre

Ce lot contient **30 sprites indépendants** : un poste d’observation (`vista`), un coffre de ravitaillement (`cache`) et un mémorial (`archive`) pour chacune des dix régions. Ils donnent une silhouette propre aux trois fonctions des sites. Les dix campements conservent leurs stations V232.

Les objets sont des créations originales pour le jeu, inspirées de la direction artistique Yautja déjà présente dans le projet : basalte, bronze patiné, liens, trophées discrets et matières propres à chaque biome. Ils ne constituent pas une reproduction documentée de lieux canoniques.

## Inventaire et provenance

- `originals/<region>-<kind>.png` : 30 images RGBA finales, sauvegardées sans modification de pixels après la génération.
- `prompts.json` : les 30 prompts réellement utilisés pour les générations initiales.
- `generation-receipt.json` : provenance de chaque fichier et deux corrections de fond réalisées avec le même outil de génération, sur les coffres de la Couronne Froide et de la Chaîne des Orages.
- `catalogue.json` : dimensions, taille, empreintes SHA-256, bornes du sujet, mesures alpha, pivots et état de validation pour chaque paire PNG/WebP.
- `visual-review.json` : observations visuelles de l’assistant et limites de cette vérification.

Les 30 images ont été produites individuellement avec l’outil intégré OpenAI `image_gen`, avec `transparent_background: true`. Aucun atlas, collage, recadrage de planche ou dessin procédural ne remplace un objet. Les stations V232 de la Couronne Froide, de la Jungle des Piliers et des Ruines de la Première Cité ont été observées pour accorder les matériaux et la caméra ; elles n’ont pas été fournies comme images de référence aux générations initiales.

## Régions

| Identifiant | Région | Objets |
| --- | --- | --- |
| `cold-crown` | Couronne Froide | poste, coffre, mémorial |
| `storm-chain` | Chaîne des Orages | poste, coffre, mémorial |
| `leviathan-coast` | Côte des Léviathans | poste, coffre, mémorial |
| `forbidden-reserve` | Réserve Interdite | poste, coffre, mémorial |
| `luminous-marshes` | Marais Luminescents | poste, coffre, mémorial |
| `pillar-jungle` | Jungle des Piliers | poste, coffre, mémorial |
| `glass-desert` | Désert de Verre | poste, coffre, mémorial |
| `thermal-caves` | Grottes Thermiques | poste, coffre, mémorial |
| `ash-marches` | Marches de Cendre | poste, coffre, mémorial |
| `first-city-ruins` | Ruines de la Première Cité | poste, coffre, mémorial |

## Intégration dans le jeu

`app/game/data/homeworldTraversalSiteArtV236.json` associe chaque identifiant à son WebP sous `/game/homeworld/traversal-v236/`, à une largeur en unités du monde et à un pivot normalisé. Les valeurs initiales sont de 150 unités pour les postes, 112 pour les coffres et 140 pour les mémoriaux, avec un pivot vertical de 0,9. Ce sont des réglages de présentation ; les coordonnées, zones d’interaction et règles de progression V232 restent définies dans leur système existant.

Le sélecteur de `homeworldExplorationV232.ts` utilise `<region>-<kind>` pour ces trois fonctions et conserve `<region>-waystation` pour les campements. `homeworldTraversalRendererV231.ts` lit la taille et le pivot du manifeste compact. Les 30 images sont partagées par les 50 sites concernés : 20 postes, 20 coffres et 10 mémoriaux. Chaque biome conserve sa propre série de trois images.

Les objets sont des poses fixes. Ce lot ne comprend ni animation d’ouverture de coffre, ni séquence d’activation de poste, ni personnage.

## Reconstruction et contrôles

```bash
node tools/build-homeworld-traversal-art-v236.mjs
```

Le script préserve les PNG sources, mesure leur canal alpha et exporte uniquement les WebP de diffusion, avec un grand côté limité à 1 024 pixels, une qualité de 90 et un canal alpha conservé. Il écrit le catalogue source et sa copie publique `public/game/homeworld/traversal-v236/manifest.json`.

La génération livre des sources d’environ 1,57 mégapixel, avec leurs dimensions exactes dans le catalogue. **Ces fichiers ne sont pas des sources 4K.** Le contrôle technique exige un canal alpha réel, au moins 15 % de pixels entièrement transparents, un sujet visible et aucun pixel opaque sur les bords. Il n’efface ni ne redessine le fond par programmation.

## État de validation

L’état artistique reste **`generated-awaiting-human-review`**. Les images ont été examinées par l’assistant pour leur silhouette, la lisibilité de leur fonction, la caméra surélevée, les matériaux et l’absence de texte lisible ou de personnages. Les mesures de transparence et d’encodage sont reproductibles ; elles ne remplacent pas une validation humaine de direction artistique ou de fidélité canonique.

La validation en situation de jeu, notamment l’échelle relative aux acteurs, l’occlusion, les obstacles et la lisibilité des interactions, appartient aux vérifications de la version V236 et à ses captures de jeu. Aucun statut de conformité canonique 1:1 ni de validation humaine n’est attribué dans ce lot.

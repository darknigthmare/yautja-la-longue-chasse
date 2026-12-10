# Montures série 02 — composants séparés

> Ce rapport décrit les **15 exports fixes historiques**. La continuation qui ajoute les cycles de repos, marche et course ainsi que le cavalier modulaire possède son [rapport séparé](../../mount-animations-20261206/README.md). Les limites du présent export ne décrivent pas ce nouveau catalogue animé.

Les deux planches existantes sont maintenant exportées en **15 PNG transparents** :

| Source | Corps sans cavalier | Équipements | Vues montées complètes | Total |
| --- | ---: | ---: | ---: | ---: |
| Rhinocéros blindé | 1 | 5 | 1 | 7 |
| Monture biomécanique | 1 | 6 | 1 | 8 |
| Total | 2 | 11 | 2 | 15 |

Les deux vues montées sont des illustrations complètes, pas deux pièces d’équipement supplémentaires.

## Utilisation

Dans la personnalisation, choisir le cavalier concerné, puis **Étude de monture**.
Le choix **Élément de la monture** permet d’inspecter chaque PNG séparément.
**Revoir la planche** revient à l’étude d’ensemble ; le lien du PNG télécharge la ressource indépendante.
Cette inspection conserve l’apparence et les équipements du chasseur.

Les sorties sont dans `public/assets/user-variants/<identifiant>/mount-parts/`.
Le module `app/game/userHunterMountParts.ts` lit uniquement le catalogue séparé
`app/game/data/userHunterMountParts.json` ; aucune nouvelle identité de personnage n’est créée.

## Extraction et traçabilité

- Les coordonnées retenues sont dans `parts-layouts.json`.
- `parts-manifest.json` conserve les empreintes des planches et références originales, le rectangle,
  les polygones, le recadrage final, le pivot, les dimensions et l’empreinte de chaque sortie.
- Les figures biomécaniques utilisent des polygones passant dans les espaces transparents.
  Leurs deux queues séparées de la silhouette principale sont conservées.
- La planche du rhinocéros dessinait encore oreilles, museau et peau dans son bardage de tête.
  Ces pixels sont retirés par détourage. Leurs emprises restent transparentes ; aucune zone
  d’armure cachée n’a été inventée ou repeinte.
- L’extracteur existant nettoie les résidus alpha, isole les composants puis recadre sans redimensionnement.
  Les valeurs RGB de tous les pixels retenus sont vérifiées identiques à leur source.
- `parts-review.png` est une planche de contrôle réduite et légendée, destinée à la relecture.
  Les PNG livrés au runtime ne contiennent ni ces légendes ni son fond.

## Vérification

```bash
python scripts/export-user-mount-parts-series02.py --check
node --experimental-strip-types --test tests/user-hunter-mount-parts-series02.test.mjs
node scripts/qa-user-mount-parts-series02.mjs
```

Le contrôle Python compare les sorties à la réextraction et vérifie les empreintes des références.
Les tests vérifient également l’admission des données, l’absence de chevauchement entre les figures,
la conservation des queues et le retrait des pixels anatomiques du bardage.
Le script navigateur utilise le vrai composant de personnalisation et vérifie le choix des quinze PNG,
le retour à la planche, la reprise après une erreur de chargement, la largeur mobile et la conservation
de l’état du chasseur. Il écrit son résultat seulement après réussite de ces interactions.

Exécution du 6 décembre 2026 : **4 tests ciblés et 22 régressions variantes réussis** ;
**15 PNG choisis et décodés dans Chromium 158.0.8127.0**, retour à la planche et reprise après panne
réussis, aucune ressource manquante ni erreur JavaScript. Le rapport est dans `browser/report.json`.
Les trois captures desktop/mobile ont été inspectées ; les contours, les étriers et la queue sont visibles
sans élément voisin de la planche. La fidélité artistique garde le statut décrit ci-dessous.

## Limites conservées

Les planches gardent l’état `generated-unvalidated` ; cette extraction ne certifie pas la fidélité
artistique 1:1 à la référence. Les silhouettes équipées et nues ont des poses, échelles et perspectives
légèrement différentes. Les pivots sont des repères locaux aux images, pas des articulations validées
sur un rig monté. Cette livraison n’ajoute ni monture jouable, ni locomotion, ni équipement superposé
automatiquement sur les montures.

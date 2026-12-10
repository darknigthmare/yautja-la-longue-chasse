# Falmer — ouverture et fermeture portées

## Livraison

- Deux extrémités exactes : `falmer-covered.png` et `falmer-open.png`, conservées à l’octet près, avec leurs placements historiques.
- Six positions intermédiaires dessinées : huit images distinctes au total.
- Ouverture, fermeture, inversion en cours, boucle avec arrêt sur les extrémités, pause et avance manuelle.
- Inspection sur le véritable personnage modulaire et ses pièces actuelles, accompagnée d’un agrandissement du masque.
- Les boutons **Équiper l’état fermé/ouvert** sont les seuls à changer la pièce enregistrée. La lecture de l’animation reste locale à l’atelier.
- Le mouvement réduit fige la position ; l’inspection manuelle reste disponible. Chargement, erreur et reprise conservent la sélection.

L’animation est accessible dans la vue **Animation du Falmer** de la collection. Le contrat actuel des accessoires de cette collection exige une variante modulaire active ; aucun corps natif ni nouveau personnage n’est créé par cet atelier.

## Production et extraction

Les deux PNG historiques et la planche de références utilisateur de `series02-masks` ont été inspectés. Le skill **imagegen**, avec le générateur intégré, a fourni les positions intermédiaires. Les prompts exacts sont conservés dans `prompts/` et les deux sorties natives intactes dans `raw/`.

La première génération ouvrait ses deux dernières poses au-delà de l’ouverture d’origine. Elle est conservée comme essai rejeté. La deuxième corrige uniquement l’amplitude ; c’est la source des exports intégrés.

`scripts/export-falmer-mask-animation.py` extrait six cellules de 512 × 512 pixels et les translate par nombres entiers sur six canevas transparents de 576 × 576 pixels. **Aucun rééchantillonnage, aucune peinture et aucune modification de l’alpha source.** Chaque cellule entière est conservée et recomparée pixel par pixel. Le placement dans le rig utilise une échelle uniforme commune et le repère du sommet du masque. Les deux extrémités continuent à lire directement leurs PNG historiques.

Les huit images, leurs empreintes et leurs placements figurent dans `app/game/data/userFalmerMaskAnimation.json`. Les six nouveaux PNG se trouvent dans `public/assets/user-variants/series02-masks/animation/`.

## Intégration

`UserFalmerAnimationWorkbench` conserve le personnage sélectionné. Une prop temporaire `userMaskFrame` de `HunterRigPreview` change seulement l’image et le placement de la pièce `mask` dont l’identifiant correspond exactement. Le propriétaire, l’os de tête, la matrice, l’ordre de profondeur et l’identifiant d’équipement restent ceux du masque porté. Une pièce retirée ou un autre masque ne peuvent pas être remplacés par cette prop.

Le mécanisme ne déploie pas automatiquement une animation dans toutes les scènes du jeu. Les états fermé et ouvert restent les deux identités sauvegardables existantes ; les images intermédiaires appartiennent à l’inspection du mécanisme, sans nouvelles statistiques ni pièces de catalogue factices.

## Vérification

| Contrôle | Résultat |
| --- | --- |
| Export puis reproduction `--check` | 8 fichiers comparés, PASS |
| Tests ciblés | 5 tests, PASS |
| Navigateur réel | 10 contrôles, PASS ; aucune erreur JavaScript ni ressource manquante non provoquée |
| Images portées | 8 positions sur chacun des deux cavaliers associés, puis miroir |
| Persistance | La lecture ne modifie pas la sauvegarde ; l’état explicitement équipé survit au rechargement |
| Mouvement réduit et mobile | Pose fixe, avance manuelle et absence de débordement à 390 px |
| Reprise après panne | Une image intermédiaire volontairement indisponible est rechargée sans perdre les pièces |

Le premier passage technique n’attendait pas une taille visible du viewport. La revue de ses pixels a montré un personnage invisible malgré le chargement des images. Sa capture `browser/before-missing-rig.png` et son rapport `browser/initial-report-before-layout-fix.json` sont conservés comme **essai rejeté**. La hauteur du viewport a été fixée et la recette attend désormais une caméra prête et une fenêtre supérieure à 100 × 200 pixels. Seul `browser/report.json` représente le passage final.

La revue des captures finales `rhino-frame-0.png`, `rhino-frame-6.png` et `biomech-frame-7.png` confirme que le personnage est bien visible, que le masque suit sa tête et que l’ouverture révèle la partie basse du visage. Les deux GIF sont capturés depuis le composant réellement rendu :

- `browser/rhino-falmer-worn.gif`
- `browser/biomech-falmer-worn.gif`

Le navigateur a été relancé après réconciliation et gel du renderer partagé le 6 décembre 2026 : **10/10 contrôles PASS**. Le rapport final contient les SHA-256 des fichiers effectivement rendus. L’export `--check` reste identique sur ses huit sorties ; les cinq tests Falmer passent également avec les quatre tests des mains montées, soit **9/9 tests combinés PASS**. La capture `rhino-frame-7.png` a été réinspectée après cette dernière exécution.

```sh
python3 scripts/export-falmer-mask-animation.py --check
node --experimental-strip-types --test tests/falmer-mask-animation.test.mjs
USER_VARIANTS_BROWSER_PROVIDER=/path/to/chromium/provider.js node scripts/qa-falmer-mask-animation.mjs
```

## Fidélité

**Statut : `generated-unvalidated`.** Les deux extrémités sont préservées exactement. Le mouvement des plaques et leurs nouvelles surfaces intermédiaires sont reconstruits ; la matière et les petits contours présentent des variations de génération. Cette production et ces contrôles ne constituent pas une certification artistique humaine de fidélité 1:1.

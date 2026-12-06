# Galerie Harrigan — contrôle navigateur ciblé

Résultat : **PASS**, 5 décembre 2026. **28 contrôles**, **3 images uniques explicitement décodées et vérifiées par SHA**, **13 captures** (12 contenus distincts), **0 erreur JavaScript et 0 erreur HTTP**.

## Périmètre

La recette `scripts/qa-harrigan-gallery-20261205.mjs` monte le vrai composant React `RecentSpriteLibraryV85`, ses CSS et ses données. Seul le bouton d’ouverture est fourni par le harness. Elle ne certifie pas la navigation du jeu complet, une campagne, le combat ou un build de production.

Les trois images contrôlées sont le portrait Harrigan, son photogramme studio et le portrait Ursa utilisé pour un aller-retour entre packs. Les 72 assets de la recette précédente ne sont pas rejoués.

La contribution concurrente PHG V182 du commit `94ad9f3acb31019c7f137a23d1da52a05fb186c3` est conservée. Le catalogue combiné compte **3 169 fiches, 2 785 préférées et 80 packs**. Le détour V182 vérifie ses **10 fiches historiques** : elles apparaissent avec l’historique activé, disparaissent quand il est désactivé, et réapparaissent au retour depuis Harrigan. Harrigan revient à une fiche courante avec historique désactivé. Cette vérification de filtre ne constitue pas un nouvel audit natif des dix PNG V182.

Les contrôles couvrent le nouveau raccourci, le compte d’une fiche, les dimensions et SHA natifs, l’ouverture des deux liens d’images, le lien vers la publication officielle, la recherche vide et sa réinitialisation, le nettoyage des filtres, le retour vers Ursa, la fermeture et la restauration du focus.

## Preuves

- `report.json` : interactions, SHA, images décodées, dimensions de débordement, captures et 45 fichiers exécutés avec leurs empreintes.
- `visual-review.json` : inspection visuelle bornée aux captures, observations et limites.
- Desktop : 1440 × 1100 ; mobile : 320 × 844 et 390 × 844.
- Chaque capture utilise le viewport réel. Les cartes longues sont couvertes par vues séparées de l’image, de la légende, de la référence et des liens inférieurs.
- `desktop-harrigan-image.png` et `desktop-harrigan-details.png` sont identiques : la même vue couvre les deux zones. Ils ne constituent pas deux états visuels différents.

Le portrait reste entier dans le viewer en `contain`. Aucun halo rouge ou jaune fluorescent n’est visible dans les captures inspectées. Les textes et liens mobiles reviennent à la ligne sans débordement horizontal. Le rôle demeure celui d’un portrait candidat : aucun corps entier, fusil, animation ou certificat de fidélité canonique n’est déduit.

## Exécution réalisée

```sh
node /workspace/scratch/4988981e662e/run-harrigan-gallery-browser.mjs
./node_modules/.bin/eslint scripts/qa-harrigan-gallery-20261205.mjs
```

Le wrapper charge `@sparticuz/chromium@153.0.0` depuis le runtime npm existant hors dépôt, résout `executablePath()`, transmet `chromium.args` dans `CHROMIUM_ARGS_JSON`, puis importe la recette **dans le même processus Node**. Navigateur observé : Chromium `153.0.8010.0`. Aucune dépendance du dépôt n’a été modifiée.

Pour un autre environnement, fournir au script le chemin Chromium et ses arguments compatibles avant son import. Le chemin de sortie peut être donné comme premier argument ; il vaut par défaut ce dossier.

La première tentative a révélé un sélecteur trop strict dans la recette, corrigé sans modifier l’application. Deux captures mobiles ont ensuite été ajoutées pour montrer les liens inférieurs des références. Les reçus précédents sont conservés dans le scratch de travail et cette chronologie est indiquée dans `visual-review.json`.

Après la fusion concurrente, un premier rejeu a rencontré 19 chemins absents du checkout partiel (18 vignettes initiales et le portrait Ursa). Les fichiers du commit ont été rematérialisés par root, puis la recette combinée inchangée a réussi. Le reçu avant fusion et l’échec de préparation sont conservés dans le scratch ; leurs chemins et leur résolution sont consignés dans `visual-review.json`. Les rapports historiques des lecteurs n’ont pas été modifiés.

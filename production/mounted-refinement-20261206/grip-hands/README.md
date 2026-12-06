# Mains en prise sur monture — 6 décembre 2026

## Livrable

16 mains reconstruites depuis les références propres à chaque propriétaire : les deux mains de chacun des six gabarits natifs, les deux gants du cavalier rhinocéros et les deux mains nues du cavalier biomécanique. Chaque paire a été produite avec l’outil intégré `imagegen`, dans un appel indépendant, après inspection des mains d’origine et du personnage équipé correspondant.

Les sprites d’origine restent intacts. Le nouveau catalogue `app/game/data/mountedHunterGripHands.json` fournit des remplacements de rendu temporaires en selle. Les identifiants sélectionnés et sauvegardés restent ceux des pièces d’origine. Le renderer et le solveur utilisent `app/game/mountedGripHands.ts` ; son contrat conserve le vrai propriétaire de la main ou du gant réellement sélectionné.

| Propriétaire | Pièces remplacées en selle | Références de matière et de couleur |
| --- | --- | --- |
| classic | hand-back, hand-front | Peau dorée et taches noires du corps natif |
| elder | hand-back, hand-front | Peau sable clair et taches sombres |
| super | hand-back, hand-front | Peau rouge et taches charbon |
| feral | hand-back, hand-front | Peau beige doré et doigts plus fins |
| huntress | hand-back, hand-front | Peau ambre orange sombre |
| young | hand-back, hand-front | Peau jaune olive |
| series02-rhino-rider | glove-back, glove-front | Gants sombres, plaques grises usées, manchette d’origine |
| series02-biomech-rider | hand-back, hand-front | Peau beige taupe veinée, griffes sombres ; bracelets séparés conservés |

## Images et inscription dans le rig

- `raw/{owner}-v1.png` : les huit feuilles sources RGBA, deux mains par feuille, 1536 × 1024.
- `prompts/{owner}.txt` : les huit prompts exacts ; les images de référence sont décrites par rôle et par ordre.
- `public/assets/mounted-grip-hands/{owner}/…png` : les seize découpes runtime.
- `registrations.json` : repère d’attache, point d’appui et hauteur visible mesurés dans chaque cellule source.
- `scripts/export-mounted-grip-hands.py` : export reproductible et mode `--check`.
- `technical-check.json` : provenance SHA-256, boîtes de coupe, repères, échelle, alpha au contact et conservation des pixels.

L’export effectue uniquement deux découpes rectangulaires : séparation des deux cellules, puis retrait de leur marge vide avec 16 pixels de sécurité. Il ne repeint aucun pixel, ne rééchantillonne pas les sprites et ne modifie ni leurs couleurs ni leur alpha. L’affichage du jeu applique une échelle uniforme via `placement`.

`wristSource` désigne le repère du joint main/poignet du rig d’origine, projeté dans la nouvelle pose ; il ne désigne pas le bord supérieur de la manchette dessinée. Son placement retombe exactement sur le bind du propriétaire. `contactSource` est mesuré sur une surface visible des doigts repliés ou de la paume, avec alpha 252 ou 253 sur 255. Le décalage d’appui est dérivé par la même échelle uniforme : `(contactSource − wristSource) × scale`. Le solveur peut donc placer la surface peinte sur la prise réelle tout en conservant la longueur des os.

Pour le rhinocéros, les `sourcePartId` pointent vers les deux gants originaux. Leur présence masque temporairement la main ouverte sous-jacente pour éviter que les anciens doigts dépassent. Le retrait ou le remplacement du gant rétablit le rendu sélectionné. Une pièce empruntée sans sprite de prise correspondant conserve également son rendu d’origine. Les autres équipements, bracelets, matériaux et identités restent gérés par le renderer habituel.

## Vérification de l’alpha

Les prévisualisations brutes peuvent montrer la couleur RGB des pixels dont l’alpha est nul. Cela produisait une apparence de halo ambré autour des mains natives dans la première vue de la feuille, sans halo dans le PNG composé par le navigateur.

`scripts/qa-mounted-grip-alpha.mjs` décode les seize PNG exportés dans Chromium et les affiche sur deux fonds. Résultat : **16/16 chargés, aucune erreur et aucune ressource manquante** ; alpha maximal aux bords des découpes **1/255**. Les deux captures ont été inspectées visuellement : contour détouré sans rectangle ni aura colorée visible.

- `browser/hands-dark-background.png` : fond sombre `#18212d`.
- `browser/hands-light-background.png` : fond clair `#e8edf2`.
- `browser/alpha-report.json` : dimensions et alpha périphérique réellement décodés dans le navigateur.

Ces planches vérifient le détourage et la lisibilité de la prise. Les captures montées et les tests de propriétaire, de retrait de gant, de miroir et de contact peint sont produits avec le renderer réel par la passe de poses, dans le dossier voisin `pose/` et dans les tests `mounted-grip-hands`.

## Vérification portée après intégration

Les quatre tests `tests/mounted-grip-hands.test.mjs` passent sur le renderer réconcilié : présence des seize images et registration uniforme, contact du véritable pixel peint avec la prise, conservation de la pigmentation native et des identifiants, retrait/remplacement/emprunt de mains ou de gants avec le propriétaire attendu. Le calcul du contact rendu est vérifié sur toutes les images des deux montures, pour les huit propriétaires pris en charge et dans les deux sens, avec une tolérance de 0,05 pixel source.

Les captures `../pose/final/series02-rhino-rider-classic-right.png` et `../pose/final/series02-rhino-rider-selected-right.png` ont été inspectées : mains proportionnées, raccords continus au poignet, prise lisible au pommeau, absence des anciens doigts ouverts sous les gants fermés. Aucun ajustement supplémentaire de registration n’a été nécessaire après cette revue. `../pose/final/report.json` contient la recette navigateur de la passe montée complète.

Après le gel du renderer partagé, les deux exporteurs et les tests combinés Falmer/mains ont été relancés : **export mains 18/18 sorties identiques**, **export Falmer 8/8 sorties identiques**, **9/9 tests combinés PASS**. Le contrôle eslint du script d’inspection alpha ne remonte aucune erreur.

## Commandes

```bash
python scripts/export-mounted-grip-hands.py --check
USER_VARIANTS_BROWSER_PROVIDER=/workspace/scratch/yautja-native-mounts-20261206/browser-tools/node_modules/@sparticuz/chromium/build/index.js node scripts/qa-mounted-grip-alpha.mjs
node --test tests/mounted-grip-hands.test.mjs
```

## Fidélité

Statut artistique : `generated-unvalidated`. Les mains fermées sont des poses nouvellement dessinées depuis les mains ouvertes exactes. Les plis, recouvrements de doigts, faces internes des griffes et surfaces révélées sont reconstruits. Les silhouettes, proportions de raccord et matériaux ont été comparés aux références, mais ces nouvelles surfaces ne peuvent pas être certifiées comme des pixels historiques ni comme une validation humaine 1:1.

La conservation exacte porte sur les sprites d’origine, leurs identifiants, leurs binds, les pixels de chaque nouvelle feuille durant la découpe et l’échelle uniforme. La revue portée décrite ci-dessus établit le raccord visible dans les cas inspectés ; la validation artistique humaine 1:1 reste ouverte.

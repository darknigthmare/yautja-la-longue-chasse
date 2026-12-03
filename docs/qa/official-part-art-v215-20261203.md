# Études de pièces Ahab — 3 décembre 2026

Cinq études d’équipement ont été générées avec l’outil OpenAI image_gen à partir de quatre photos réellement décodées de la figurine NECA Ultimate Ahab. Les références et leurs octets sont conservés au commit `8adb1f70467317ef9297f8d03fb0f98f2ea3e179`. L’atlas natif mesure1536×1024, couleur PNG RGBA. Il comprend cinq dessins statiques dans une grille3×2 ; la sixième case est prévue vide.

Le PNG natif est transporté sans modification par53 morceauxbase64 au commit `e33f35c1fec92bd3dc80405e057843b625a371a0`, puis recomposé par CI. L’empreinte Git attendue est `d740e45f3fafa920458a90342d0a4fbfe5fbc7dc`, pour1883375octets. Le résultat d’alpha et de métrologie doit venir du décodage CI, sans présumer la transparence à partir du canal RGBA ou du rendu de l’outil. Aucun rééchantillonnage, découpage de fichier ou changement de couleur n’est demandé au transport.

Les cinq références officielles restent `reference-a-illustrer` dans le catalogue historique : le nouveau registre ne contient que des études de prévisualisation, sans équipement de rig, propriété, socket ou animation. La cape reste cramoisie comme sur les photos ; les deux configurations de lames gardent leurs nombres distincts. La première case montre l’assemblage visible de l’Engineer Gun portée au dos : les fixations cachées ne sont pas inventées ni qualifiées.

## Raccordements

- `HunterOfficialPartArtPreviewV215({referenceId})` rend la cellule de cette référence exacte, avec ses proportions natives et son lien source. Une référence absente ou invalide retourne null.
- `app/dev/reference-parts-exercise.tsx` fournit cinq cartes et une fenêtre d’agrandissement : clavier, Échap, confinement du focus et retour au déclencheur. La racine doit encore inscrire son entrée dans la page dev.
- Le lecteur d’archives peut utiliser le même composant sans changer les choix persistés de personnalisation.
- Les coordonnées de pivot du registre servent au centre de la prévisualisation ; elles ne sont pas des attaches anatomiques pour le corps équipé.

## Références écartées et suites ouvertes

Le manifeste `art-source/official-parts-v215/candidates.json` conserve les verdicts de lecture des dix premières photos et des neuf angles supplémentaires du commit `d2ca0b586348d2e7a6833664280c8f17c14571ec`. Le premier fichier nomméhornhead-05 est en réalité Broken Tusk : il est exclu. Des vues de face Feral ou Assassin ne deviennent pas des références dorsales. Les pièces dorsales cachées, autres identités et vues supplémentaires restent ouvertes. Les cinq autres pièces du lot initial ne sont pas générées dans cette livraison.

La validation artistique humaine et la fidélité canonique1:1 restent false. Les photos sont des références de figurines, non des captures filmiques. Les autres entrées ne sont pas considérées terminées par cet ajout ; la racine conserve le comptage exact dans les suivis globaux.

## Recette fournie

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-official-part-art-v215.test.mjs
```

Le test vérifie les vrais octets, les dimensions, l’alpha non vide et transparent, les cinq cellules non superposées, les identifiants/slots du catalogue et le refus d’une promotion automatique. Un parcours réel de la page dev et de ses fenêtres doit compléter cette vérification technique. Aucun PASS local n’a été exécuté dans l’executor indisponible.

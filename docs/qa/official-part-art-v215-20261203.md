# Études de pièces Ahab — 3 décembre 2026

Cinq études d’équipement ont été générées avec l’outil OpenAI image_gen à partir de quatre photos réellement décodées de la figurine NECA Ultimate Ahab. Les références et leurs octets sont conservés au commit `8adb1f70467317ef9297f8d03fb0f98f2ea3e179`. L’atlas natif mesure 1536 × 1024 pixels, au format PNG RGBA. Il comprend cinq dessins statiques dans une grille de 3 × 2 cases ; la sixième case est prévue vide.

## État des deux images natives

La première image, empreinte Git `d740e45f3fafa920458a90342d0a4fbfe5fbc7dc` pour 1 883 375 octets, a reçu un **HOLD** lors de son décodage CI. Le reçu est conservé au commit `db2d3326edb59451803703e3cc0a5eb267095a78`, dans `outputs/qa-bible-art-ingestion-20261203/ahab/metrology.json`. Des pixels de faible alpha atteignent le bord des cases 0, 1 et 4 ; 1 172 pixels non nuls occupent la sixième case réservée vide. Cette image et ce verdict restent conservés.

Une seconde édition imagegen, référencée sur les vrais octets de cette première image, demande de retirer les halos et de dégager les marges tout en conservant les cinq formes, les matériaux et les couleurs. Son transport sans modification est publié au commit `9ef99af8b65a25408cea90e618d96de6d4fc4600` : 52 fragments base64, 2 484 980 caractères au total. L’empreinte native vérifiée est `095d9d544c483a4eaaf851df08a14fb02947d459`, pour 1 863 733 octets ; son SHA-256 est `7f34274e8ab31c940da46db97cbb513cbae36ab2c3418f3af2fb4d7bdb1af795`. **Le second audit conclut également HOLD.** Le reçu du run `47084091194`, job `144175384717`, est conservé au commit `692e2c8c90243ca494b8edab009399e15ace0305`, au même chemin de rapport. Le PNG reste strictement inchangé aux deux chemins natifs demandés.

La seconde image contient 1 233 224 pixels d’alpha nul et 339 640 pixels d’alpha partiel. Des pixels de faible alpha touchent le bord des cases 0, 1, 2 et 3 ; 137 pixels non nuls subsistent dans la case vide, sans noyau d’alpha supérieur ou égal à 16 dans cette case. Les cinq composantes principales restent dans leurs propres cases, sans composante de noyau traversant deux cellules. Ces observations permettent de conserver une étude en lecture seule ; elles ne lèvent aucun motif du HOLD.

La présence du canal RGBA et le rendu de l’outil ne valent pas une validation de transparence. Les critères CI restent inchangés. Aucun rééchantillonnage, détourage de pixels, seuillage d’alpha, recadrage de fichier ou changement de couleur n’est appliqué par le transport. Le registre conserve `rigReady: false`, `humanArtValidated: false` et une fidélité 1:1 non certifiée.

## Portée et raccordements

Les cinq références officielles restent `reference-a-illustrer` dans le catalogue historique. Le nouveau registre contient uniquement des études de prévisualisation, sans équipement de rig, propriété, socket ou animation. La cape reste cramoisie comme sur les photos ; les deux configurations de lames gardent leurs nombres distincts. La première case montre l’assemblage visible de l’Engineer Gun portée au dos : les fixations cachées ne sont pas inventées ni qualifiées.

- `HunterOfficialPartArtPreviewV215({referenceId})` rend la cellule de cette référence exacte, avec ses proportions natives et son lien source. Une référence absente ou invalide retourne `null`.
- `app/dev/reference-parts-exercise.tsx` fournit cinq cartes et une fenêtre d’agrandissement : clavier, Échap, confinement du focus et retour au déclencheur. Son inscription dans la page dev est gérée par le lot d’assemblage.
- Le lecteur d’archives peut utiliser le même composant sans changer les choix persistés de personnalisation.
- Les coordonnées de pivot du registre servent au centre de la prévisualisation. Elles ne décrivent aucune attache anatomique du corps équipé.

## Références écartées et suites ouvertes

Le manifeste `art-source/official-parts-v215/candidates.json` conserve les verdicts de lecture des dix premières photos et des neuf angles supplémentaires du commit `d2ca0b586348d2e7a6833664280c8f17c14571ec`. Le premier fichier nommé `hornhead-05` montre Broken Tusk : il est exclu. Des vues de face Feral ou Assassin ne deviennent pas des références dorsales. Les pièces dorsales cachées, autres identités et vues supplémentaires restent ouvertes. Les cinq autres pièces du lot initial ne sont pas générées dans cette livraison.

La validation artistique humaine et la fidélité canonique 1:1 restent fausses. Les photos sont des références de figurines, non des captures filmiques. Les autres entrées ne sont pas considérées terminées par cet ajout ; leur comptage est conservé dans les suivis globaux.

## Vérification technique de la prévisualisation

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-official-part-art-v215.test.mjs
```

Le test vérifie les vrais octets, les dimensions, l’alpha non vide et transparent, les cinq cellules non superposées, les identifiants et slots du catalogue et le refus d’une promotion automatique. Un succès de ce test confirme le fonctionnement technique de la prévisualisation. **Il ne constitue pas une admission artistique : les deux audits d’ingestion restent HOLD**, notamment sur les bordures et la case vide. Un parcours réel de la page dev et de ses fenêtres doit compléter cette vérification technique. Aucun PASS local n’a été exécuté dans l’executor indisponible.

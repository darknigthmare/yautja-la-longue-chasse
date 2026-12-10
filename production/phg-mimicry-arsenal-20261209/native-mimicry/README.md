# QA native — programmation mimicry, pièges et son

Date : 9 décembre 2026. Capture du composant de production `HuntCanvas`, exécuté dans Chromium avec ses vrais gestionnaires clavier/pause et ses factories `GameAudio`.

## Résultat observé

Les six contrôles navigateur de `report.json` ont réussi, sans erreur JavaScript :

1. Le vrai menu Pause configure séparément le leurre et le snare ; une voix Congo non capturée reste verrouillée.
2. La simulation reste figée pendant les modifications. La pause tient dans un écran mobile de 390 px sans débordement horizontal.
3. La touche réelle de l’équipement 1 déploie un leurre qui lit `mimicry-congo-releve` via un canal `GameAudio` distinct et spatialisé.
4. La touche réelle de l’équipement 2 lance un snare, qui s’arme puis déclenche le rugissement choisi lorsqu’une proie vivante arrive.
5. La pause arrête et libère les canaux actifs. Modifier le programme suivant ne modifie pas celui déjà déployé.
6. Un leurre posé sur un cadavre référence le corps produit par une défaite native. L’appel Congo est accepté depuis ce dispositif.

Le rapport enregistre deux lectures MP3 acceptées et un rugissement accepté. Le rugissement a utilisé la synthèse de secours **native** (`source: synth`, durée 2,1 s). Cette preuve ne revendique pas un échantillon de film. Les deux captures jointes montrent la pause réelle, sur écran de bureau et mobile.

## Périmètre et limites

La fixture prépare une rencontre de contrôle sur terrain dégagé ; elle utilise la factory native de proie et le chemin natif de dégâts pour la mise en place du corps. Elle ne modifie ni les calculs des pièges, ni les horloges, ni les gestionnaires de commandes, ni les moteurs audio. Le hook d’observation n’est injecté que dans le bundle de QA. Aucun fichier de production n’est transformé pour ce montage.

Le checkout de travail est partiel. Pour cette exécution, 65 fichiers de fond, de chasseur, d’équipement et de HUD ont été rétablis depuis leurs blobs Git exacts, soit 8 679 389 octets. Les assets sont servis depuis `public` sans miroir ni remplacement. Le MP3 effectivement joué est le vrai fichier enregistré dans le manifeste audio du projet.

**115 requêtes d’assets secondaires restent absentes dans cette copie de travail.** Elles n’ont pas empêché les six vérifications fonctionnelles et audio ci-dessus ; leur liste complète figure dans `report.json`. Elles limitent toute conclusion sur l’apparence complète du décor, les autres acteurs, les effets ou les sons optionnels. La fidélité visuelle globale n’est donc pas certifiée. Aucun motif de remplacement ou placeholder n’a été généré pour cacher ces absences ; les éventuels secours visibles appartiennent au moteur existant.

Le build de fixture utilise les styles natifs ; l’import de compilation Tailwind a été omis car ce paquet n’est pas présent dans le cache QA. L’essai initial, avec les images manquantes et Chromium stockant ses buffers dans un `/tmp` presque plein, a subi un crash du renderer. Le second essai utilise la mémoire partagée disponible et s’est terminé sans erreur. Cette causalité reste une hypothèse de diagnostic, pas une régression démontrée du jeu.

## Régression mécanique et sauvegarde

Le gate ciblé a terminé avec **62 tests réussis sur 62**, répartis entre les six fichiers du script final. Il comprend 12 scénarios utilisant les fonctions natives de `HuntCanvas`.

La revue a corrigé une transition supplémentaire : après disparition d’un support, un dispositif ayant déjà émis conserve son numéro de son/pulse et sa phase valide pendant sa descente. Sa durée restante continue de diminuer. Une sauvegarde prise pendant cette chute se restaure sans réémettre le son ; un dispositif expiré disparaît. Les deux tests natifs associés ont réussi.

## Reproduction

Depuis la racine du dépôt :

```sh
node scripts/test-phg-mimicry-v275.mjs
node scripts/qa-hunt-mimicry-native-v275.mjs
```

La première commande lance les six fichiers de régression ciblés : pièges, programme, capteur, contrôleur audio, captures du contrat Congo et raccord natif `HuntCanvas`. La seconde remonte le composant natif ; `CHROMIUM_PATH` permet de choisir Chromium et `QA_MIMICRY_V275_OUT` le répertoire des preuves. Le rapport copié ici reste celui de l’essai réussi ; son champ `output` conserve le chemin temporaire d’origine.

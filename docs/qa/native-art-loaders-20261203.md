# Raccordement des images natives — Temple et triade, 3 décembre 2026

Base inspectée : `843c3e21a7a7f4f7e23facdeff85818a2e623f84`.

Les deux scènes utilisaient le chargeur vérifié pour leur banque jeunesse, puis un second chargement `Image.onload` sans décodage ni délai pour les ressources propres au temple et à l’entraînement. Une image additionnelle bloquée pouvait laisser la scène attendre indéfiniment ; un fichier chargé mais non décodable n’avait pas la même garde que les autres sources.

Les ressources additionnelles utilisent désormais le décodeur partagé V94 : six requêtes simultanées au maximum, délai de vingt secondes par ressource, vérification de dimensions non vides et vérification exacte du module architectural mesuré. Le consommateur reçoit la même instance Image après vérification, sans second chargement. Un échec ne publie aucune banque partielle ; les écrans existants conservent leur erreur et leur commande de rechargement.

La signature de sélection des dix-sept tenues V214 est préservée, ainsi que les glyphes V208 et les signaux de triade. Les trois images de signaux restent facultatives comme dans leur branche d’origine ; leur délai est désormais borné et elles partagent le même budget de chargement.

Les sept sources supplémentaires du temple (module, drone, garde, œuf fermé/ouvert, facehugger, matriarche) et les deux sources de la triade conservent URL, octets, cadrage, poses, pivots, échelle et identités. Le module et le drone sont communs aux deux scènes : sept fichiers uniques, pas neuf nouveaux sprites. Aucun changement de simulation, sauvegarde ou règle de progression.

## Inventaire de fidélité

- Les 640 variantes PNJ V84 décrivent déjà vingt fichiers par rôle, sur trente-deux rôles. Cela ne couvre pas les manques des autres catalogues.
- Les 190 options de clans V5 ne sont pas 190 métiers : le catalogue comprend rangs, âges et cavaliers composés. Dix représentants sont actuellement liés à leur propre clan ; les 180 options restantes ne doivent pas remplacer arbitrairement un artisan, un enfant ou un acteur nommé.
- Les sources jeunesse de Saar et Vek dans le Temple V70 existent déjà avec orientations dessinées séparément. Elles ne prouvent pas le raccord d’acteurs autonomes au HuntCanvas.
- Les 150 sprites du Berceau enfoui décrivent une création originale documentée. Leur présence ne certifie pas une reproduction canonique 1:1.
- Les lacunes de personnalisation sont suivies séparément à partir des fiches officielles et des branches #231/#234/#241, sans confondre les 640 PNJ avec l’ensemble de la production d’art.

## Vérification

Recette fournie :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/youth-native-supplement-art-20261203.test.mjs tests/scene-image-loader-v94.test.mjs tests/native-image-preload-v94.test.mjs
```

Dix tests comportementaux nouveaux couvrent la transmission de la même image décodée, la banque propriétaire inchangée, les dimensions mesurées, l’échec de décodage, les pixels vides, le délai, l’annulation tardive, la reprise et les véritables chargeurs V70/V90. Les audits binaires et parcours navigateur existants doivent rester exécutés séparément. Aucun test ni build n’a été exécuté dans l’executor arrêté ; le résultat CI sera relié au SHA d’intégration par le parent. Cette note n’attribue aucun PASS ni clôture artistique à R2-M017.

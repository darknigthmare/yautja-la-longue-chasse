# Horloge V8 — diagnostics de la première recette

## Recette W3-S18 antérieure

La première exécution groupée était :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/galactic-chronology-v1.test.mjs tests/temporal-departure-warning-v1.test.mjs tests/space-routes-v159.test.mjs tests/space-route-return-sys02.test.mjs
```

Elle a rapporté 15 tests réussis, une assertion W3-S18 refusée et deux fichiers interrompus avant d'afficher leurs sous-tests. Le résultat groupé indiquait 18 éléments, car les fichiers interrompus étaient comptés chacun comme un échec de fichier ; ce total ne représente pas les cas qu'ils contiennent.

L'assertion déterministe était l'écriture finale de `tests/space-routes-v159.test.mjs`, ligne 241 avant modification : `persisted` valait `false` alors que le test attendait `true`. La recette sauvegardait seulement l'accord W3-S18, simulait ensuite l'engagement et toutes les étapes en mémoire, puis tentait de sauvegarder directement l'arrivée. Le nouveau garde V8 ne trouvait donc aucun trajet durable antérieur à terminer.

**Correction de recette :** conserver les mêmes commandes et assertions, puis sauvegarder l'engagement et chaque étape acceptée comme le fait le callback réel de campagne. Le garde du moteur n'a pas été assoupli. Aucun reçu d'arrivée n'a été ajouté manuellement.

## Exécution et mémoire

Les suites SYS02 et alerte temporelle ont ensuite été exécutées séparément, avec un plafond de tas Node de 900 Mo : respectivement **9/9** et **15/15** réussis. Une tentative séparée de la suite routes a encore été interrompue au chargement ; son TAP enregistre explicitement **`SIGKILL`**, sans sous-test exécuté ni assertion de gameplay. Cette sortie est conservée dans `space-routes-initial-sigkill.log`.

Les premiers arrêts groupés ne comportaient pas leur signal dans la sortie courte. La pression mémoire est une hypothèse cohérente avec l'arrêt confirmé, mais aucun relevé global de mémoire de tous les processus concurrents n'a été disponible. Les relances doivent être coordonnées et plafonnées ; un fichier tué n'est pas compté comme une recette passée.

Les sorties des recettes terminées sont conservées séparément, sans réécrire ces constats initiaux.

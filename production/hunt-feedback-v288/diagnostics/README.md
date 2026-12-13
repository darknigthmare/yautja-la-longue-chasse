# Diagnostics et tentatives V288

La première reprise ciblée des trois fichiers Node `hunt-tooth-work-contacts-v288`, `hunt-trophy-teeth-art-v287` et `hunt-anatomy-ui-v282` a donné **10 réussites / 2 échecs**. Les deux échecs portaient sur le banc V287 : son faux handle de dessin utilisait encore les anciennes métadonnées d’image, et son assertion de conservation imposait le répertoire V287 à toutes les dents. Les anciens six PNG restent vérifiés comme pièces historiques ; les contrôles de rendu lisent désormais l’entrée active au même identifiant et la conservation suit ce même identifiant physique. Aucun comportement de jeu n’a été assoupli pour ces assertions.

La reprise du seul fichier V287 a ensuite réussi 4/4. La passe consolidée finale a donné **285/285**, sans test ignoré, ni source ciblée modifiée pendant le contrôle ; commande et empreintes dans `../test-command.json`, sortie dans `../tests.tap`.

Les tentatives de génération Bad Blood 01/02 et les cinq Hell-Hound rejetées restent dans `../art/`, avec décisions et prompts. Elles ne sont pas chargées par le jeu.

Les échecs CI antérieurs, leurs corrections de bancs et le candidat d’inventaire non admis sont documentés séparément dans `../ci-diagnostic.md`. Ces relevés historiques ne sont pas des validations du nouvel arbre V288.

## Navigateur attempt01 puis attempt02

La première recette a passé le parcours d’atelier, les 48 contrôles natifs et la comparaison stricte des 11 919 / 11 317 pixels Hell-Hound. Elle a échoué sur la seule assertion de compensation de matrice du banc : en plaçant sa main artificielle à `(627,627)` avant inversion d’une très petite échelle, le test soustrayait deux translations d’environ 67 000 pixels. L’erreur résiduelle atteignait 0,004048 pixel brut et 0,001495 pixel nettoyé, au-delà de son seuil 0,0001.

Le banc utilise désormais une ancre `(0,0)` pour limiter cette annulation numérique. Les seuils de matrice et l’exigence RGBA exacte restent identiques. Aucun code runtime ni PNG n’a été modifié. Les textures d’environnement existantes de la jungle ont également été chargées dans la fixture, pour que les captures complètes affichent les vrais supports et plateformes, au lieu du secours géométrique de sa banque vide.

`browser-attempt01-report.json` et `browser-attempt01.log` sont les sorties historiques inchangées de cette tentative ; leurs chemins `/tmp/` et listes de captures décrivent l’exécution initiale et ne désignent pas des images admises dans ce dossier Git. Les images finales complètes et leur rapport sont dans `../conservation/attempt02/` : **29 contrôles de parcours, 48 contrôles terrain, deux comparaisons raster exactes, 17 PNG**. Aucun résultat de la tentative échouée n’est compté comme réussite finale.

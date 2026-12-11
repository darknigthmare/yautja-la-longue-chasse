# Diagnostics conservés V287

- `tests-attempt01-assertions.tap` : première passe complète, 187/189. Deux attentes du banc étaient obsolètes : le croc Hell-Hound possède désormais son PNG dans le composant ; un retour déjà enregistré omet le devis de prime supplémentaire. Attentes corrigées, sans changement des règles de récompense.
- `tests-attempt02-disk-full.tap` : reprise interrompue (code7), journal tronqué après le cas69 alors que le volume de travail était plein. Aucun succès final n’est déduit de ce journal.
- `typecheck-disk-full.log` : sortie vide et code1 avant la vérification, au même incident de disque plein.

Les anciens intermédiaires propres à cette session ont été déplacés sur le volume temporaire avec leurs liens conservés. Les anciennes preuves déjà versionnées ont été retirées de cette seule copie de travail par l’extraction partielle Git ; elles restent dans le dépôt. Les sources modifiées, les références PNG et les nouvelles preuves sont conservées. Les contrôles finaux sont repris séparément après libération d’espace.

- `tests-attempt03-sparse-manifests.tap` : les cinq petits manifestes JSON importés depuis public avaient été retirés par la réapplication de l’extraction partielle. Ils ont été rétablis exactement depuis Git et ajoutés aux chemins conservés ; aucun module du jeu n’a été modifié. Le contrôle TypeScript précédent, limité aux fichiers changés, avait réussi mais sa liste de dépendances était incomplète ; il est conservé séparément et repris après restauration.

- `../conservation/attempt01/report.json` : 19 contrôles réussis, puis crash Chromium au deuxième `page.reload`. Le parcours final conserve la première actualisation et vérifie ensuite une fermeture/réouverture de page dans le même contexte navigateur ; aucune sauvegarde n’est injectée par le pilote. Cela détruit le renderer précédent avant d’en créer un autre et couvre une vraie reprise depuis localStorage.

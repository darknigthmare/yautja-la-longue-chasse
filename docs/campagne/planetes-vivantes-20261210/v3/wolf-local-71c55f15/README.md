# Tentative locale Wolf — source publique 71c55f15

Cette tentative conserve un **échec**, sans qualification du parcours.

Le checkout sparse indépendant correspondait au commit public
`71c55f15722b0b7cad3264535c14950b07da59b7`, avec la fixture corrigée
`abe54e77057b50eb2c0d57e91cacedc4fc006d2e`. Ses 4 906 fichiers ont été vérifiés
avant et après exécution, sans modification ; les 391 ressources déclarées
étaient présentes. Le code de jeu et la recette étaient inchangés, et la garde
de source ainsi que le contrôle des ressources restaient actifs.

Chromium a signalé `page.goto: Page crashed` dès l'ouverture de l'application.
Un contrôle a été tenté, aucun n'a réussi ; le contrôle final des ressources
n'a pas été atteint. Ce message ne démontre pas une cause telle qu'un manque
de mémoire. Il ne permet pas non plus de déclarer la correction validée.

- [Bilan exact](review-summary.json).
- [Rapport natif original](results/report.json).
- [Journal original](browser.log).
- [Empreintes avant exécution, compressées sans perte](source-binding-before.json.gz).
- [Empreinte de la compression](source-binding-compression.json).
- [Périmètre et budget du checkout](bounded-checkout-plan.json).

La nouvelle vérification distante de Wolf reste une qualification séparée.
Le succès du build et du parcours des capsules sur e50 ne remplace pas celle-ci.

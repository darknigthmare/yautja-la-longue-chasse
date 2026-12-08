# Vérification documentaire — passe parallèle R2

**8 décembre 2026 · SYS-12, SYS-13 et SYS-17 · Conception vérifiée, gameplay non exécuté.**

Base documentaire : `d62f7e942cdbf695aafebe0526e5c1bb21a0d176`. Sources de jeu inspectées : `e8ef3b1fafe230ccb0c249ba14b1bea229cba762`. La révision de publication et son arbre sont indiqués dans la [PR #286](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/286). Ce relevé accompagne le [lot commun R2](LOT-PARALLELE-SYS12-SYS13-SYS17-R2-20261208.md).

## Résultat et portée

Les contrôles ont porté sur les fichiers Markdown/JSON/CSV, la cohérence de leurs graphes de conception, les références aux sources et la conservation des contenus antérieurs. Ils ne constituent pas une exécution des parcours du jeu. Le [relevé machine](VERIFICATION-PARALLELE-R2-20261208.json) contient les résultats, le nombre de liens contrôlés et les empreintes SHA-256 des fichiers concernés, hors ces deux fichiers de rapport.

| Ensemble | Contrôle effectué | Résultat documentaire |
| --- | --- | --- |
| Recettes R2 | JSON, champs non vides, préconditions/actions/attendus/invariants, priorités et IDs | 12 SYS-12 + 12 SYS-13 + 12 SYS-17 + 6 communes = **42**, toutes `not-executed`. |
| Recettes cumulées | IDs R1/R2 distincts et statuts conservés | **84**, sans transformer les recettes R1 en résultats de jeu. |
| Catalogue SYS-12 | Entrées, destinations, terminaux, atteignabilité et cycles | **4 arcs, 24 étapes, 96 transitions, 8 conséquences différées** ; seules les suspensions reviennent sur la même étape. |
| Catalogue SYS-13 | États, transitions, perception, persistance, sources et bornes | **6 profils, 42 états, 97 transitions, 25 paramètres proposés/non testés** ; 18 liaisons de source, 9 couples fichier/symbole distincts. |
| Catalogue SYS-17 | Nœuds, endpoints, canaux, conditions, délais, connexions et réserve | **4 réseaux, 21 nœuds, 29 liens** ; réserves finies, chemin de transmission vers l'autorité concernée. |
| Production R2 | Extraction comparée aux tableaux des chapitres | **36 tâches** uniques, avec priorité, dépendances et acceptation ; toutes à implémenter. |
| Production cumulée | R1 repris exactement, suivi de R2 ; dépendances nommées et plages développées | **72 tâches**, références internes présentes et graphe des dépendances de tâches sans cycle. Les dépendances de système restent des contrats à raccorder. |
| Triage | IDs, fiches de base, périmètre et limite d'audit | **19 systèmes**, dont trois approfondis R1 et trois R2 ; aucun taux d'achèvement runtime déduit. |
| Bible principale | Comparaison au parent après retrait du seul nouveau paragraphe R2 | Texte antérieur identique ; 68 missions et décisions historiques conservées. |
| Livrables spécifiques R1 | Comparaison binaire avec le parent | **11 fichiers R1** inchangés : chapitres, scénarios, suivi, lot commun et rapports. |
| Liens et chemins | Nouveaux liens des fichiers modifiés et ensemble des liens des nouveaux documents | Cibles locales résolues dans l'arbre du dépôt, y compris les sources non matérialisées dans le checkout partiel. |
| Périmètre et espaces | Diff limité à `docs/campagne/`, contrôle Git des espaces | Aucun fichier de runtime ou asset modifié par R2 ; `git diff --check` propre. |

Les comptages portent sur des exigences et données de conception. Les six profils n'ajoutent pas six espèces ; les quatre réseaux ne sont pas quatre niveaux construits ; les 24 étapes ne remplacent ni les 68 missions, ni le programme des 40 quêtes biomask, ni les arcs de loyauté.

## Méthode de contrôle

1. Charger les sept nouveaux catalogues/scénarios JSON avec la bibliothèque standard Python et vérifier leur schéma documentaire, leurs références et leurs statuts. Le huitième JSON R2 est le présent relevé machine.
2. Parcourir chaque graphe d'arc depuis son entrée ; vérifier les destinations, une issue terminale accessible depuis chaque étape et l'absence de cycle autre que la suspension explicite. Examiner séparément le sens des conditions : une arête valide ne prouve pas une branche jouable.
3. Vérifier les états des profils depuis leur premier état décrit, les terminaux de mort sans résurrection et les bornes/unités des paramètres. Retrouver les symboles déclarés dans leurs fichiers source au commit inspecté ; ne pas assimiler cette présence à un nouveau comportement implémenté.
4. Vérifier la connexion de chaque configuration de réseau et les routes dirigées des observateurs vers la réserve/autorité. Les liens restent directionnels : la veille haute de NET03 peut transmettre sans recevoir la réponse de la sentinelle basse. Aucun lien inverse n'est inventé pour satisfaire le contrôle.
5. Comparer les lignes du CSV R2 aux cinq colonnes de tâches des chapitres, puis vérifier que le cumul est exactement R1 suivi de R2. Développer les plages de dépendances de tâches avant la recherche de cycles.
6. Résoudre les liens locaux contre l'arbre Git et les nouveaux fichiers. Pour les documents historiques longs, contrôler les liens ajoutés dans le diff ; les anciens liens extérieurs au périmètre ne sont pas recertifiés.
7. Retirer seulement le nouveau paragraphe de la bible en mémoire et comparer le reste au parent. Comparer les onze livrables spécifiques R1 sans modification ; vérifier le diff avant commit et les empreintes après commit.

## Relecture croisée et corrections apportées

La revue des chapitres et catalogues a confronté les informations réellement connues, les corps/objets présents, les retours, les récompenses et les propriétaires d'état. Elle a conduit à cinq corrections précises avant publication :

- **ARC01 :** sans mémoire acquise, la poursuite peut partir de traces externes observées ; aucune image inconnue n'est supposée lue.
- **ARC02 :** le mandat de reconnaissance seule mène à un rapport. Une escorte ne s'ouvre qu'après accord approprié et présence du porteur et du chargement.
- **ARC03 :** une exonération fondée peut conclure une enquête/restitution réussie. L'absence de culpabilité ne transforme pas cette action accomplie en échec.
- **ARC04 :** le préavis d'époque n'est requis que si une commande est réellement proposée ; une branche sans receveur admet le constat d'absence ou de défaut de mandat.
- **NET04 :** l'accusé d'un rapport de patrouille ne confirme pas une image restée dans l'archive. Message, origine et révision doivent correspondre ; QA004 décrit aussi cette variante.

La dernière relecture confirme la clôture de ces points. Les recettes restent à jouer lors de l'implémentation.

## Conservation de R1 et limites

Le [relevé R1 figé à sa livraison](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d62f7e942cdbf695aafebe0526e5c1bb21a0d176/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R1-20261208.json) décrit l'arbre de cette date. R2 ajoute des liens aux index, à la feuille de route et à la matrice QA ; les anciennes empreintes de ces index restent donc historiques. Elles ne sont ni réécrites ni présentées comme les empreintes des index actuels.

Les nouveaux champs, graphes, files de conséquences et comportements proposés ne sont pas importés par le runtime. Les propriétaires d'état, migrations et adaptations restent à produire. Les audits de V68/V160, perception, corps V112 et exercices V115/V144 n'exécutent pas ces modules et n'en certifient pas la couverture générale. Les têtes des PR voisines sont des observations datées, sans fusion ni reprise de leurs résultats.

**Aucun test runtime, build, parcours navigateur, mesure de performance ou examen artistique exécuté pour cette passe documentaire. Aucun sprite, animation ou son nouveau produit.**

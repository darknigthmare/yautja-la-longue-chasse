## Objectif

Intégrer ensemble les quatre contributions restantes afin de vérifier leurs interactions dans le jeu. Les 37 têtes sources du chantier sont conservées dans l’historique ; 33 contributions sont déjà intégrées à la branche principale.

## Contenu des quatre PR sources

- **#307 — PHG et vocalisations :** commandes vocales accessibles au tactile, préécoute privée du mimicry avec arrêt lors des changements de contexte, récupération physique du disque avec conservation de son identité.
- **#308 — parcours de vie :** sorties d’enfance propres aux six foyers de clan, vingt apprentis distincts, rencontres Bad Blood et conséquences persistantes. Les apprentis enregistrés ne sont pas présentés comme vingt chaînes cinématiques de loyauté terminées.
- **#309 — biomasks :** réglages indépendants par gabarit et tête équipée, conservés dans la personnalisation et raccordés aux rendus concernés. Les combinaisons disponibles restent à calibrer visuellement.
- **#310 — trophées :** prélèvement rapide ou soigné, parties séparées, qualité et durée liées à la méthode, portage et contacts avec les surfaces, identité des pièces conservée.

## Corrections de l’intégration

Le contrôle HTTP de production attend désormais le document HTML complet dans le délai de préparation déjà défini. Le manifeste audio est publié par remplacement atomique : les lecteurs ne doivent plus voir un JSON partiellement écrit.

La connexion locale d’Isles est ouverte après un premier dessin natif terminé. Le dernier rendu est conservé pendant la négociation de connexion, puis les images reprennent à la réponse du serveur ou à la terminaison de la tentative. Les délais et le protocole serveur, les assertions navigateur et la qualité du rendu sont préservés.

La nouvelle provenance audio est une preuve additive : l’ancien producteur et tous ses reçus restent vérifiés séparément ; le producteur corrigé doit reproduire exactement le même manifeste de 81 emplacements à partir des mêmes 41 enregistrements. Aucun enregistrement n’est remplacé.

## Admission de l’inventaire

- Source qualifiée : `daca980d071ca43e1b1a2656bd7d34f39136dc9c`.
- Tête admise : `113fd49ef7154a796a44e48d518799c0e2e1127f`.
- [Génération officielle réussie, tentative 1](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48477372179).
- 6 686 entrées ; dix fichiers modifiés depuis la source de l’admission précédente, aucun ajout ni retrait dans l’inventaire, aucune ressource native modifiée.
- Empreinte indépendante : 6 317 fichiers, 202 365 028 octets, identique au journal officiel.
- Deux revues indépendantes des octets et une revue de composition ont réussi. Les 39 fichiers précédemment courants sont archivés à l’identique ; 61 841 fichiers hors dossier d’admission sont préservés.
- [Inventaire, reçus bruts et décisions d’admission](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/qa/current-integration-20261208).

## Qualification de la PR

**La CI complète de la tête 113fd49e est en cours. La fusion attend son résultat.**

La qualification précédente de 37489611 a terminé avec 51 workflows réussis sur 53 : les deux échecs concernaient la lecture audio pendant son écriture et le démarrage du second client Isles. Ces résultats restent des preuves historiques ; ils ne sont pas transférés à cette nouvelle tête. La génération officielle du nouveau candidat a également exécuté les 86 régressions fusionnées et les 16 contrôles de portée avec succès.

## Aperçu web distinct

Le nouvel aperçu Vercel `dpl_H77EnoDoniHpNxNJPfPawq1nwSxb`, issu de la livraison `b1d5d76626326cf749312f274d951b87055be869` et de l’origine canonique 98c71781, est **READY**. Compilation, TypeScript et génération des pages ont terminé ; neuf requêtes HTTP ont réussi et sept ressources natives correspondent exactement à leurs empreintes.

Les quatre changements entre 98c et daca concernent la QA et la provenance audio. La comparaison avec la tête finale et la branche principale accompagne la livraison. Cet aperçu n’est pas la mise en production.

## Limites conservées

Les tests de code, la compilation et les comparaisons d’octets ne constituent pas une validation artistique 1:1. Les ajustements visuels de chaque biomask, les prothèses visibles et leurs poses, les parcours complets encore partiels et les campagnes de validation des animations demeurent explicitement suivis dans l’audit. Aucun système ne devient « terminé » au seul motif que son catalogue est enregistré.

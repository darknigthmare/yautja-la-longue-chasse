# V260 — propriétaire de la présentation Canopy

Le test exécute la déclaration réelle `drawTraversalWorldV231`, sa WeakMap de
module, les helpers réels de sélection du transport stationné et le vrai pas
de transition Canopy. Les déclarations sont extraites par AST sans changer
leur contenu, sur le modèle des tests de renderer existants.

Une zone élite minimale fait appeler les callbacks réels du personnage et du
transport stationné. Les fonctions de dessin terrain et véhicule sont des
observateurs ; elles ne simulent ni ne remplacent la gestion de progression
par le propriétaire. Aucun téléchargement d'assets n'est nécessaire.

Les trois tests couvrent activation, maintien ouvert à vitesse nulle, sortie,
repli, remontée continue, pause par tick figé, mouvement réduit, retour à un
tick antérieur, indépendance de deux canvases et vidage du cache lors d'un
changement de modèle. L'état de simulation reste identique avant/après dessin.

`verification.json` conserve les empreintes exactes avant/après l'exécution
finale et les résultats. Le premier passage reste dans `tests-initial.tap`.
Ce contrôle complète la recette navigateur des images ; il ne constitue pas
un test de pixels ni un parcours complet de campagne.

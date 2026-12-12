# The Isles — revue visuelle du 12 décembre 2026

Captures de jour (midi, interface masquée, chasseur au calme), Chromium sans écran, WebGL logiciel (SwiftShader).
Commande : `node scripts/perf-isles-archipelago-v1.mjs --review [--sites a,b] --output <dossier>`.
La revue complète a porté sur les 102 lieux nommés ; ce dossier garde dix lieux, avant et après correction.

## Défauts relevés

| Lieu | Avant | Après |
|---|---|---|
| 10.1 Coral Key, 10.4 Le ponton, 10.5 Le phare (The Shallows) | Lieu noyé : le lagon central de l'îlot recouvrait le village, le camp et le phare ; rien à l'écran que de l'eau. | Chaque lieu repose sur une caye de sable ; l'eau reste libre autour pour les bateaux et les bouées sonar. |
| 10.2 Les mangroves et les passes | Nappe d'eau vide. | Bouquets de palétuviers et roselières, avec des passes ouvertes. |
| 10.5 et 7.4 « Le phare » | Un camp ordinaire, sans tour. | Une tour de phare de 33 m, sa maison de gardien, son rocher. |
| 2.4, 4.3, 4.6, 5.1, 11.1 (villes et villages) | Volumes unis gris ou rouges, sans façade ni toiture lisibles. | Étages, travées de fenêtres et couronnement sur les façades ; acrotère, joints et édicules sur les toits plats ; rangs de tuiles sur les toits rouges. |

## Ajouts de contenu vérifiés à l'écran

- `after/le-banni-solana-11.2.png` : Le Banni, chasseur Bad Blood ennemi (prime du clan), debout sur les terrasses de Solana à cinq mètres du joueur. Il est dessiné avec le volume simple d'un chasseur, en armure rouge sombre, plus grand que le fermier visible en bas à droite. Son combat n'a pas été joué dans cette recette.
- La prime « La Veuve » est rétablie sur le ponton 10.4, maintenant au sec (non capturée).

## Restant, non corrigé ici

- Les emprises de bâtiments en diagonale gardent un bord en escalier (grille de tuiles).
- La lave du volcan (3.1) est un aplat orange sans relief.
- Les tours des phares et les piliers n'ont pas de fini propre.
- La mesure de fréquence d'images n'a pas été refaite après l'ajout du fini des bâtiments.

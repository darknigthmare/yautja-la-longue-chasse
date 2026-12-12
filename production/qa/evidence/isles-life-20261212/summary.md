# The Isles · plus de faune, de gens et de détails (12 décembre 2026)

Commande : `node scripts/perf-isles-archipelago-v1.mjs --review --sites 14.4,13.3,7.1,9.3,12.1,10.4,11.2 --animal zebre,phacochere,renne,renard-arctique,poney-des-landes,tapir,ragondin,barracuda,raie,mouton --output <dossier>`
(Chromium, rendu logiciel SwiftShader, midi en jeu, interface masquée). Le détail par lieu est dans `review.json`.

## Vu à l'écran

| Capture | Ce qu'on voit |
|---|---|
| `review-14.4-zebre.png` | un zèbre gris clair au point d'eau de Tallgrass |
| `review-14.4-phacochere.png` | deux phacochères au même endroit |
| `review-7.1-poney-des-landes.png` | cinq poneys aux robes différentes sur la lande de Highland Isle |
| `review-11.2-mouton.png` | un mouton (volume clair) sur les terrasses de Solana |

## Pas vu pendant cette prise

Rennes et renard arctique (13.3), tapir (9.3), ragondins (12.1), barracudas et raie (10.4) : aucun n'était actif près du chasseur
au moment de la capture (tapir nocturne, ragondin à l'aube et au crépuscule, tirage des cellules). Leur place de départ est
vérifiée par les tests (`tests/isles-fauna-v1.test.mjs`), pas par une image.

## Limite connue

Zèbres, poneys et rennes empruntent le modèle du cerf, bois compris : seule la robe et la taille les distinguent. Il n'y a pas de
modèle de cheval dans le jeu ; c'était déjà le cas des chevaux sauvages de Redmesa.

## Épreuves du masque sur le panneau des contrats

Commande : `node scripts/perf-isles-archipelago-v1.mjs --review --sites 7.3,14.2 --board --output <dossier>`.

| Capture | Panneau lu avec G au repaire |
|---|---|
| `trial-board-tallgrass-14.2.png` | trois contrats, puis « Épreuve du regard : garde forestier, pris à hauteur d'yeux. · 130 » |
| `trial-board-highland-7.3.png` | trois contrats, puis « Épreuve du regard : contrebandier, pris à hauteur d'yeux. · 130 » |

Non joué dans le navigateur : la mise à mort qui remplit une épreuve (vérifiée par les tests de `tests/isles-archipelago-hunt-v1.test.mjs`).
Défaut vu et laissé : en bas à gauche, la ligne du journal passe sous les boutons d'action.

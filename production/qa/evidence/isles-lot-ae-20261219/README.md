# Preuves — The Isles, lot AE : la grille de level design en jeu

Recette : `node scripts/qa-isles-lot-ae-20261219.mjs` (IslesModeV1 de production, Chromium sans écran, rendu logiciel
SwiftShader, 960 × 540). Le chasseur est porté par les crochets de recette sur un point de la grille de Halcyon Cay ;
la simulation tourne 4,5 s ; la capture est prise. `verification.json` garde, pour chaque scène, ce que la grille lit
(`here`), le texte de la carte lu dans la page (`hud`) et les erreurs de page (aucune).

| Capture | Ce qu'elle montre | Ce qu'elle ne montre pas |
| --- | --- | --- |
| `perchoir.jpg` | Le chasseur au bord sud de la corniche nord, de jour. Carte en bas à gauche : « Perchoir · Corniche nord · 11 m · vue sur le parc entier par-dessus le mur nord · embuscade prête ». | La hauteur écrite est 18 m ; le jeu en mesure 11 à cet endroit. Aucun garde dans le champ : ni la vue réduite ni la frappe ne sont jouées. Le chasseur a été posé là, il n'y est pas monté. |
| `alarme.jpg` | À 17 m du chenil, de jour, masque porté : « Bio-mask · alarme · Chiens du chenil · être vu ici monte l'alerte de 1 », liseré d'alerte. | L'alerte reste à 0 : personne ne voit le chasseur. La montée de l'alerte n'est prouvée que par les tests. Le chenil est caché par les arbres. |
| `extraction.jpg` | À l'ancre de l'embarcadère : « Extraction · Bateau privé vers Verdant · Y : appeler le vaisseau ». La carte existante de l'arrêt de bateau est affichée dessous. | Le vaisseau n'est pas appelé. Le point est l'ancre de la zone 8.4, pas un ponton dessiné. |
| `traversee.jpg` | Au milieu du sentier de la corniche (ligne entre les ancres 8.4 et 8.1) : « Bio-mask · sentier à couvert : le relief vous cache, le sol tassé étouffe vos pas. » | Aucun sentier n'est dessiné sous le chasseur : le tracé est une ligne droite entre deux ancres. L'effet sur le pas et le bruit n'est pas visible. |
| `nuit-projecteur.jpg` | À 23 h, à 20 m du poste du portail : « Bio-mask · alarme · Poste du portail · être vu ici monte l'alerte de 1 ». Ce projecteur ne compte que la nuit. | Image très sombre : ni le poste ni le faisceau ne se distinguent. De jour, au même endroit, c'est le chenil voisin qui s'affiche (`alarme.jpg`). |
| `nuit-perchoir.jpg` | La même corniche à 23 h, la même carte de perchoir. | Rien de plus que de jour. |

Les cartes des scènes d'histoire (« Ouverture de saison », « Le cordon ») et la carte « Cordon d'ARGOS » visibles sur
les captures sont celles du jeu, sans rapport avec le lot.

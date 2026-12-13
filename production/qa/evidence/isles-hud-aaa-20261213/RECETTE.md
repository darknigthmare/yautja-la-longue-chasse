# Recette · ISLES-HUD-AAA · interface des Îles (13 décembre 2026)

Branche `claude/isles-hud-1797176973`, partie de `origin/main` (`a76b61f33e`).
Parcours : `ISLES_ASSET_ROOT=<public/ d'un dépôt complet> node scripts/qa-isles-hud-aaa-20261213.mjs`
(bundle esbuild de `tests/browser/isles-hud-aaa.fixture.tsx`, serveur HTTP local, Chromium 1243
headless avec SwiftShader, 1280 × 720, `deviceScaleFactor` 1). Le rapport machine est
`verification.json` (13 contrôles PASS, aucune erreur de page).

Les ressources `/game` et `/audio` ont été servies en lecture depuis le `public/` du dépôt
principal (`332343cb2f`), car cette copie de travail est une extraction partielle. Les images
peuvent donc différer légèrement des ressources exactes de `a76b61f33e` ; le code et les styles
exécutés sont ceux de la branche.

## Captures et observations

| Fichier | Écran | Ce qui a été vérifié à l'œil |
| --- | --- | --- |
| `01-hub-menu.png` | Hub des Îles | Cartes au rayon 12 px, titres en capitales, bouton principal clair (contraste sombre sur vert pâle), champs lisibles. Aucun débordement. |
| `03-hud-isometric.png` | HUD en jeu, vue isométrique, chasse libre de Verdant, au repos | Boussole sous la barre du haut (cap 315, lettres N/NO/O), état « Calme », jauges segmentées Santé/Énergie/Endurance avec pourcentage, arme et compteur en bas à droite. Le chargement du modèle du chasseur dépasse le délai de calme : la capture montre déjà l'état atténué (`data-isles-hud-*="dimmed"`). Les jauges natives de la fiche « État du chasseur » restent dans le DOM pour les lecteurs d'écran mais ne sont plus dessinées en double. |
| `04-hud-calm-dimmed.png` | Même scène, calme prolongé | Fiche, contrats, boussole, jauges et arme atténués (opacité 0,38) mais lisibles. L'état pleinement lumineux est visible dans `05` dès qu'un coup arrive. |
| `05-hud-combat-damage.png` | Coup reçu | Coup injecté par l'entrée de dégâts de la scène (`free.mitigateDamageV268`, source placée 12 m à l'est). L'arc rouge apparaît en bas à droite, du côté où le Prédicateur est affiché ; état « Engagé · 1 » ; marque « ▲ Engagé » au-dessus du corps (lecture du biomasque en ligne). Santé 80 % après le coup. |
| `05b-hit-marker.png` | Marqueur d'impact | Frappe réelle (touche E) sur un braconnier placé à 1,2 m devant le chasseur : santé 180 → 150. Marqueur en X au centre. Capture faite en `prefers-reduced-motion: reduce` (marqueur statique) et en retenant les images d'animation suivantes le temps de la capture seulement. |
| `06-banner-trial-medal.png` | Bandeau de transition | Ligne « Épreuve de la canopée : 38.4 s · médaille d’or, honneur + 150. » ajoutée au journal de la scène : bandeau « Médaille d’or · Canopée · 38,4 s · Honneur + 150 », losange à trois barres (le rang se lit aussi par le nombre de barres). Le bandeau ne recouvre ni la boussole ni le chasseur. |
| `07-pause-settings.png` | Menu pause | Fond flouté, titre, point de vue en contrôle segmenté, groupe « Interface en chasse » (Contextuelle / Toujours visible, taille des relevés, effets de lentille), bouton principal et secondaire. Après Tab, le focus reste dans la boîte de dialogue (anneau jaune visible). |
| `08-map.png` | Carte (M) | Les relevés en jeu sont masqués pendant la carte ; marques nettes sur fond sombre. |
| `09-panel-wristcomp.png` | Wristcomp et terrain (I) | En-tête fixe, sections séparées, intertitres ambrés, boutons désactivés distincts. Le panneau ne chevauche pas les jauges. |
| `10-hud-first-person.png` | Vue subjective mobile | Les jauges du canevas biomasque existant restent seules (pas de doublon) ; la boussole et l'état se placent sous les commandes de regard ; arc de dégât et bordure rouge de santé critique (16/160 lors de cette exécution : le braconnier continue de tirer). |
| `11-hud-archipel.png` | Archipel entier | Barre du haut sur une ligne, boussole placée sous elle par mesure (ResizeObserver), contrats du jour et prime à droite. |
| `12-outcome-reverse.png` | Écran de fin de chasse inversée | Résultat imposé par l'état QA du match (`match().outcome`) pour atteindre l'écran. Titre, ligne de résultat, statistiques en chasse fixe, bouton principal. Le HUD en jeu est masqué derrière l'écran de fin. |

## Limites constatées

- Écran de chargement : le texte « Ouverture de l’archipel… » a été observé dans le DOM, mais la
  génération finit avant la capture ; aucune image de chargement n'est conservée.
- Le coup reçu de `05` et le bandeau de `06` passent par les chemins réels de la scène, mais leur
  déclencheur est injecté (position de la source, ligne de journal). L'écran `12` est atteint en
  imposant le résultat.
- Les sous-titres (lignes de la salle) et les bandeaux de mission sont couverts par les tests
  unitaires, pas par une capture : il faudrait une salle à plusieurs ou une mission menée à terme.
- Vérification visuelle sur un seul format (1280 × 720) ; la mise en page mobile existante est
  conservée mais n'a pas été recapturée.

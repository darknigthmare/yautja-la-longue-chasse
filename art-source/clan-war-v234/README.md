# Assaut latéral — sprites V234

## Décor et sol du champ de bataille

Le lot contient aussi un atlas original de huit éléments environnementaux,
`terrain-kit-original.png` (1774 × 887 RGBA). Le script `extract-terrain.mjs`
effectue uniquement des découpes géométriques de pixels existants, sans
redessiner les ressources. Rectangles, alpha, pivots et empreintes des huit
sorties sont consignés dans `app/game/data/clanWarTerrainArtV234.json`.
Le prompt exact est conservé dans `terrain-generation-prompt.json`.

`ground-jungle-original.png` (1254 × 1254 RGB) est la texture de terre et mousse
utilisée par le RTS. Son prompt et son empreinte sont dans
`ground-jungle-provenance.json`. La copie runtime est identique à l'original.
Ces décors sont des créations du projet ; ils ne sont pas déclarés reproductions
d'environnements officiels. Le raccord des bords de la texture reste à qualifier
visuellement dans la version finale du champ de bataille.

## Lot produit : variantes masquées U07 et U14

Quatre planches nouvelles ont été générées avec l'outil intégré le 4 décembre
2026. Elles représentent des variantes **masquées** des créations originales
W3-U07 (Lanciers de seuil) et W3-U14 (Tireur de plasma mesuré). Elles reprennent
le costume de leur rôle avec un biomask technique fermé. Ce changement est
explicite : elles ne sont pas déclarées reproduction 1:1 des portraits démasqués,
ni personnages officiels certifiés.

| Planche | Dimensions | Poses |
| --- | --- | --- |
| `u07-right-original.png` | 1448 × 1086 RGBA | 4 marche + 4 garde, vers la droite |
| `u07-left-original.png` | 1448 × 1086 RGBA | 4 marche + 4 garde, vers la gauche |
| `u14-right-original.png` | 1448 × 1086 RGBA | 4 marche + 4 garde/visée, vers la droite |
| `u14-left-original.png` | 1448 × 1086 RGBA | 4 marche + 4 garde/visée, vers la gauche |

Les quatre fichiers runtime sont les copies exactes des originaux sous
`public/game/clan-war/v234/assault/`. Aucun miroir ni retouche raster n'a été
appliqué. Les orientations ont été générées séparément. Le lot représente
**32 poses**, et non 32 animations complètes. Aucune animation d'attaque n'est
livrée par ce lot. Les poses de garde ne doivent pas être rebaptisées attaque.

Le manifeste `app/game/data/clanWarAssaultArtV234.json` fournit huit entrées :
chaque rôle/orientation possède une séquence `walk` à 8 images/seconde et une
séquence `idle` à 4 images/seconde. Les rectangles individuels suivent les
séparations réelles entre les personnages, y compris les poses de U14 gauche
qui dépassent légèrement une grille nominale. Les pivots sont locaux au rectangle,
avec un centre corporel estimé dans la bande de taille et un appui vertical
mesuré sur l'alpha. La référence corporelle nominale est 470 pixels ; le bâton
de U07 est exclu de la hauteur corporelle.

### Vérification artistique et technique

- Les sorties ont été inspectées visuellement à leur retour : silhouettes
  entières, casque fermé, mains, staff et canon visibles, phases de marche
  distinctes et garde sans cible ni contact.
- Les quatre fichiers contiennent un alpha réel : 65,2 à 67,2 % des pixels
  sont entièrement transparents. Les fonds ne sont pas des damiers peints.
- Dimensions, empreintes SHA-256, rectangles et pivots sont consignés dans
  `sprite-qa.json`. Les prompts exacts réussis sont dans
  `generation-success-prompts.json`.
- Quelques franges colorées très fines restent visibles autour de certains
  contours à la taille native ; ce lot requiert encore une revue artistique
  dans le rendu du jeu. Il n'est pas marqué `humanArtValidated` ou
  `canonCertified`.
- Le canon de U14 est sur l'épaule gauche anatomique, côté proche dans la vue
  gauche et côté éloigné dans la vue droite. Il ne tire pas dans ces planches.

## Tentatives U01 antérieures, sans sortie

Le 4 décembre 2026, deux appels au générateur intégré ont été tentés pour U01,
orientation droite, marche et geste d'entraînement au bâton. Les deux appels
ont été refusés par le contrôle automatique du générateur : HTTP 400,
`moderation_blocked`, étape `output`, catégorie `other`. Aucun fichier image
n'a été produit par ces deux tentatives. Aucun sprite U01, alpha U01 ou mouvement
U01 ne peut donc être compté comme généré ou validé.

Le second appel avait simplifié la scène en gestes d'entraînement sans cible,
contact, blessure ni sang, avec seulement la présentation de projet comme
référence. Il a également été refusé. Les relances sur ce contenu ont été
arrêtées ; aucun autre modèle ou chemin API n'a été employé pour contourner
le refus. Les prompts exacts et identifiants de requête sont conservés dans
`generation-prompts.json`.

## Références inspectées

- `public/game/p0-sprites-20261113/units/u01-u06.png` : identité originale U01
  en haut à gauche, avec bâton court et équipement simple.
- `public/game/p0-sprites-20261113/units/u07-u12.png` : identité originale U07
  en haut à gauche, lancier.
- `public/game/p0-sprites-20261113/units/u13-u18.png` : identité originale U14
  en haut au centre, canon d'épaule.
- [NECA, Jungle Hunter](https://store.necaonline.com/products/predator-ultimate-jungle-hunter-7-scale-action-figure)
  : anatomie et équipement sous licence, référence de recoupement distincte
  des créations originales du projet. Photo consultée localement, pas copiée
  comme ressource de combat.
- [NECA, City Hunter](https://store.necaonline.com/blogs/news/shipping-this-week-predator-2-ultimate-city-hunter-action-figure)
  : arsenal et incarnation 1990.
- [IllFonic, The Predator](https://predator.illfonic.com/the-predator/)
  : silhouettes Hunter/Scout/Berserker et fonctionnement des armes.

Le guide local `docs/yautja-visual-fidelity-rule.md` et le guide de développement
ont été lus. Le guide upstream `create-game-assets` au commit épinglé par
`docs/gamedev-skill-sources.json` n'était pas accessible via la consultation web.

## Contrat initial non achevé

Trois rôles U01/U07/U14, deux orientations générées indépendamment et huit
poses par orientation (quatre marche, quatre attaque), soit six planches et
48 poses. Le contrat proposé attend une transparence réelle, quatre colonnes
et deux lignes, des pivots au sol mesurés et une taille corporelle homogène.
Le retournement automatique n'est pas acceptable pour les équipements
asymétriques. Une adaptation originale ne constitue pas une reproduction
canonique certifiée 1:1.

Le contrat initial de six planches avec attaques n'est pas achevé. Le lot masqué
réalisé ensuite livre quatre planches de marche/garde. Les références existantes
ne sont pas rebaptisées animations et les refus U01 restent documentés.

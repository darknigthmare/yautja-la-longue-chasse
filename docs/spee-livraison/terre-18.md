# SPEE 18 · Traverser à plusieurs hauteurs

## Marcher sur la Terre

Après le débarquement, avance avec **ZQSD** ou **WASD**. Garde **Maj** pour courir. Une rampe qui rejoint le sol permet de monter sur une passerelle, de traverser un pont ou de gagner une toiture. Le masque affiche **Pont**, **Toiture** ou **Relevé PLY**, la hauteur au-dessus du relief et l’altitude du pilote. Lorsque le bras de caméra rencontre une paroi ou un plafond, la vue passe temporairement à hauteur des yeux.

Un pont peut offrir deux itinéraires aux mêmes coordonnées. Engage-toi par une extrémité pour emprunter le tablier. Sur terre ferme, aborde le même ouvrage par le côté pour passer dessous, entre les piles. Un plafond bas, un garde-corps, une pente excessive ou un bord sans marche accessible arrêtent le déplacement. Une façade verticale ne donne pas accès au toit.

**R** reprend les changements de direction enregistrés vers la navette. Le pilote redescend par un accès praticable avant de remonter à bord. Un obstacle rencontré sur le retour rend la main au joueur.

## Appeler le treuil

1. Place-toi sur une partie stable et assez large du niveau choisi, à l’écart d’un bord et des murs.
2. Appuie sur **H**. Le jeu vérifie l’appui, la verticale du câble et le dégagement de la coque. Si un autre niveau couvre ta position, avance jusqu’à une zone dégagée puis rappelle la navette.
3. La navette rejoint un point situé 16 m au-dessus de l’appui. Le câble suit le vent et les mouvements du treuil. **H** ou **X** interrompt la récupération avec retour de sécurité. Une récupération complète reprend le vol depuis la hauteur atteinte.

Le rappel depuis un niveau surélevé reste à la verticale du pilote. Une recherche de repli sur la carte seule pourrait désigner le niveau inférieur. Le posé de la coque exige toujours une aire terrestre libre. La Terre reste protégée du forage.

## Deux parcours avec les données intégrées

| Zone | Départ et arrivée en degrés décimaux | Tracé de référence |
| --- | --- | --- |
| Singapour | 1,2891904 N, 103,8610012 E vers 1,2855247 N, 103,8608712 E | `w21.0`, 405,66 m sur la ligne centrale |
| Riviera | 43,7430535 N, 7,4311381 E vers 43,7429486 N, 7,4307680 E | `w156242231.0`, 32,01 m sur la ligne centrale |

Ces points repèrent les extrémités des ouvrages. Choisis une aire libre sur la rive pour la pose. Le test de Singapour suit les quatre nœuds du tracé en 1 310 pas de 31 cm au plus. Les appuis se suivent sur toute la longueur, dont 256,38 m au-dessus de cellules d’eau selon le masque du jeu. Ces distances caractérisent les données intégrées. Elles ne constituent pas une mesure topographique de la hauteur des ponts.

## Surfaces, données et limites

- **Ponts OSM.** Les extraits intégrés et les tuiles vectorielles exploitent les voies marquées comme ponts. La ligne et la largeur disponibles guident le rendu. Le jeu estime le profil à partir de la longueur et du relief aux deux extrémités, avec une surélévation plafonnée à 5,20 m. Il ajoute un tablier de 36 cm, des parapets de 92 cm sur les voies assez larges et des piles sur les longues portées. Ces dimensions, l’emplacement des piles et les raccords aux bords des tuiles restent approximatifs.
- **Toits.** Les pentes utilisent les mêmes triangles que le rendu des deux pans, des croupes et des pyramides. Les cours restent ouvertes. Les hauteurs manquantes et les profils sans attributs de toiture reposent sur les règles décrites dans [Terre 17](terre-17.md). La coque en approche conserve une marge sur la hauteur maximale du bâtiment.
- **Relevés locaux.** Sélectionne tes [fichiers PLY](ciel-et-terrain.md#ajouter-ses-relevés-photogrammétriques) avant le débarquement. Un rayon vertical identifie la surface accessible sous les pieds. La pente limite est de 35°. Le pilote peut franchir une marche de 24 cm. Le déplacement est subdivisé tous les 40 cm au plus. Une sonde de 42 cm de rayon contrôle le volume du corps jusqu’à 2,40 m, y compris les murs et les surfaces supérieures. Les limites de lecture et de mémoire de SPEE 17 restent en vigueur.
- **Reprise.** Une position surélevée et les virages du trajet conservent leur niveau. La reprise vérifie l’appui contre les données présentes. Un lot local absent ou remplacé peut imposer un retour en vol de sécurité aux mêmes coordonnées. Le jeu ne stocke pas les fichiers PLY dans la sauvegarde.

La précision varie avec les données disponibles. Les rampes, escaliers et toits doivent réellement se rejoindre dans le modèle. Le jeu ne génère pas d’intérieurs ni d’escaliers fictifs pour chaque bâtiment. Les données cartographiques proviennent notamment des contributeurs d’[OpenStreetMap](https://www.openstreetmap.org/copyright), sous ODbL.

## Vérification hors ligne

Avec Node 24, depuis la racine du dépôt, ces commandes couvrent les surfaces superposées, les surplombs, les bords, les piles, les parapets, la reprise, le treuil et les tuiles vectorielles. Adapte le chemin de Chromium à ton installation.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-{earth-levels,planet-vector,scan-contacts,planet-recall,winch-clearance}.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --experimental-strip-types --test --test-isolation=none tests/spee-{earth-uhd,osm-import}.test.mjs
```

La scène WebGL synthétique de contrôle affiche ensemble les toits, la passerelle, les arbres et une face PLY colorée. Elle compare le rendu avec et sans chaque couche, vérifie que le niveau de la passerelle correspond au profil attendu et contrôle la libération des contacts. Elle complète les tests de trajet sur données OSM.

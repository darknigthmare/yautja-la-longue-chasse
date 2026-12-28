# SPEE 17 · Du relevé terrestre au contact

## Piloter sur un site relevé

Au-dessus de la Terre, ouvre **Relief local** puis **Photogrammétrie locale**. Choisis tes fichiers PLY ou leur dossier. Le [guide des relevés](ciel-et-terrain.md#ajouter-ses-relevés-photogrammétriques) décrit le nom des fichiers, le format binaire, les axes et les niveaux de détail. Les données restent sur ton appareil.

Approche sans changer la caméra. Dans **Affichage et performances**, la ligne **Relevés PLY** affiche le nombre de maillages actifs, le nombre en cache, la mémoire suivie et les triangles actifs. Un relevé peut rester en mémoire derrière toi. Dès qu’il est actif, ses faces comptent aussi dans les contrôles de passage.

- En vol bas, la sonde de coque de 9 m de rayon vérifie toute la colonne au-dessus du terrain. Un surplomb peut interdire l’atterrissage et le rappel.
- À pied, le gabarit vérifie un rayon de 42 cm, entre 28 cm et 2,40 m au-dessus du sol. Une poutre plus haute peut laisser passer le pilote. Un mur vertical coupe la marche et empêche de regagner la rampe à travers la paroi.
- Le treuil vérifie le passage de la charge et du câble pendant le mouvement. Une nouvelle face peut annuler une insertion ou imposer une remise en vol de sécurité.
- **Retirer les PLY** supprime les contacts du lot. Les obstacles OSM, les bases et le relief restent actifs. La Terre reste protégée du forage.

Dans SPEE 17, le pilote marche sur le relief terrestre. [SPEE 18 ajoute les niveaux praticables](terre-18.md) sur les ponts, les toits et les maillages PLY accessibles. Les contrôles utilisent les triangles des relevés et des gabarits de sécurité. Ils ne simulent ni la déformation de la coque ni chaque pièce mobile du vaisseau.

## Lire les bâtiments et les arbres

Les tuiles vectorielles déjà chargées pendant l’approche fournissent aussi les parcs, bois, pelouses, vergers, broussailles et arbres individuels lorsque leur source les publie. Le jeu réutilise la même requête réseau. Il découpe les contours aux bords de tuile, conserve les cours et attribue chaque arbre de bordure à une seule tuile.

Avec un extrait local XML ou JSON compatible, les attributs géométriques peuvent préciser les étages, la hauteur libre sous bâtiment, les matériaux et les couleurs. Les combles à deux pans, à croupes et en pyramide suivent les empreintes rectangulaires complètes. Le faîtage conserve la hauteur totale. Les polygones complexes, les contours coupés et les cours gardent une toiture plane. En approche, les volumes, façades et auvents utilisent des niveaux de détail progressifs. Pour la sécurité aérienne, le toit OSM garde sa hauteur maximale sur toute l’emprise.

Les arbres relevés occupent leurs coordonnées. Ailleurs, le jeu estime la végétation selon la latitude, le climat, le relief, l’eau et l’usage du sol. Les vergers forment des rangs, les broussailles restent basses et les pelouses cartographiées n’engendrent pas d’arbres aléatoires. La forme régionale des eucalyptus, les essences, les couronnes et le bâti sans attributs restent des estimations. Les arbres n’interdisent pas un posé.

## Limites de chargement

| Couche | Limite |
| --- | --- |
| PLY local | 1 lecture, 5 sites proches, 8 maillages et 20 Mio en cache, géométrie et index de contacts compris |
| Index spatial par PLY | Au plus 917 504 octets pour 131 072 faces, sans copie des sommets |
| Tuile vectorielle | 2 000 bâtiments, 12 000 sommets de bâti, 2 000 segments de voirie, 256 surfaces végétales, 4 096 sommets de végétation et 512 arbres individuels |
| Bâti rendu | 90 cellules, 20 Mio de géométrie, au plus 3 cellules terminées par image |
| Végétation | Secteurs d’environ 55 m, 48 arbres ou arbustes par secteur, 3 secteurs préparés par image au plus |

Le plafond PLY exclut le fichier en cours de lecture, les tableaux temporaires et les copies du pilote graphique. Le moteur prépare l’index par étapes annulables. Quand un niveau plus précis arrive, sa géométrie et ses contacts prennent le relais ensemble. Les tests de collision utilisent une hiérarchie de boîtes englobantes puis les faces candidates dans le repère local WGS84. La rotation de la caméra n’efface aucun contact.

La couverture dépend des relevés disponibles. L’essai local de la tuile de Berlin `14/8801/5371` conserve 929 bâtiments et 1 527 segments de voirie. Il identifie 41 parcs, 14 bois et 12 pelouses. Cette version de la tuile ne précise aucun arbre individuel. Ces chiffres décrivent l’échantillon testé, sans garantir les futures versions du fournisseur. Les données OSM sont attribuées aux contributeurs d’[OpenStreetMap](https://www.openstreetmap.org/copyright) sous ODbL.

## Vérifier hors ligne

Avec Node 24, depuis la racine du dépôt, ces commandes couvrent notamment les profils de toit, le passage sous une travée, les trous de polygones, le chargement à la limite du nombre de faces et le franchissement de l’antiméridien. Pour les deux essais Chromium, adapte le chemin du navigateur si besoin.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-{scan-contacts,scans,planet-city,planet-vector,woodland}.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --experimental-strip-types --test --test-isolation=none tests/spee-{earth-uhd,osm-import}.test.mjs
```

La scène WebGL utilise une petite zone de test synthétique, trois formes de toit, plusieurs types de végétation et une face PLY colorée. Sur la capture de contrôle à 800 × 450, masquer successivement le bâti, la végétation et le relevé modifie respectivement 67 342, 53 603 et 7 131 pixels. La sonde de 50 cm détecte la face à 7,025 m. Le contrôle vérifie aussi la libération des contacts. Le nombre de pixels peut varier selon le pilote graphique.

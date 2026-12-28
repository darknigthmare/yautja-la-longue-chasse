# SPEE 16 · Ciel, végétation et relevés locaux

## De la côte à la canopée

Depuis la Terre, survole **43,7308° N, 7,4116° E**. Descends sous 200 m et tourne la caméra. Le jeu place les arbres du relevé de la Riviera puis complète les parcs en respectant les cours intérieures et les chaussées. Dans **Affichage et performances**, la ligne **Arbres** indique combien d’arbres sont envoyés au rendu, combien restent en mémoire et combien de secteurs ont été préparés.

À **3,27° S, 60,26° O**, en Amazonie, observe les cimes à hauteur de marche. Dans les Alpes, vers **46,5° N, 8,1° E**, la forêt se raréfie en altitude. Le lieu, le relief, la saison et la présence d’eau guident six silhouettes de végétation. Leur répartition reste une estimation hors des positions relevées. Les plantations sont décoratives et les critères de sécurité de la navette restent inchangés.

En vol bas, le moteur prépare les secteurs dans toutes les directions, en commençant sous la coque. Chaque secteur mesure environ 55 m de côté. La préparation traite au plus trois secteurs par image et contrôle le temps passé après chacun. Le rendu écarte les arbres hors champ, réduit le détail vers 62 m puis les fait disparaître entre 171 et 224 m. Au-dessus de 380 m de garde au sol, les secteurs sont libérés. Lorsqu’un relevé urbain arrive, le moteur conserve les secteurs voisins et remplace les secteurs touchés dès que l’index des routes et des bâtiments est prêt.

## Lire le ciel avant une extraction

La météo et les avertissements du treuil utilisent le même modèle, la même date de mission et l’altitude du sol au point considéré. La météo est simulée. La pluie et la neige suivent le vent et le déplacement de la caméra. Les particules s’effacent à grande vitesse, en altitude, dans les abris reconnus et en vision thermique. Le brouillard et l’orage modifient la visibilité, les éclairs éclairent le sol et les surfaces humides renvoient davantage la lumière.

Quatre échantillons de terrain estiment l’ouverture du ciel et la couleur de la lumière diffuse renvoyée par l’environnement. Une vallée boisée et un plateau enneigé éclairent ainsi la coque différemment. Cette estimation locale n’intègre pas le rebond de lumière sur chaque bâtiment.

Dans **Affichage et performances**, la ligne **Nuages** donne la résolution du calque, le nombre de pas et les réutilisations de l’image intégrée. À basse altitude, le profil adaptatif ajuste le calcul entre 14, 10 et 7 pas en conservant la même cible mémoire. Les deux profils fixes utilisent 8 ou 24 pas. Si WebGL 2 expose les chronomètres GPU, le jeu interroge un seul résultat différé à la fois. Si la mesure manque ou tarde, il utilise la durée des images. À vue immobile et par temps calme, le calque peut être réutilisé pendant moins de 1/30 s. La houle et les mouvements de la végétation restent indépendants.

## Ajouter ses relevés photogrammétriques

1. Prépare des fichiers PLY binaires triangulés en mètres. Utilise un repère local **est, nord, haut** centré sur l’ancrage géographique de chaque fichier.
2. Nomme les fichiers `latitude_longitude_altitude_niveau.ply`. Par exemple, `43.73_7.42_2.2_1.ply` situe le niveau intermédiaire à 43,73° N, 7,42° E et 2,2 m d’altitude. Donne le même ancrage aux niveaux d’un même site. Le niveau 0 est le plus léger, le niveau 2 le plus détaillé.
3. À bord, ouvre **Relief local** puis **Photogrammétrie locale**. Choisis un dossier ou plusieurs fichiers. La sélection remplace le lot précédent. Les fichiers restent sur l’appareil.
4. Approche du site. La lecture commence dans un rayon de 2,1 km. Le maillage apparaît progressivement entre 1 850 et 1 450 m de distance. Les niveaux 1 et 2 prennent le relais vers 810 et 270 m à l’approche. La ligne **Relevés PLY** affiche les relevés actifs, le nombre en cache et la taille de leurs tableaux géométriques. **Retirer les PLY** libère la sélection.

| Paramètre | Format ou plafond |
| --- | --- |
| En-tête | `binary_little_endian 1.0`, 4 096 octets maximum |
| Sommets | `x y z` en float32, `red green blue` en octets sRGB, 65 535 sommets, rayon de 512 m |
| Faces | `property list uchar int vertex_indices`, triangles uniquement, 131 072 faces |
| Lot | 4 096 fichiers au plus, 4 Mio par fichier |
| Chargement | Une lecture à la fois, cinq sites proches, huit maillages et 20 Mio de données géométriques en cache au plus |

Le moteur lit les noms et tailles avant de décoder les relevés à proximité. Un niveau absent ou endommagé laisse la place à un niveau utilisable. Le survol à plus de 3 km du sol libère les géométries. Le plafond de 20 Mio exclut le fichier en cours de lecture et les copies du pilote graphique. Dans SPEE 16, les maillages ajoutaient une couche visuelle locale. [SPEE 17 ajoute les contacts sur les triangles actifs](terre-17.md) et compte leur index dans le plafond de 20 Mio. Le relief reste la référence du sol praticable. Aucune couverture photogrammétrique mondiale n’est fournie.

## Contrôles reproductibles

Avec Node 24 et Chromium installé, lancer depuis la racine du dépôt.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-{weather-render,woodland,scans,atmosphere,planet-terrain,planet-water,winch-clearance}.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --experimental-strip-types --test --test-isolation=none tests/spee-planet-view.test.mjs
```

Le parcours WebGL couvre la marche, les pluies d’Amazonie, les chutes de neige dans les Alpes, la traversée des nuages, les pôles et une vue de la Terre à 20 000 km. Le test projette un triangle PLY magenta à six mètres au nord du point de vue pour vérifier l’orientation et l’échelle dans les pixels rendus. Cette mire appartient uniquement au test. Les contrôles logiciels de Chromium ne mesurent pas la cadence sur une carte graphique de jeu.

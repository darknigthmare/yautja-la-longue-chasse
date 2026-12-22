# SPEE 11 · Gros plan terrestre

L’atlas permet de descendre à 150 m au-dessus de l’ellipsoïde WGS84. Cette valeur est la hauteur de la caméra dans l’atlas. Le vol jouable mesure séparément la garde au sol. Le point visé reste sous le curseur lors du zoom, ou sous le milieu des deux doigts lors du pincement. Les marqueurs conservent leur priorité de sélection. Si le rayon quitte la Terre au-delà du limbe, l’ancrage est libéré.

`Orbit.inspect(point, altitude)` cadre immédiatement la latitude et la longitude demandées, à 2 500 m par défaut. `globeZoom.ts` calcule le point visé et le nouveau centre dans la géométrie WGS84. La latitude se résout par itération et la longitude par rotation autour de l’axe polaire. La vue ne change pas les données d’insertion.

## Carte embarquée

Le mode initial ne demande aucune tuile réseau. Le jour et la nuit utilisent les images NASA déjà livrées. Le gros plan affine les tracés avec [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) au 1:10 000 000, domaine public. La même géométrie de littoral, de lacs et de cours d’eau sert au vol. Le dessin applique les largeurs de jeu des cours d’eau. Les secteurs OSM intégrés, dont le viaduc, conservent leurs détails et leurs zones cliquables.

Une fenêtre de 257 × 257 points de [NOAA ETOPO5](relief-planete.md) montre le relief et la bathymétrie. Ses couleurs, ombres de pente et courbes de niveau interpolées sont des aides de lecture. L’intervalle de la grille source reste de cinq minutes d’arc, environ 9,3 km du nord au sud. La fenêtre vectorielle de 1 024 × 1 024 pixels adapte son étendue angulaire au grossissement. Le moteur ne dispose pas de plans de rues ou de relevés métriques hors connexion à toutes les coordonnées. Dans une zone à faible relief sans données locales, le gros plan peut donc rester peu détaillé.

## Images satellite facultatives

Le service utilise exclusivement la couche historique `s2cloudless_3857` de 2016, fournie par [EOX::Maps](https://maps.eox.at/). Les [métadonnées WMTS de cette couche](https://tiles.maps.eox.at/wmts/1.0.0/WMTSCapabilities.xml) indiquent la licence [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

> [EOxCloudless](https://cloudless.eox.at/) by [EOX IT Services GmbH](https://eox.at/) (Contains modified Copernicus Sentinel data 2016).

Le jeu adapte les images par assemblage des tuiles, reprojection sur la Terre WGS84, éclairage, raccord aux données embarquées et superposition des éléments de jeu. Aucun JPEG du service n’est inclus dans la livraison. Ces images historiques n’établissent pas l’état actuel des routes, bâtiments ou points d’atterrissage.

L’activation est explicite et limitée à la session. Le serveur `tiles.maps.eox.at` reçoit l’adresse IP et les numéros des tuiles de la zone observée dans le jeu, y compris pendant le survol. Les requêtes HTTPS omettent les identifiants et le champ Referer. Le navigateur peut transmettre son origine pour la vérification CORS. La désactivation annule les lectures, libère la texture et ferme les images mises en cache par le jeu. Le navigateur peut gérer son propre cache HTTP.

La fonction `globeWindow` choisit un niveau 3 à 14 selon la largeur au sol et le cosinus de la latitude. Le niveau 14 représente environ 9,55 m par pixel à l’équateur. La taille d’un pixel projeté ne mesure pas la précision du produit source. Au-delà du niveau maximal, le zoom continue avec les données disponibles. Au-delà d’environ 85,05° de latitude ou d’une vue plus large que 3 500 km, les données embarquées restent seules.

- Une fenêtre contient jusqu’à seize tuiles JPEG de 256 × 256 pixels. Les adresses WMTS suivent l’ordre niveau, ligne, colonne. Les colonnes traversent le méridien de 180°.
- Le lecteur attend 340 ms de stabilité, puis traite les tuiles du centre en priorité. Il ouvre au plus deux requêtes simultanées, limitées chacune à neuf secondes et 256 Kio. Les en-têtes JPEG sont contrôlés avant décodage. Une fenêtre obsolète ne peut pas publier son résultat.
- Une panne totale arrête la série après les premiers échecs. Une reprise est possible après trente secondes. Les pixels manquants laissent apparaître la carte embarquée.
- La limite du cache est de 32 images décodées, soit environ 8 Mio en RGBA8. Les trois rendus partagent un canevas de 1 024 × 1 024 pixels et une texture GPU avec niveaux de réduction. Il faut ajouter la mémoire du canevas, de la texture, des transferts et du navigateur à celle du cache.
- Les images teintent le sol proche sur la distance de vue comprise entre 24 et 380 m, puis restent actives plus loin. Aux pieds du chasseur, le matériau, les contacts, les eaux et les collisions gardent les données du terrain jouable. Le mode thermique garde ses couleurs propres.

## Vérification

Depuis la racine du dépôt sous Node 24, avec Chromium disponible localement, exécuter les contrôles isolés.

```sh
node --test --test-isolation=none tests/spee-globe-detail.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-globe-detail.mjs
```

Le contrôle WebGL utilise les ressources locales du jeu et intercepte les réponses réseau dans Chromium hors connexion. Un JPEG de référence peut être passé en premier argument. Le fichier attendu correspond à [Berlin, niveau 12, ligne 1342, colonne 2200](https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/12/1342/2200.jpg). Dans cet essai, le centre reprend le JPEG fourni et les quinze autres cellules utilisent un motif synthétique. La capture `04b-Berlin-EOX.png` cadre uniquement la tuile de référence. Aucun téléchargement de test n’est automatique.

Une vérification ponctuelle a reçu pour cette image une réponse HTTP 200, un JPEG de 17 947 octets et une autorisation de lecture CORS. Trois cellules voisines ont renvoyé HTTP 404 dans l’environnement de contrôle. La continuité mondiale du service distant reste donc incertaine. Les essais locaux vérifient le maillage mondial NOAA, le Léman, le Nil, l’Himalaya, l’antiméridien, le changement de vue pendant une lecture, les limites du cache et l’ancrage de la molette sur Berlin.

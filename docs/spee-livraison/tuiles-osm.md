# SPEE 11 · Tuiles de routes et bâtiments

La [ville en vol libre](ville-planete.md) peut compléter les extraits intégrés et les cartes importées avec des tuiles vectorielles au zoom 14. Depuis le [lot Terre 1:1](../campagne/SPEE_TERRE_1_1_20261227.md), les cartes en ligne sont actives par défaut. Dans le mode **Cartes embarquées**, aucune requête au service de voirie ne part.

## Voir les rues dans l’atlas terrestre

Dans l’atlas, **Routes et bâtiments en ligne** autorise la demande des tuiles OpenFreeMap du point sélectionné. Le serveur voit les numéros de tuiles et l’adresse IP du navigateur. À 8 500 m d’altitude et en dessous, les demandes suivent le centre de la vue. La même commande désactive le service. Le réglage du fond satellite reste indépendant.

[OrbitSurface.ts](../../app/game/spee/OrbitSurface.ts) compose les tuiles reçues dans une seule texture transparente de 2 048 × 2 048 pixels. Le fond reste visible entre les routes et les toits. Les relevés intégrés et les cartes installées localement recouvrent leurs propres emprises en priorité. Les missions de la Riviera et du viaduc gardent leurs cadrages et leurs repères spécifiques.

En vue rapprochée, le moteur recalcule les tracés dans une fenêtre dimensionnée en mètres. Il recentre cette fenêtre lorsque le regard se déplace suffisamment et la redessine dès qu’une tuile entre ou sort. Les petites rotations réutilisent la texture courante. Le repère tangent de la caméra préserve les positions au fort zoom. Le recadrage améliore la netteté des contours disponibles au zoom 14. La précision des données d’origine reste inchangée.

## Choisir une source en vol libre

À bord dans **Terre entière**, utiliser **Échap** pour ouvrir la pause, puis dérouler **Routes et bâtiments**. La sélection est bloquée pendant une pose et à pied afin de préserver les obstacles déjà présents.

| Choix | Comportement |
|---|---|
| **Dossier** | Indexe les fichiers de l’arborescence locale de type `14/x/y.pbf`. Le navigateur doit prendre en charge la sélection de dossiers. |
| **Tuiles** | Accepte plusieurs fichiers individuels nommés par exemple `14-8801-5371.vector.pbf` ou `14-8801-5371.mvt`. |
| **Activer OpenFreeMap** | Autorise les demandes HTTPS pendant ce vol. Le service voit l’adresse IP du navigateur et les identifiants des tuiles autour de la position ou de la destination. |
| **Cartes embarquées** | Interrompt les lectures optionnelles, retire leurs tuiles à la reprise du vol et conserve les extraits intégrés et importés. |

Les fichiers locaux restent dans le navigateur. Les deux modes locaux acceptent les extensions `.pbf` et `.mvt`, avec ou sans suffixe `.gz`. Le préfixe d’extension `.vector` est facultatif. Le moteur ignore les noms non reconnus. Une sélection sans tuile reconnue, une adresse en double ou une tuile de plus de 4 Mio provoque une erreur. La même limite s’applique après décompression. Chaque changement de source remplace la sélection précédente. Il faut refaire son choix après avoir quitté le vol.

## Couverture et activation

Le [lecteur](../../app/game/spee/planetVector.ts) utilise la grille XYZ de Web Mercator. À ce zoom, les deux indices entiers vont de 0 à 16 383 et l’axe vertical croît vers le sud. La fenêtre ordinaire mesure trois tuiles sur trois. En déplacement, le moteur privilégie certaines voisines du point d’arrivée en conservant la limite de neuf tuiles. Elle traverse le méridien de 180° sans doubler une colonne. Au-delà de 85,05112877° de latitude absolue, le moteur conserve la surface planétaire sans demander de tuile vectorielle.

Le [chargement](../../app/game/spee/planetStreets.ts) privilégie les centres de tuiles les plus proches. En guidage automatique, il anticipe la destination et peut conserver deux tuiles déjà chargées près de la position actuelle. En vol manuel, lorsque le cap de déplacement est connu, sous 8 500 m de hauteur et entre 24 m/s inclus et 1 500 m/s exclus, il anticipe 1,6 seconde de trajet sur 1 200 m au maximum. Hors de ces conditions, les nouvelles lectures manuelles sont suspendues au-dessus de 350 m/s. Sous 12 m de garde au sol, en pose et à pied, les nouvelles tuiles attendent avant d’entrer dans la simulation. Une seule tuile décodée devient active à chaque mise à jour. Un changement de secteur annule les lectures devenues inutiles et retire les tuiles sorties de la fenêtre. Une tuile en erreur ne fait pas l’objet de demandes répétées dans la même fenêtre.

Le mode en ligne lit le [catalogue OpenFreeMap](https://tiles.openfreemap.org/planet), limité à 256 Kio. Le premier modèle d’adresse doit contenir les paramètres `{z}`, `{x}` et `{y}` et utiliser l’origine HTTPS de ce service. Les demandes excluent les identifiants de connexion et le référent et refusent les redirections. Le moteur espace les départs de chargement de 220 ms au minimum et limite les lectures simultanées à deux après obtention du catalogue. Un délai de 12 secondes s’applique à chaque chargement. L’échec du catalogue ou trois échecs consécutifs de tuiles suspendent les demandes en ligne. Les extraits déjà intégrés restent utilisables.

## Données interprétées

Le décodeur MVT lit les polygones de la couche `building` et les lignes de `transportation` ou `road`. Il accepte une étendue de 256 à 1 048 576 unités par côté, avec 4 096 par défaut. Les coordonnées sont découpées aux bords de la tuile avant conversion en longitude et latitude. Les anneaux intérieurs décrivent les cours. Les zones déjà couvertes par un extrait intégré ou importé ont priorité selon la moyenne des sommets extérieurs d’un bâtiment ou le milieu d’un segment de voie. Des raccords imparfaits restent possibles en bordure des extraits.

- Les toits utilisent `render_height`, puis `height`, avec une plage comprise entre 2 et 850 m. Une hauteur absente ou illisible donne 9 m.
- Les largeurs des voies dépendent de la classe. Une autoroute mesure 14 m, une voie principale 10 m, une rue résidentielle 5 m et un sentier 2 m. Le lecteur ignore les tunnels identifiés et les classes inconnues.
- Chaque tuile accepte jusqu’à 12 000 bâtiments, 80 000 sommets de contours et 20 000 segments de voie ; en qualité économe, 2 000, 12 000 et 2 000. Les éléments supplémentaires peuvent manquer dans les quartiers très denses. La version et la couverture de la source influent aussi sur la présence d’un bâtiment. La date de relevé des objets reste inconnue.

## Validation

Les [huit contrôles automatisés](../../tests/spee-planet-vector.test.mjs) génèrent de petites tuiles en mémoire. Ils vérifient la projection, les cours, les bordures, le rejet des données malformées, les plafonds de densité, le chargement gzip, les annulations et le transport HTTPS simulé. Ils se lancent hors ligne.

```sh
node --experimental-strip-types --test tests/spee-planet-vector.test.mjs
```

Un essai distinct a utilisé le [fichier de démonstration de Mapbox](https://raw.githubusercontent.com/mapbox/vector-tile-js/main/test/fixtures/14-8801-5371.vector.pbf) pour Berlin, près de 52,542955° N et 13,392334° E. Le décodeur a lu 929 bâtiments, 8 701 sommets et 1 527 segments. Dans Chromium, la sélection locale de ce fichier a produit 61 cellules avec les 929 bâtiments et 2 727 528 octets de géométrie résidente. Le fichier ne fait pas partie de cette livraison.

Un contrôle isolé du canevas de l’atlas dans Chromium a validé 24 assertions hors réseau. Les scénarios couvrent la présence des neuf tuiles, les zones transparentes, la priorité des imports, le retrait d’une tuile, le réemploi du canevas, le changement de zoom, les deux côtés de l’antiméridien et le maintien des vues du viaduc et de la Riviera. Le recadrage de la tuile de Berlin à 150 m d’altitude a produit 1 710 686 pixels au moins partiellement opaques sur 4 194 304. Cette mesure porte sur le calque de voirie avant le dessin du globe.

Le proxy de l’environnement d’essai interdit l’accès à `tiles.openfreemap.org`. La réponse réelle du service en ligne reste à vérifier sur un réseau qui l’autorise. L’essai berlinois a utilisé une tuile locale, les tests du réseau utilisent un catalogue et des réponses simulés.

Données et attribution — [OpenFreeMap](https://openfreemap.org/), [OpenMapTiles](https://openmaptiles.org/), © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright).

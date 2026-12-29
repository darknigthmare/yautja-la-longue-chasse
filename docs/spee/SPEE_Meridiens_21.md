# SPEE 21 · Méridiens

## Le trajet du joueur

Le pilote choisit son lieu depuis l’orbite, garde la main sur le trajet et peut revenir au vaisseau de clan sans abandonner sa partie. Les commandes dépendent du lieu. Une même touche peut servir à différentes actions dans le vide, au sol ou à l’atelier. L’indication près de la cible fait foi.

### Sur Terre

- Depuis l’atlas, cherche une ville, un quartier ou des coordonnées. Les noms proches deviennent sélectionnables à mesure que le globe grossit. La résolution du fond peut monter à 4 096 pixels selon le budget graphique.
- Une fois sur place, les données voisines arrivent par étapes. La rotation de la caméra ne vide pas les alentours. L’atlas hors ligne fournit les terres, les bassins, les contours, les lieux, l’habitat, la densité de population et les eaux. Une nouvelle couche prend la relève quand elle est prête.
- Avec les services de carte disponibles, les plans de bâtiments et les voies d’OpenStreetMap prennent la priorité. Les emprises complémentaires d’Overture sont recherchées par plages d’octets. Les quartiers déduits de la densité et de la hauteur moyenne sont des estimations. Les détails d’étage et les meubles générés le sont aussi.
- À pied, approche d’une rame à l’arrêt pour monter, descends à un autre arrêt et cherche les entrées de tunnel praticables. Sur les bâtiments accessibles, les escaliers peuvent rejoindre la terrasse. Un relevé local PLY ou GLB peut apporter une géométrie mesurée. Le relevé doit être autorisé et placé dans le bon repère.
- Le niveau moyen de la mer sert de zéro. Un point à −85 m peut être sec. Pour décider du poser, la simulation examine l’eau, le relief et l’espace sous les patins. Les sondages de terrain destructifs restent exclus sur Terre.

Les [fiches des levés et des licences](SPEE_Terre_Sources_21.md) détaillent la résolution, la couverture et les limites de chaque couche. Une position WGS84 et des distances en mètres ne garantissent pas la forme réelle d’une façade ou le contenu d’une pièce.

### En dehors du système solaire

Les forages voisins sont réunis par sites. Les galeries, les habitats modifiés, les agglomérations et les épaves appartiennent au système où l’équipage les a laissés. Au retour, le temps écoulé entre dans l’évolution de la population et des métiers. Un système modifié peut passer sur disque quand le pilote le quitte.

Chaque partie possède son index de systèmes. Une écriture interrompue garde la version précédente. Une copie ancienne ouverte ailleurs ne doit jamais écraser une version plus récente. Le nombre de systèmes sur disque dépend du stockage disponible. Les plafonds de sécurité de chaque page, de la partie active et des sites restent en vigueur. Un refus de stockage demande de sauvegarder ou d’exporter avant de fermer.

Les petites parties restent transportables en JSON. Au-delà de 192 pages ou de 6 Mio d’archives en mémoire, l’export emploie le format `.spee`. Il se lit par morceaux. Pour transférer l’expédition, garder le fichier complet.

### Sur le vaisseau de clan

| Lieu | Action | Vérification |
|---|---|---|
| Ascenseur extérieur | Sortir en scaphandre, quitter la passerelle avec J, parcourir la carène. F et G font défiler les points d’intervention. | Le câble suit le trajet et la réserve tient compte du retour. Sept points de service sont accessibles. |
| Salle des machines | Affecter un technicien, choisir l’urgence et suivre la réparation. | Les pièces sont décomptées à la réussite. Le travail de coque exige un constat extérieur pour une remise en état complète. |
| Infirmerie | Suivre les rescapés, traiter une blessure, choisir une récupération naturelle ou confirmer une reconstruction. | La partie conserve les soins et les suites d’une blessure. |
| Passerelle et combat | Repérer un appel de détresse, approcher sous contrôle manuel et passer le sas quand la distance et la vitesse le permettent. | Les impacts emploient les coques et les départs de tir. N change le grossissement optique. |
| Transport en détresse | Explorer les coursives, rejoindre les consoles et guider les survivants vers le sas. | Le même transport ne produit pas une seconde récompense au retour. |
| Vivarium tribord | Consulter les six enclos, nourrir, soigner, héberger ou relâcher les bêtes. | Le gabarit de l’animal et la capacité du véhicule limitent le transport. Le registre conserve origines et parenté. |

### Masque, corps et compagnons

- Au sol, M permet de manipuler le masque ou de le reprendre à proximité. Maj + M sert à le déposer. Le modèle au sol conserve son état et ses coordonnées. Tant que le masque manque, ses visions sont indisponibles.
- La forge propose les pièces compatibles issues des quinze tenues spéciales du registre, six finitions et quatre options de dos, équipement d’origine compris. L’aperçu conserve les proportions du porteur. Une finition ne confère aucun bonus caché.
- Pour une capture, observe d’abord la proie et attends une situation autorisée avant d’utiliser Maj + X. Les soins, la place libre et le retour à bord comptent autant que la prise.
- Le Tournoi des Bêtes propose un entraînement monté et une épreuve chronométrée. Le pilote franchit les portes, choisit ses virages et saute les obstacles. La partie retient le résultat et le harnachement gagné.

### Dans la capitale et les dix régions

P ouvre le plan. E sert à franchir un seuil ou à s’adresser à l’occupant. La capitale compte 19 bâtiments publics et 24 demeures visitables. Les pièces, les services, les témoins et les preuves de l’enquête s’appuient sur les règles de la campagne. Les habitants des lieux de vie sont protégés.

Les dix régions comprennent chacune un village, des trajets à pied, des habitants et des haltes. Les 60 sites du grand plan comprennent dix camps, vingt vigies, vingt caches et dix archives. Les connaissances rejoignent le registre après visite. Les camps permettent une récupération par expédition.

Vingt foyers régionaux ont trois zones d’usage. Près d’une maison, H ouvre le foyer. Les droits, les objets déposés, l’accueil des invités, les départs et les déménagements appartiennent à cette partie. Le visiteur doit atteindre le lieu avant que sa scène puisse commencer.

Sur la chaussée des Racines, rejoins le Hunter Speeder de formation. Lis les consignes, charge le capteur, allume la machine et réussis l’essai de freinage. Prends le bon côté des racines pour atteindre le quai opposé. Remets le capteur, charge le relevé scellé et rapporte-le. V alterne le guidon et la vue arrière. La coque mesure 4,80 × 1,70 × 1,00 m suivant le modèle 6 du classeur de mobilité. Le prêt local et la propriété en campagne sont distincts.

## Contrôles de référence

| Scénario | Critère contrôlé |
|---|---|
| Terre sans réseau | 1 036 800 cellules, 2 880 sondages aux pôles, 720 raccords à l’antiméridien et 2 409 repères contrôlés. |
| Registre terrestre | 20 arrivées, marche vers la marque, remontée à bord et un seul rapport par site. |
| Mémoire | 257 systèmes dans une session de navigateur, 128 sites par système, transfert, réouverture, quota et conflit d’écriture. |
| Coque et hangar | Départ, voyage, sortie sur la Lune, récupération et amarrage dans le même contexte WebGL. |
| Monde natal | Accès aux 43 intérieurs, visites, soins, enquête et parcours régionaux. |
| Speeder | Gabarit de la coque et des bras sur 31 positions, quatre appuis du pilote, fret, aller-retour et reprise. |

Les compteurs de [progression](../progression.json) portent sur des écarts définis à l’avance. La couverture exhaustive des variantes, arènes et cages reste à contrôler. Les mesures de rendu logiciel servent à repérer des défauts. Une fréquence d’images sur machine de jeu exige une mesure sur ce matériel.

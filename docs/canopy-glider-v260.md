# Canopy V260 — harnais suspendu et poses d'ouverture

## Sources récupérées et raccord réel

Quatre illustrations déjà produites pour le projet sont maintenant raccordées
au modèle `canopy_glider`. Leurs fichiers PNG de 1 536 × 1 024 pixels sont copiés
à l'identique, avec leurs transparences et leurs empreintes SHA-256. Ce lot ne
compte aucune nouvelle génération d'image. Les titres, identifiants de source,
dimensions, tailles et empreintes sont conservés dans
`app/game/data/canopyGliderV260.json`.

| Pose | Source récupérée | Progression visuelle |
| --- | --- | ---: |
| Repliée | Planeur bronze à ailes repliées | 0 |
| Premier déploiement | Planeur Canopy aux ailes repliées | 0,28 |
| Déploiement intermédiaire | Planeur Canopy aux ailes semi-pliées | 0,66 |
| Déployée dans ce lot | Planeur aux ailes trois quarts ouvertes | 1 |

Le dessin représente un harnais suspendu, avec une assise en filet, deux
poignées et deux étriers. Il diffère de la nacelle historique V253. Ses
propres points d'appui et pixels de premier plan sont donc enregistrés
séparément. L'ancien dessin et ses anciens points d'appui forment un ensemble
de secours complet ; aucune pose nouvelle n'est assemblée à une ancienne
assise.

Ce planeur est une **création originale du projet**, pas la réplique d'un
véhicule attesté dans un film. Son état artistique reste
`generated-unvalidated`, avec `original-not-franchise-replica` pour la
provenance. Une identité canonique ou une fidélité 1:1 ne découle pas de ce
raccord.

## Ouverture, stationnement et reprise

La présentation suit l'entrée et la sortie du véhicule. Un pilote déjà assis
au chargement retrouve directement la pose déployée. Rester immobile en
étant monté laisse les ailes ouvertes : la vitesse n'est pas utilisée comme
un indicateur de vol ou d'ouverture.

Descendre lance le repli ; remonter lance l'ouverture. La transition dure
48 ticks du jeu et peut être inversée en cours de route depuis sa progression
actuelle. Le même tick conserve le même état, ce qui immobilise la
présentation pendant une pause. Le réglage de mouvements réduits rejoint
directement la pose cible. Un recul de l'horloge ou un changement de modèle
réinitialise la présentation de manière déterministe.

La progression appartient à une `WeakMap` indexée par le canvas de rendu.
Elle ne crée aucun champ dans les sauvegardes, ne change pas les règles de
déplacement et ne sert pas de simulation d'altitude ou d'aérodynamique.
Les deux branches de dessin du véhicule stationné reçoivent le même état
que celle du joueur monté.

Les quatre poses voisines sont mélangées dans une seule surface réutilisée
par canvas. Leur composition additive pondérée évite de rendre le harnais
plus transparent à mi-transition. Le mélange reste un fondu entre dessins :
les contours des ailes se superposent visiblement entre les poses. **Ce lot
n'est pas une animation d'ailes articulées**, et cette limite reste ouverte
pour une future production d'images intermédiaires cohérentes ou de pièces
riggées.

## Anatomie et disponibilité

La station emploie la pose montée commune. Les prolongements de poignées et
les sangles d'étriers peuvent rejoindre le porteur sans étirer ses membres.
Les points source, les demandes, les appuis ajustés et les erreurs mesurées
restent distincts dans le diagnostic. Ce réglage est une adaptation originale
du harnais, pas une affirmation de mécanique canonique.

Le mode d'inspection retire l'équipement avant de calculer la morphologie et
les contacts. Une main nue ou un pied nu ne garde donc pas le point d'appui
d'un gant ou d'une botte retirés pour la revue. Les mandibules, dreadlocks,
appendices anatomiques et éventuelle queue restent présents.

Les quatre images doivent toutes être décodées à leurs dimensions attendues
avant d'activer le nouvel assemblage. Si l'une manque, le renderer conserve
la nacelle complète V253. La recette injecte une erreur HTTP 503 sur la pose
intermédiaire, observe ce secours, puis recharge la même URL et retrouve le
harnais. Elle ne prétend pas ajouter un bouton de reprise à la traversée.

## Vérification

Les preuves sont dans `production/freeroam-continuation-v260/canopy/`.

- Six tests couvrent la progression, les inversions, la pause, les mouvements
  réduits, le recul de l'horloge, l'intégrité des sources et la disponibilité
  atomique de la famille d'images.
- La matrice de contact couvre 1 926 configurations : 107 demandes
  d'apparence, deux sens, trois vitesses et trois zooms. Elle conserve les
  longueurs anatomiques et l'apparence sauvegardée. Les 107 demandes
  comprennent 24 combinaisons de corps natif/gabarit et 83 variantes ; la
  normalisation peut ramener certaines demandes à leur gabarit autorisé.
- Dans cette matrice, l'erreur maximale des mains est inférieure à
  0,00001 pixel et celle des pieds à 0,000000000001 pixel. Ces valeurs
  contrôlent la géométrie numérique, pas la qualité artistique.
- La recette Chromium dessine 64 compositions de production : six corps
  natifs et deux variantes modulaires, dans les deux sens et les quatre
  poses. Elle exerce également les vraies actions de stationnement et de
  reprise, avec une sauvegarde témoin, puis le secours de chargement.
- Les captures natives, modulaires, repliées et intermédiaires sont revues
  visuellement. Les appuis et les profondeurs sont lisibles ; le fondu laisse
  les contours intermédiaires superposés, comme décrit ci-dessus.

La recette de compositions appelle le renderer de transport et le helper de
présentation. Le câblage de la `WeakMap` dans `drawTraversalWorldV231` fait
l'objet de trois tests d'intégration supplémentaires, réussis. Ils vérifient
l'état transmis au joueur et au véhicule garé, deux canvases indépendants et
la suppression du cache lors d'un changement de modèle. Leurs observateurs
remplacent uniquement le dessin du monde et du transport. Aucun de ces
contrôles ne constitue
un parcours complet de campagne ou une simulation de vol.

Le premier lancement navigateur a rencontré des images historiques absentes
du checkout partiel. L'échec est conservé. Trente fichiers ont été restaurés
depuis leurs objets Git existants et vérifiés par leur empreinte Git ; aucune
de ces restaurations n'est comptée comme un nouvel asset.

## Travaux artistiques encore ouverts

La pose dite déployée correspond à l'illustration disponible aux ailes aux
trois quarts ouvertes ; elle ne prouve pas une amplitude maximale. La version
repliée conserve son siège suspendu. Le paquet dorsal compact, son portage,
les gestes d'installation et de retrait, les vues arrière inédites et la
véritable articulation des ailes restent à produire. Le sens opposé est
obtenu par réflexion de la vue existante.

## Relecture culturelle

Référence : quatre études originales du projet. Point de vue : le chasseur
rejoint un poste adapté à son anatomie. Choix individuel : un moyen de
traversée existant, sans nouveau rang ni privilège. Geste lisible : assise,
mains et pieds sur leurs appuis, puis repli au stationnement. Conséquence :
représentation du transport ; aucune modification d'honneur, de coût,
d'inventaire ou de progression.

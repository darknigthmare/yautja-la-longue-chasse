# SPEE · Surfaces des 29 mondes solides hors Terre

## Parcours à pied

Après la pose, le sud local est droit devant la rampe. Un anneau et une flèche indiquent le dépôt actif. Pour prélever un échantillon, se placer à moins de 7 m sur un appui stable, viser le dépôt et utiliser la commande d’interaction. Le dépôt prélevé disparaît et le repère passe au suivant. Après le troisième, le guidage ramène au véhicule. Le [vol guidé](vol-hors-terre.md) décrit les modes d’arrivée et de retour.

| Échantillon | Est (m) | Sud (m) |
| --- | ---: | ---: |
| Cyan | 0 | 38 |
| Ambre | 36 | 48 |
| Violet | −34 | 56 |

Ces couleurs et ces positions sont des repères de mission. Leur présence ne correspond à aucune découverte minéralogique. Le centre du secteur est réservé à la pose, avec une zone aplanie de 14 m de rayon. Le contrôle de pose refuse les abords des échantillons, les blocs et les pentes excessives. Des pierres font obstacle à la progression et à la ligne de vue. Les gravillons, les veines colorées et la flèche sont décoratifs.

## Échelle et origine des reliefs

Une unité vaut un mètre. Les coordonnées du site et le rayon moyen de l’astre viennent du [catalogue](mondes.md). La géométrie locale est une création procédurale déterministe calculée à partir de l’identifiant du site. Même un site portant le nom d’un cratère réel possède un relief de jeu. Aucun relevé altimétrique extraterrestre ne sert à le construire. Les couches OSM, les altitudes terrestres, la mer, les arbres et la faune restent réservés à la Terre.

Le générateur combine des cuvettes d’impact, des rebords surélevés, des nappes d’éjectas et des plateaux. Sur la Lune et les corps rocheux, les impacts dominent. Les terrains de glace présentent des failles et des aiguilles, Mars et Titan des ondulations de dunes, Io un cône volcanique et des fissures incandescentes. Les profils de couleur des terrains et du ciel dépendent de l’astre.

Le repère local suit les axes est, haut et sud. La marche et les collisions utilisent les mêmes triangles que le rendu sur une grille de 4 m allant de −384 à +384 m, avec une limite de déplacement de ±350 m par axe. Le calcul du relief et des collisions est indépendant du rendu. Au-delà, des anneaux de résolution décroissante prolongent le panorama jusqu’à 98 304 m par axe avant projection. La courbure utilise le rayon moyen. Sur les petites lunes, la projection comprime le lointain pour que le sol rejoigne le limbe. Cette vue locale ne permet pas de faire à pied le tour complet de l’astre.

## Ciel

La direction solaire locale commande l’éclairage, avec une lumière d’appoint pour la lisibilité. Le diamètre apparent du Soleil utilise la distance héliocentrique à la date simulée. Le ciel de Vénus et de Titan est voilé. Dans le vide, le fond sombre reprend les étoiles du [catalogue NASA Web WorldWind](spee-planet-data.md) jusqu’à la magnitude 5,7. La rotation du ciel suit les axes du corps et les coordonnées du site. La brume de distance sert aussi à estomper la fin du maillage.

Depuis une lune, le disque de l’astre parent emploie les matériaux de la [carte solaire](systeme-solaire-3d.md). La position apparente et le diamètre utilisent les éphémérides du jeu à la date de la mission et le rayon moyen du parent. Pour les satellites autres que la Lune, le modèle suppose une rotation synchrone avec le point subplanétaire à 0° de latitude et 0° de longitude. L’axe du parent est aligné sur le nord local avec un décalage d’un degré pour garder les anneaux lisibles près de la tranche. L’horizon et la brume épaisse peuvent masquer le disque. Les belvédères d’Europe, d’Encelade et de Phobos donnent respectivement sur Jupiter, Saturne et Mars.

## Vérification

La commande `node --experimental-strip-types tests/spee-geology.test.mjs` parcourt chaque site nommé et contrôle la pose, les trois segments de prélèvement, le retour, les collisions, la visibilité et la reproduction du relief. Elle vérifie aussi la séparation des données terrestres, le limbe de Déimos, la correspondance entre triangles et sol physique sous Three.js, le repère actif et le diamètre apparent de Jupiter depuis Europe.

# Insertion — références et sprites du 6 décembre 2026

## Résultat de la production

23 captures du film (038–060) ont été inspectées visuellement. Elles ont servi à générer **sept poses assises de membres de l’escouade et un poste cassette**, avec les PNG natifs conservés sans retouche de pixels. Les références, empreintes SHA-256 et prompts exacts sont associés à chaque fichier dans `art-source/`.

Les sept personnages mesurent chacun **1024 × 1536 px**. Le poste cassette mesure **1774 × 887 px**. Tous possèdent un alpha transparent vérifié. Ce document atteste la recherche et la génération; il ne remplace pas les contrôles de raccordement et de navigateur.

## Références par personnage

| Sprite | Captures | Détails attestés | Partie reconstruite |
|---|---|---|---|
| `dutch-insertion-seated` | avpg-040, avpg-047, avpg-055 | Cheveux courts, peinture faciale, casque + micro perche, chemise jungle et sangles, gant et fusil vertical; posture calme attentive. | Hanches, cuisses, genoux, bottes et contact avec une banquette non visibles dans ces gros plans. |
| `dillon-insertion-seated` | avpg-046, avpg-053 | Casquette, moustache, casque + micro perche, chemise jungle et harnais; regarder vers Dutch. | Bas du corps assis et position des mains, à garder sobres; objet du plan046 non identifié donc ne pas le reproduire comme arme ou accessoire nommé. |
| `hawkins-insertion-seated` | avpg-043, avpg-049, avpg-055 | Grandes lunettes carrées, gants sans doigts, camouflage facial, lecture d’un livre illustré ouvert tenu devant lui, chemise et sangles. | Bas du corps; aucune couverture/titre ne doit être inventé comme lisible. |
| `poncho-insertion-seated` | avpg-042, avpg-044, avpg-050, avpg-053 | Cheveux balayés en arrière, longues bandes de peinture sombre, col ouvert, sangles; tête légèrement tournée vers Blain/Dillon. | Bas du corps; casque/arme ne sont pas suffisamment attestés dans ces plans pour les ajouter. |
| `billy-insertion-seated` | avpg-048 | Cheveux longs, bandeau/chapeau relevé, camouflage de joue en cours, doigt contre la joue et petit miroir/boîtier tenu dans l’autre main. | Bas du corps et géométrie exacte du miroir; ne pas ajouter de fusil/machette dans la main occupée. |
| `blain-insertion-seated` | avpg-050, avpg-051, avpg-054 | Chapeau à large bord avec bandeau, forte moustache, chemise jungle, harnais avec grands anneaux métalliques; expression moqueuse. | Bas du corps assis et mains; aucun minigun complet n’est établi dans ces gros plans. |
| `mac-insertion-seated` | avpg-041, avpg-042, avpg-051, avpg-052 | Casquette à visière, posture adossée détendue, tenue camouflage; gant tenant un petit rasoir contre le cou. | Bas du corps; marque/couleur exacte du rasoir non établie sous rouge. |
| `insertion-cassette-player` | avpg-051, avpg-054 | Poste cassette argenté rectangulaire, deux grilles de haut-parleurs ronds, lecteur cassette central, sangle horizontale noire traversant la façade. | Faces latérales/arrière non vues; libellés illisibles à l’échelle du jeu ne doivent pas être inventés. |

## Montage et raccord

Le groupe Dutch/Hawkins reprend le voisinage visible dans047/055. Le groupe Dillon/Poncho reprend053. Blain/Mac et le poste cassette s’appuient sur050/051/052; Billy conserve son geste de camouflage de048. Ces groupes condensent la séquence et ne prétendent pas reproduire toutes les coupes du film.

Les références consultées sont des gros plans ou des plans partiels. Elles ne prouvent ni une rangée unique de sept sièges ni la géométrie complète de la cabine. Les hanches, jambes, bottes et contacts avec la banquette sont reconstruits. Le rouge des lampes ne permet pas de mesurer les couleurs neutres des vêtements; les costumes établis dans les autres sprites ont servi de continuité, sans remplacer les détails de scène confirmés.

## Ancres de bassin

Les coordonnées suivantes sont des estimations manuelles dans les bornes visibles `alpha > 16` du PNG. Elles servent de point de départ au raccord de banquette, à vérifier dans le rendu final.

| Sprite | selfU | selfV | Orientation réelle |
|---|---:|---:|---|
| `dutch-insertion-seated` | 0.509926 | 0.674603 | slightly-image-left |
| `hawkins-insertion-seated` | 0.517588 | 0.672380 | slightly-image-right-head-down |
| `blain-insertion-seated` | 0.541176 | 0.706536 | slightly-image-right |
| `mac-insertion-seated` | 0.528698 | 0.671906 | slightly-image-right-chin-up |
| `billy-insertion-seated` | 0.515254 | 0.697567 | image-right-head-down |
| `dillon-insertion-seated` | 0.535948 | 0.704216 | slightly-image-right |
| `poncho-insertion-seated` | 0.485169 | 0.680949 | image-right |

## Limites artistiques

Les poses restent fixes: ni le rasage de Mac, ni la lecture de Hawkins, ni le camouflage de Billy ne sont des cycles animés dessinés. Le poste cassette est visuel; cette production n’ajoute aucune piste musicale.

Blain et Poncho regardent vers la droite dans leurs PNG natifs, malgré une direction de gauche indiquée dans les prompts. Cette différence est consignée et ne doit pas être présentée comme une correspondance exacte de cadrage. Les pages de Hawkins ne reprennent aucun titre lisible attesté. Le petit objet tenu par Dillon dans046 n’a pas été identifié avec certitude et n’a pas été ajouté aux mains du sprite.

Les champs `humanValidated` et `canonical1to1Validated` restent **false** pour les huit ressources. Les fichiers sont des candidats guidés par références, pas une certification de fidélité 1:1.

## Sources

Galerie: https://www.avpgalaxy.net/predator-movies/predator/gallery/blu-ray-captures/

Les URL exactes de chacune des23captures et leurs empreintes sont dans le JSON voisin. Aucun lot de captures du film n’est ajouté au jeu. Les huit images intégrées ici sont des générations originales, dont les PNG natifs et prompts sont conservés.

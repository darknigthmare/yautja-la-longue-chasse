# Réserve, anatomie et établi du clan — corrections du 11 décembre 2026

## Demande et base de travail

Ce lot répond aux trois corrections demandées par Darknigthmare : rendre le pupitre de Réserve plus lisible et plus cohérent avec le clan, reprendre l’espace et l’échelle des terrains et le largage 2D, puis rendre les familles anatomiques et les réglages de l’établi réellement visibles.

La base de travail est `a7fc0084ca74bf8974ec9629da40019b8034bb28`, tête publiée de `integration/resume-github-3-20261210` (PR 321). Le changement est préparé sur `fix/reserve-anatomie-etabli-20261211`. Une publication de cette branche ne signifie pas une fusion dans `main` ni un déploiement du site.

Les guides locaux de développement et de culture Yautja ont été consultés. Les guides externes épinglés de création d’assets, level design et moteur personnalisé n’étaient pas accessibles lors de leur lecture ; les contrats locaux et les modules réels ont servi de référence d’implémentation.

## 1. Réserve

### Pupitre du clan

Le menu utilise un fond sombre, des surfaces d’alliage, du bronze et un signal rouge discret. Les six étapes restent les propriétaires existants de la préparation : monde, stase, escouade, équipement, insertion et briefing. Le manifeste demeure visible à côté du choix ; la reconnaissance affiche le terrain et le vaisseau réellement sélectionnés. Les cartes des quatre réserves partagent la même hiérarchie, avec retour et action suivante identifiables au clavier et sur écran étroit.

Cette direction artistique est une création du jeu pour le clan. Elle ne constitue pas la reproduction d’un écran canonique de film.

### Terrains plus vastes avec compatibilité de sauvegarde

Les quatre réserves existantes — **Vharuun, Avar’Kesh, Khar-Duun et Iskhel** — disposent chacune d’une version agrandie de leurs sept secteurs. Ce sont **28 secteurs retravaillés**, pas 28 nouveaux lieux de lore. Les nouveaux identifiants se terminent par `-expanse-v3`. Une chasse déjà sauvegardée conserve ses anciens secteurs, coordonnées et durées ; une nouvelle préparation utilise les grands secteurs. Un choix explicite permet de passer une ancienne préparation au nouveau terrain.

| Vue | Largeur | Profondeur de terrain | Aire relative |
| --- | ---: | ---: | ---: |
| Isométrique | × 2,4 | × 2,2 | × 5,28 |
| Combat en profondeur (`belt`) | × 2,4 | × 1,8 | × 4,32 |
| Traversée latérale (`side`) | × 2,4 | inchangée | × 2,4 |

Les corps, silhouettes et distances de saut ne suivent pas cet agrandissement. Des abris, repères et supports intermédiaires occupent les nouvelles approches. Les obstacles emploient les formes propres au secteur ; les arrivées, seuils, points de dépose et sorties restent dégagés. Les plateformes intermédiaires réduisent les sauts à la portée du personnage, avec une marge de réception. Les arbres et ramures sont réancrés sur des supports praticables.

Le fichier [terrain-metrics.json](../production/reserve-expanse-v3-20261211/terrain-metrics.json) donne les dimensions, densités, obstacles, plateformes, seuils, perchoirs et couverts de chaque secteur avant et après modification. Il permet de contrôler les quantités sans confondre étendue et contenu original.

### Échelle des acteurs et de la coque

Le rendu des proies utilise des enveloppes distinctes pour humains, synthétiques, Yautja, flore et grands organismes. Les montures et chiens disposent aussi de dimensions propres. Les mêmes règles alimentent le terrain et le largage ; elles ne remplacent pas les proportions internes et pivots des sprites. Ces chiffres sont des réglages du jeu, pas des tailles canoniques exprimées en mètres.

La coque du vaisseau n’est plus comprimée par la contrainte de hauteur du plan orbital. Le plan de retour utilise une coque de 760 unités d’affichage au lieu de 290. La disposition au sol sépare les membres du groupe pour éviter de cacher l’acolyte exactement derrière le joueur.

### Largage 2D

Le nouveau plan montre successivement le vaisseau en haute atmosphère, l’ouverture du sas, les libérations du manifeste, la chute libre, la traversée des couches atmosphériques, le freinage par parachute et l’arrivée sur le terrain. Les proies, le joueur, l’acolyte et les caisses viennent de la préparation réelle ; la scène ne les remplace pas par un groupe décoratif sans relation avec la chasse.

La cinématique utilise l’horloge de déploiement sauvegardée. La pause, la reprise et le passage de la séquence continuent donc à alimenter le même état de chasse. Les versions historiques conservent leurs durées ; les nouveaux terrains bénéficient de la mise en scène plus longue. Le mode de mouvement réduit conserve les informations et les étapes essentielles.

## 2. Familles, visages, peau et biomasks

### Choix directs et corps dédiés

L’établi expose neuf entrées : Classique, Super, Feral, Hornhead, Spiked Tail, Upgraded/Assassin, Chasseuse, Jeune sang et Ancien. Les six identifiants natifs et les profils de sauvegarde antérieurs restent valables. Hornhead et Spiked Tail sont présentés comme des morphologies de référence ; aucune nouvelle espèce officielle n’est inventée à partir d’une figurine.

L’entrée Assassin utilise maintenant **`observations-upgraded`**, un corps dédié inspiré de la référence NECA de l’Assassin sans exopeau protectrice. Son identité ne repose plus sur un simple élargissement du corps Super. Le kit conserve quinze parties anatomiques avec pivots mesurés et une coiffure amovible. Les pièces proviennent du même dessin intégral, exporté mécaniquement ; ce ne sont pas quinze illustrations indépendantes. Sa stature en monde est conservée avec une échelle uniforme.

### Défaut de la tête Spiked corrigé

La revue des captures a identifié une erreur héritée du sprite source : la couronne concentrique occupait tout le visage, sans yeux et sans mandibules lisibles. `head-front-v264.png` remplace ce dessin dans la pièce jouable en conservant son identifiant et sa position. L’ancien PNG reste conservé. Le nouveau dessin reprend la couronne, les cornes et l’implantation des yeux visibles sur le gros plan officiel NECA. **Le bas du visage, masqué par le respirateur dans cette référence, est une reconstruction pour le jeu.**

Le [reçu de génération](../production/workshop-v264/spiked-head-generation.json) conserve le prompt exact de cette correction, la source visuelle, l’empreinte et la limite de fidélité.

### Mandibules et crocs visibles

Les choix de mandibules et de dentition agissent sur les pixels de la tête utilisée. Le maillage garde le crâne et le raccord du cou stables pendant le mouvement. Les repères propres aux têtes à cornes, à pointes et à l’Assassin évitent d’appliquer une déformation conçue pour le Classique à toute la collection.

L’option historique « Ancienne tête du clan » reste une illustration statique. Ses réglages faciaux sans rendu et ses commandes d’expression sont désactivés avec une explication ; choisir « Tête de référence » les réactive sans effacer les choix sauvegardés. Les neuf familles de référence conservent leur rendu animé.

L’inspection permet d’observer, de cliqueter et de rugir visuellement ; le regard suit le pointeur. La pose ne réinitialise plus le chargement des images ni l’expression faciale à chaque changement d’objet React. Ces commandes d’inspection n’ajoutent pas à elles seules de nouveaux enregistrements sonores.

### Raccord tête/corps

La couleur organique utilise une courbe de luminance commune aux morceaux du même corps. L’ancien calcul normalisait chaque découpe séparément : un même pixel de peau pouvait prendre une couleur différente selon qu’il appartenait à la tête ou au torse. Le traitement commun supprime cette cause de raccord visible, et les pigments de groupe incluent les têtes empruntées. Les détails de texture restent présents.

Les surfaces DOM et Canvas partagent ce traitement. Les paramètres traversent les chemins de l’établi, de la chasse, du Homeworld et de The PIT. Les contrôles techniques de ces chemins ne sont pas assimilés à une recette jouée complète de chacun de ces modes.

### Placement du biomask

Le placement part de la région faciale de la tête réellement sélectionnée, de ses repères et de sa morphologie. Une pièce de masque empruntée à une autre famille est adaptée à cette région ; les corrections manuelles enregistrées restent applicables. L’ouverture initiale des réglages ne provoque plus de saut du masque.

L’inspection commence sans armure, sans arme et sans biomask affiché, pour contrôler le raccord. L’option de masque dans l’aperçu est indépendante de l’équipement sauvegardé. Le tiroir Visage laisse également le visage découvert pour que le réglage soit observable.

## 3. Établi du clan

| Contenu | Résultat de ce lot | Portée |
| --- | --- | --- |
| Vues de dos | Neuf images, une par entrée anatomique | Études fixes du gabarit équilibré ; l’interface précise le cas où la corpulence sélectionnée n’a pas de dos distinct. |
| Inspection | Gauche, droite, dos, corps entier, zoom visage/cou | Contrôle d’apparence sans consommer de ressource ni modifier l’inventaire. |
| Coiffures natives | Quatre nouveaux agencements : épaisses, fines, rejetées en arrière et couronne courte | Agencements originaux des textures de mèches existantes, avec simulation des mèches ; inspiration PHG, pas quatre copies de coiffures officielles. |
| Coiffures modulaires | Sélection de vraies pièces indépendantes de la collection | Les teintes et ornements s’appliquent à une coiffure existante. Une tête dont les cheveux sont peints dans le corps ne reçoit pas fictivement ces options. |
| Peau | Huit tons ajoutés, seize au total | Bases organiques dont jade, rouille, argile, ardoise, terre brûlée, ambre, violet et sauge. Les motifs PHG existants restent distincts. |
| Mèches | Quatre teintes ajoutées, sept au total | Cuivre, os, mousse et noir bleuté complètent les teintes antérieures. |
| Armure | Quatre teintes ajoutées, sept au total | Cramoisi, rouille, ivoire et jade. |
| Parures | Bague bronze, bague os, lien de clan, dent suspendue | Quatre vrais sprites, attachés aux mèches, suivant leurs mouvements et conservés dans la sauvegarde. |
| Mandibules/crocs | Forme, dentition et expression visibles | Variations du jeu, pas une prétendue fonction de menu PHG vérifiée. |

Les dos reconstruisent les surfaces non visibles depuis les images de face. Ils ne sont ni des animations complètes de dos ni un miroir exact de toutes les couleurs et de tous les équipements du brouillon. L’établi le signale à l’endroit où l’image est consultée.

## Références et état artistique

- [NECA — Series 16, Spiked Tail](https://store.necaonline.com/blogs/news/closer-look-predator-series-16-action-figures-a-kenner-tribute) et [gros plan de la tête](https://necaonline.com/wp-content/uploads/2016/10/1200x-Spiked-Tail4-.jpg).
- [NECA — Series 18, Hornhead](https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1).
- [NECA — Assassin sans exopeau](https://store.necaonline.com/products/predator-2018-deluxe-ultimate-assassin-predator-unarmored-12-inch-action-figure).
- [MPC — travail de création sur The Predator](https://www.mpcvfx.com/en/filmography/predator/).

Les six dos natifs partent des silhouettes du jeu au commit de base. Les références de fabricant définissent une variante et des caractéristiques observables ; les photos de figurines ne donnent pas des mesures anatomiques absolues. Les couleurs nouvelles et les agencements de coiffure sont des créations du jeu inspirées de la variété de Hunting Grounds.

Les nouveaux PNG restent **`generated-unvalidated`** et **`not-certified-1-to-1`**. Le contrôle de transparence, des bords, des dimensions, des pivots, des interactions et des captures ne remplace pas une homologation artistique humaine. Le [registre d’exports](../production/workshop-v264/art-export.json) et la [registration Upgraded](../production/workshop-v264/upgraded-registration.json) conservent les fichiers, dimensions, découpes, sources et empreintes.

## Vérification et limites de livraison

Les preuves de ce lot sont regroupées dans `production/reserve-anatomie-etabli-20261211/` et `production/reserve-expanse-v3-20261211/`. Le [rapport de validation](../production/reserve-anatomie-etabli-20261211/README.md) distingue tests comportementaux, analyse statique, recettes navigateur et inspection artistique, avec les commandes, nombres et limites réellement obtenus.

La recette navigateur utilise les composants et moteurs de production dans des scénarios isolés. Elle ne certifie pas une traversée de toutes les quêtes ni la totalité des combinaisons d’équipement. La validation globale TypeScript et la construction de production n’ont pas été obtenues localement : les tentatives globales ont dépassé la mémoire disponible. Le contrôle ciblé strict, s’il réussit, est identifié comme tel dans les preuves.

Les travaux encore distincts sont les variantes directionnelles animées de dos, les dessins propres à chaque corpulence arrière, les coiffures PHG exactes qui ne disposent pas encore de leurs pièces, les parties anatomiques cachées par les références, et la revue humaine de fidélité franchise 1:1. Aucune de ces lignes n’est marquée terminée par le seul ajout d’un sélecteur ou d’un PNG.

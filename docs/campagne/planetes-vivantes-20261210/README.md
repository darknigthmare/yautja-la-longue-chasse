# Planètes vivantes — reprise du 10 décembre 2026

Ce lot reprend la demande « État des planètes » : étoffer les destinations, faire évoluer lentement leurs positions pendant le jeu, relier la carte à leurs conditions d’approche et développer de vraies reconnaissances locales.

Le registre courant contient **92 corps dans 18 systèmes et 7 secteurs**. Il distingue **48 planètes** — huit chasses historiques et quarante mondes de reconnaissance —, **20 lunes**, **13 stations**, **5 ceintures**, **4 géantes gazeuses** et **2 anomalies**. Ces nombres sont calculés dans le catalogue. Une palette, une saison, un effet ou une autre illumination ne crée pas de corps supplémentaire.

## Lire le chantier

| Document | Usage |
| --- | --- |
| [Bible planétaire](BIBLE_PLANETES_VIVANTES.md) | Conception complète, temps, terrain, écologie, civilisation, retours et ambitions de développement |
| [Catalogue et identités](CATALOGUE_ET_IDENTITES.md) | Les 92 corps, leurs parents, systèmes, secteurs, rôles, terrains et visuels |
| [Catalogue JSON](catalogue-planetaire-v1.json) | Export reproductible des données réellement consommées |
| [Suivi d’implémentation](SUIVI_IMPLEMENTATION.md) | Ce qui est raccordé, ce qui a été exécuté et les limites restantes |
| [Recettes et preuves](RECETTES.md) | Commandes de tests et parcours de vérification |
| [Images et sprites](ART_ET_SPRITES.md) | Atlas, cadres, pivots, sources, fallback et revue à l’échelle réelle |
| [Provenance](origine-et-canon/PROVENANCE.md) | Créations originales, conservation des identités et limites de fidélité |

## Parcours en campagne

1. Utiliser un vaisseau réellement obtenu au chantier et disponible en vol. La sélection d’une coque dans la flotte ne constitue pas un reçu d’acquisition.
2. Rejoindre le système par les routes existantes. Neuf liaisons supplémentaires relient les six systèmes ajoutés ; les quinze routes historiques conservent leurs coûts et distances minimales.
3. Dans la carte du système, approcher le corps à sa position présente et effectuer son balayage. Le dossier de surface donne la région, les conditions locales, les relevés déjà rapportés et les deux voies.
4. Choisir la voie basse ou haute. Le départ est enregistré avant l’ouverture de la scène. Les quarante profils utilisent douze familles de terrain et quatre accessoires de reconnaissance.
5. Se rendre à l’insertion, préparer l’abri, scanner l’indice de la voie, scanner le repère, revenir à la balise puis embarquer. La voie haute demande une véritable grimpe et un passage sur les appuis.
6. La pause permet de suspendre et reprendre la même sortie, avec position, état physique et observations. Le rapport reste présent jusqu’à confirmation de son enregistrement.

Ces reconnaissances remplissent leur propre carnet. Leurs missions adaptatrices ne versent pas les récompenses des huit chasses historiques. Les relais annexes ajoutés à la carte n’obtiennent pas automatiquement un intérieur ni une boutique ; les six ports opérationnels historiques restent identifiés par leurs protocoles existants.

## Temps partagé

L’horloge mémorise uniquement le temps de jeu actif de la campagne. Les périodes stellaires vont de 12 à 72 heures actives ; les satellites suivent leur parent avec leurs propres périodes. Les jours locaux et les saisons ont des paramètres de jeu déclarés. La fermeture du navigateur, la perte de focus, la pause et une longue interruption entre deux images ne produisent aucun rattrapage hors ligne.

Carte, anneaux, pilote automatique, radar, balayage, reconnaissance de station, amarrage et accès au sol lisent la même projection. Un rapport de station conserve son instant d’observation afin de rester valide après le déplacement de la station. Les conditions de surface sont figées au départ d’une reconnaissance pour garantir une reprise identique ; une nouvelle visite peut proposer un autre éclairage, un autre vent et une autre phase de danger.

## Portée de cette livraison

Le code raccorde le catalogue, les orbites, les routes et les reconnaissances au jeu existant. Les essais natifs et les essais de composants sont détaillés dans le suivi. L’assemblage JavaScript ciblé du client a passé ; le typage global et la construction de production restent des contrôles distincts et ne sont pas déclarés validés dans ce lot tant qu’une exécution complète ne les confirme pas.

Les villes, populations, réserves, quêtes longues, grottes, montures, économies locales et conséquences de guerre décrites dans la bible forment la suite de production. Une reconnaissance de terrain ne vaut pas une campagne complète sur chaque monde.

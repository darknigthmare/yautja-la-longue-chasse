# Planètes vivantes — reprise du 10 décembre 2026

Ce lot reprend la demande « État des planètes » : étoffer les destinations, faire évoluer lentement leurs positions pendant le jeu, relier la carte à leurs conditions d’approche et développer de vraies reconnaissances locales.

Le registre courant contient **92 corps dans 18 systèmes et 7 secteurs**. Il distingue **48 planètes** — huit chasses historiques et quarante mondes de reconnaissance —, **20 lunes**, **13 stations**, **5 ceintures**, **4 géantes gazeuses** et **2 anomalies**. Ces nombres sont calculés dans le catalogue. Une palette, une saison, un effet ou une autre illumination ne crée pas de corps supplémentaire.

## Lire le chantier

| Document | Usage |
| --- | --- |
| [Bible planétaire](BIBLE_PLANETES_VIVANTES.md) | Conception complète, temps, terrain, écologie, civilisation, retours et ambitions de développement |
| [Catalogue et identités](CATALOGUE_ET_IDENTITES.md) | Les 92 corps, leurs parents, systèmes, secteurs, rôles, terrains et visuels |
| [Catalogue JSON](catalogue-planetaire-v1.json) | Export reproductible des données réellement consommées |
| [Régions et camps V2](REGIONS_ET_CAMPS_V2.md) | Les trois régions par monde, leurs accès et la logistique du camp |
| [Catalogue régional JSON](catalogue-regions-v2.json) | Les 120 régions et les géométries de leurs 240 voies |
| [Suivi d’implémentation](SUIVI_IMPLEMENTATION.md) | Ce qui est raccordé, ce qui a été exécuté et les limites restantes |
| [Recettes et preuves](RECETTES.md) | Commandes de tests et parcours de vérification |
| [Images et sprites](ART_ET_SPRITES.md) | Atlas, cadres, pivots, sources, fallback et revue à l’échelle réelle |
| [Provenance](origine-et-canon/PROVENANCE.md) | Créations originales, conservation des identités et limites de fidélité |

## Parcours en campagne

1. Utiliser un vaisseau réellement obtenu au chantier et disponible en vol. La sélection d’une coque dans la flotte ne constitue pas un reçu d’acquisition.
2. Rejoindre le système par les routes existantes. Neuf liaisons supplémentaires relient les six systèmes ajoutés ; les quinze routes historiques conservent leurs coûts et distances minimales.
3. Dans la carte du système, approcher le corps à sa position présente et effectuer son balayage. Le dossier donne les trois régions, leurs conditions d’accès, les relevés, camps et kits disponibles.
4. Choisir une région ouverte, sa voie basse ou haute, une arrivée et éventuellement un kit pour installer le camp. Le départ est enregistré avant l’ouverture de la scène. Les quarante mondes utilisent douze familles de terrain et quatre accessoires de reconnaissance.
5. Se rendre à l’insertion, reconnaître ou installer l’abri, scanner l’indice et le repère, récupérer la cache encore présente, revenir à la balise puis embarquer. La voie haute demande une véritable grimpe. Les intérieurs exigent l’entrée et le retour par le même porche, avant la navette extérieure.
6. La pause permet de suspendre et reprendre la même sortie, avec position, état physique et observations. Le rapport reste présent jusqu’à confirmation de son enregistrement.
7. Un retour réussi ouvre la région suivante et crédite une seule fois la cache de cette région. Un camp établi permet une arrivée plus proche lors des revisites ; les deux voies partagent ses réserves et ses installations.

Ces reconnaissances remplissent leur propre carnet. Leurs missions adaptatrices ne versent pas les récompenses des huit chasses historiques. Les relais annexes ajoutés à la carte n’obtiennent pas automatiquement un intérieur ni une boutique ; les six ports opérationnels historiques restent identifiés par leurs protocoles existants.

## Temps partagé

L’horloge mémorise uniquement le temps de jeu actif de la campagne. Les périodes stellaires vont de 12 à 72 heures actives ; les satellites suivent leur parent avec leurs propres périodes. Les jours locaux et les saisons ont des paramètres de jeu déclarés. La fermeture du navigateur, la perte de focus, la pause et une longue interruption entre deux images ne produisent aucun rattrapage hors ligne.

Carte, anneaux, pilote automatique, radar, balayage, reconnaissance de station, amarrage et accès au sol lisent la même projection. Un rapport de station conserve son instant d’observation afin de rester valide après le déplacement de la station. Les conditions de surface sont figées au départ d’une reconnaissance pour garantir une reprise identique ; une nouvelle visite peut proposer un autre éclairage, un autre vent et une autre phase de danger.

## Portée de cette livraison

Le code raccorde le catalogue, les orbites, les routes et les reconnaissances au jeu existant. La suite V2 porte le terrain à **120 régions paramétrées et 240 voies**, dont **40 intérieurs**. Les 245 tests natifs V2 passent, y compris les 240 extractions physiques. Les essais de sauvegarde, de composants et de régression restent détaillés dans le suivi.

Le premier commit publié, `b07e940`, a depuis passé le typage complet et le build Vinext dans GitHub Actions (job V136 `149290546697`). Cette preuve porte sur ce commit ; la suite V2 requiert ses propres contrôles CI. Un assemblage JavaScript ciblé du client avait passé avant les derniers correctifs ; les deux essais finaux ont été interrompus par l’arrêt du service esbuild. Ils ne sont pas déclarés réussis.

La CI du premier source V2 `ea096803` a trouvé cinq erreurs de typage dans le module régional. Le correctif est appliqué avec une comparaison de 480 configurations avant/après, sans changement des niveaux ni des journaux. Le suivi conserve ce diagnostic et sépare les contrôles du commit corrigé de cet échec initial.

Les villes, populations, réserves, quêtes longues, complexes souterrains à plusieurs étages, montures, économies locales et conséquences de guerre décrits dans la bible forment la suite de production. Les camps de ce lot ont une utilité d’insertion et de reconnaissance ; le dépôt d’objets, les soins et le commerce local ne sont pas encore raccordés à ces régions.

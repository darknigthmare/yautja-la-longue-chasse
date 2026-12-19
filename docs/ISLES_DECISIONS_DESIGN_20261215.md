# The Isles — décisions de level design, d'IA et de game design

Date : 15 décembre 2026. Ces 30 décisions ont été prises par le propriétaire du projet en réponse à 30 questions. Elles servent de référence aux prochains lots de The Isles. Quand un lot s'en écarte, il le dit dans sa PR.

Les contraintes permanentes s'appliquent à toutes ces décisions :

- Les enfants ne sont jamais ciblables, blessés ni utilisés.
- Les créatures et les formes sont originales.
- Les valeurs de jeu viennent des fichiers de données (`app/game/data/*.json`).
- Les gestes yautja suivent le [chapitre culturel de la Bible](campagne/culture-yautja/README.md).

## Level design

| N° | Sujet | Décision |
|---|---|---|
| LD1 | Répartition des lieux | Les lieux sont répartis comme dans la vraie vie, en cohérence avec les biomes. La densité suit l'habitat réel : bourgs le long des routes et des côtes, fermes isolées, forêts et marais presque vides. |
| LD2 | Verticalité | Quatre axes sont prioritaires et menés ensemble : la canopée et les arbres, les toits et les pylônes, les falaises et les corniches, et les structures humaines (miradors, châteaux d'eau, antennes, éoliennes). |
| LD3 | Affûts et perchoirs | Le joueur les repère grâce à des marques yautja discrètes (entailles anciennes laissées par d'autres chasseurs). Elles ne sont visibles qu'en vision Bio-mask. |
| LD4 | Intérieurs | Tous les bâtiments s'ouvrent. Les principaux sont aménagés à la main. Les autres reçoivent un aménagement généré de façon aléatoire mais cohérente avec leur type, déterministe pour une graine donnée. |
| LD5 | Traversée | Le chasseur se déplace librement. Des couloirs naturels (rivières, canopée, lignes électriques) offrent des trajets rapides et discrets. |
| LD6 | Souterrains | On approfondit les réseaux existants (grottes, tunnels de lave, métro de Calder) : plus de salles, de passages secrets et de repaires. |
| LD7 | Identité des îles | Chaque île a sa proie signature, son légendaire et son style de chasse. |
| LD8 | Météo et saisons | Elles modifient le terrain de façon jouable : crues qui coupent des routes, neige qui garde les traces, marée basse qui ouvre des gués, brouillard qui réduit la vue. |
| LD9 | Zones interdites | Elles sont toujours ouvertes, mais très gardées. Y entrer sans préparation est dangereux. |
| LD10 | Repères | Les repères viennent du Bio-mask, selon le contexte : pistes, odeurs et chaleur apparaissent au balayage. Il n'y a pas de marqueur permanent. |

## IA

| N° | Sujet | Décision |
|---|---|---|
| IA1 | Humains armés | Ils agissent en escouades coordonnées : repérage, encerclement, appels radio, tirs de couverture, repli s'ils subissent des pertes. |
| IA2 | Civils | Quatre réactions coexistent selon l'individu : la fuite et la panique qui se propage, l'appel à la police (l'alerte monte avec un délai), le tournage et le partage de vidéos (les rumeurs attirent curieux et chasseurs de primes), et la sidération (rester figé ou se cacher sur place). |
| IA3 | Mémoire | Elle est tenue par zone. Un bourg attaqué reste méfiant pendant plusieurs jours de jeu (patrouilles, couvre-feu, pièges), puis la méfiance retombe. |
| IA4 | Faune | Un écosystème est simulé autour du joueur (chaîne alimentaire, migrations). Il est simplifié au loin. |
| IA5 | Légendaires | Trois approches sont combinées. Chacun a un comportement unique (routine, territoire, ruses, phases). Il est renforcé par rapport à son espèce. Il garde en mémoire les rencontres passées avec le joueur. |
| IA6 | Chasseur Bad Blood | Trois formes sont menées en parallèle : un rival persistant qui chasse dans l'archipel, des rencontres ponctuelles sous forme d'événements dynamiques, et un boss scénarisé à la fin d'un arc de contrats. |
| IA7 | Détection du camouflage | Elle combine plusieurs moyens : les chiens au flair, les caméras thermiques et les drones (alerte 4 et 5), les pièges et les capteurs (fils-pièges, farine, détecteurs de mouvement), ainsi que la pluie, la fumée et les arrosages. |
| IA8 | Alerte 5 (ARGOS) | L'île est d'abord bouclée (quais et ciel). Une traque ARGOS de plus en plus intense suit, avec un équipement anti-camouflage. Les chefs d'équipe sont des proies d'honneur. |
| IA9 | Difficulté | Des préréglages sont proposés, plus des curseurs détaillés (perception, agressivité, réaction) pour l'accessibilité. |
| IA10 | Compagnons IA | Un chien de chasse yautja venu du chenil et un membre du clan (élève ou aîné) peuvent être convoqués selon leurs fonctions. |

## Game design

| N° | Sujet | Décision |
|---|---|---|
| GD1 | Boucle de jeu | Trois boucles sont menées en parallèle : la traque qui mène au trophée puis à l'honneur, les contrats du clan, et le bac à sable avec ses événements. |
| GD2 | Code d'honneur | La sanction est graduée : d'abord une perte d'honneur, puis le blâme du clan. Si la faute se répète, le chasseur devient Bad Blood et un Enforcer est envoyé. |
| GD3 | Équipement | Il se débloque de trois façons selon l'objet : par le rang du clan (armurerie), trophée par trophée (pièces liées à une proie phare), ou par la fabrication à partir de prélèvements. |
| GD4 | Mort et échec | Le chasseur revient au dernier repaire et perd le trophée en cours. Sur l'écran de game over, il peut aussi choisir l'autodestruction. À la réapparition, tout cela n'a jamais eu lieu : aucune conséquence ne reste dans le monde. |
| GD5 | Économie | Elle est complète : ressources issues de la chasse, commerce entre clans, entretien du vaisseau. Il n'y a pas de monnaie humaine. |
| GD6 | Multijoueur | Trois modes : la chasse en coopération (de 2 à 6 chasseurs d'un même clan), la rivalité entre chasseurs (trophées comparés, défis d'honneur) et le mode asymétrique (humains contre yautja). |
| GD7 | Durée de session | Elle dépend de la proie ou de la cible humaine de marque : de 20 à 40 minutes pour une chasse ordinaire, plus d'une heure pour les grandes cibles. |
| GD8 | Saisons | Elles suivent un cycle en jeu, d'environ 2 heures de jeu par saison. |
| GD9 | Récit | Deux formes sont menées en parallèle : une campagne scénarisée en chapitres, et des arcs qui naissent des chasses (rumeurs, vengeances, légendes locales) autour du fil rouge de la Bible (ARGOS, Hale, Bad Blood). |
| GD10 | Furtivité et combat | Les deux sont récompensés : la traque furtive rapporte plus d'honneur, et le duel ouvert face à une proie armée et digne est valorisé aussi. Le massacre n'est pas récompensé. |

## Découpage en lots

Chaque lot part de l'état réel du code. Il commence par relever ce qui existe déjà (alerte à cinq niveaux, relève au repaire, chenil, Bad Blood, saisons de la suite 2 de la Bible, multijoueur Supabase) et ne réécrit pas ce qui fonctionne. Chaque lot livre des tests, une recette dans le navigateur avec des captures dans `production/qa/evidence/`, et une PR séparée.

| Lot | Contenu | Décisions |
|---|---|---|
| A | Habitat réel par biome, intérieurs générés cohérents, marques d'affût Bio-mask, repères Bio-mask contextuels | LD1, LD3, LD4, LD10 |
| B | Verticalité sur les quatre axes et couloirs naturels | LD2, LD5 |
| C | Proie signature et légendaire par île, légendaires à comportement unique et à mémoire | LD7, IA5 |
| D | Météo jouable (neige et traces, marée et gués, brouillard) et cycle des saisons | LD8, GD8 |
| E | Escouades coordonnées, moyens de détection, bouclage puis traque ARGOS, zones interdites gardées | IA1, IA7, IA8, LD9 |
| F | Quatre réactions des civils, mémoire par zone, rumeurs et vidéos | IA2, IA3 |
| G | Bad Blood sous ses trois formes | IA6 |
| H | Écosystème autour du joueur | IA4 |
| I | Code d'honneur gradué, Enforcer, furtivité et duel récompensés | GD2, GD10 |
| J | Game over avec relève et autodestruction sans conséquence, préréglages et curseurs de difficulté | GD4, IA9 |
| K | Compagnons convocables (chien du chenil, membre du clan) | IA10 |
| L | Équipement débloqué de trois façons et économie complète | GD3, GD5 |
| M | Souterrains approfondis | LD6 |
| N | Boucles de jeu parallèles, durée selon la cible, campagne scénarisée et arcs émergents | GD1, GD7, GD9 |
| O | Rivalité et mode asymétrique en multijoueur | GD6 |

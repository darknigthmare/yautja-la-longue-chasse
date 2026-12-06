# Monde natal V245 — les aventures portent la chasse

[Catalogue des dix régions](campagne/quetes-regionales-v245/README.md) · [Conception et références](campagne/quetes-regionales-v245/conception.md) · [Recette](qa/homeworld-v245/README.md)

## Pourquoi cette reprise

Le projet est un jeu d’action où l’on incarne un chasseur Yautja. La V244 avait trop fait reposer ses récits sur l’examen de traces : 120 quêtes sans combat, 74 avec combat facultatif et seulement 6 avec combat imposé sur toutes leurs branches. La V245 reprend les **mêmes 200 identifiants** en recentrant les aventures sur des chasses, des affrontements et des rencontres qui portent l’histoire. Elle n’ajoute pas deux cents entrées au compteur V244.

Chaque région comprend vingt aventures, dont au moins seize chasses. Les chasses exigent, même sur leur branche la moins combative, au moins deux affrontements distincts et trois proies vaincues. Plusieurs sorties longues dépassent ce minimum. Les autres aventures ménagent des moments de transmission, d’échange, de rivalité et de vie du clan.

Le découpage conserve huit amorces de surface, huit aventures souterraines et quatre prolongements Élite par région ; quatre séries de trois chapitres et huit aventures autonomes. Les huit aventures souterraines utilisent les deux niveaux existants, sans compter vingt quêtes par étage. Les quarante contrats V242/V243 restent séparés de ce catalogue.

## Boucle jouée

Une découverte ou un échange au hall engage la situation. Le chasseur doit ensuite rejoindre ses terrains, affronter ses proies, examiner ou récupérer ce qui donne un sens à la suite et prendre une décision sur place. Une première victoire ne clôt pas nécessairement le problème : la suite peut conduire à une seconde poursuite, un groupe plus dangereux ou un nouveau chapitre après le retour.

Le moteur distingue les actes de chasse et les interactions E. Un marqueur de combat n’offre pas un bouton pour certifier une victoire. La reconnaissance de la prise exige la mort de la créature native associée et son reçu de combat. Chaque proie possède son identifiant ; une ancienne victoire ou celle d’un autre objectif ne la remplace pas.

Les choix modifient l’activité, l’objectif, le commentaire ou le nombre de proies de l’acte suivant. Les branches se rejoignent ensuite. Les conséquences sont conservées dans le carnet ; cette structure ne prétend pas simuler toutes les conséquences politiques ou environnementales d’un RPG commercial.

## Personnages et parole

Les conversations utilisent les halls réellement visitables. L’interlocuteur apparaît avec une pose adulte existante, adaptée à son rôle et stable pour son identité. Le point de dialogue et l’acteur ont la même implantation. Le chasseur s’en approche à pied et hors danger.

**Chaque nouvelle pression sur E prononce une réplique.** Maintenir E ne déroule pas la conversation entière. La réplique précédente reste lisible et le carnet conserve les lignes réellement prononcées, y compris au milieu d’un échange interrompu. Après la dernière réplique, le texte reste visible quelques secondes ; une éventuelle réflexion personnelle s’affiche ensuite.

Les commentaires personnels suivent les actes accomplis. Ils donnent la réaction du chasseur face à ce qu’il vient de vivre. Ils ne constituent pas une voix distante d’un PNJ ni une connaissance omnisciente. Les répliques sont des sous-titres écrits ; cette version ne produit ni doublage audio ni animation faciale.

Le HUD évite de répéter les mêmes répliques dans le fil d’événements. Sur le format étroit testé, le panneau de conversation est placé au-dessus des personnages et les sous-titres de fin gardent la santé visible.

## Combats régionaux

Les rencontres ajoutent une à trois créatures ordinaires du biome, jouées par le moteur V242 et ses tactiques V243. Elles gardent leurs points de vie, télégraphes, coûts d’attaque, collisions, dégâts et vulnérabilités natifs. Les sources graphiques existantes sont réutilisées.

| Région | Proie native des rencontres |
| --- | --- |
| Marches de Cendre | Traqueur des scories |
| Désert de Verre | Fouisseur des éclats |
| Jungle des Piliers | Traqueur des racines |
| Marais Luminescents | Carapace des eaux sombres |
| Chaîne des Orages | Chasseur des corniches |
| Côte des Léviathans | Chasseur des récifs |
| Grottes Thermiques | Rampant des fumerolles |
| Couronne Froide | Pisteur du givre noir |
| Ruines de la Première Cité | Traqueur des jardins de pierre |
| Réserve Interdite | Prédateur du vallon isolé |

Le moteur espace les corps et contrôle l’accès aux points d’apparition. Les rencontres de quête ne multiplient pas les dominants nommés. Leurs prises ne créditent pas en parallèle un ancien contrat ni une récompense ordinaire supplémentaire.

Les affrontements de ce catalogue utilisent les grottes et les territoires élites extérieurs. Une amorce de surface peut y conduire. Les variantes d’une branche changent le nombre de créatures et les actions demandées ; elles ne créent pas un nouveau couloir physique à chaque ligne de texte.

## Sauvegarde et anciennes sorties

Les nouveaux départs du Garage activent `questVersion: 245` et prennent leur état dans `homeworldQuestsV245`. Une sortie V244 déjà suspendue garde son catalogue et sa simulation d’origine. La V244 n’a reçu qu’un export de son pool géométrique existant, sans réécriture de ses définitions ni de ses règles.

La progression V245 inclut l’acte, les décisions, le curseur de dialogue et les identifiants des prises partielles. Les événements de dialogue et de prise déclenchent une préservation immédiate de la sortie dans l’interface. Le rejeu des commandes natives reconstruit l’état ; le HUD ne peut pas attribuer une avancée.

Un retour vivant et sûr consigne aussi les aventures inachevées. Les proies déjà consignées dans une rencontre partielle ne réapparaissent pas au départ suivant. Après mort ou secours, ce qui n’avait pas encore été rapporté reste à refaire. Une sortie déjà réglée ne verse pas une seconde récompense.

Une progression partielle V244 reste conservée dans son registre historique. Elle n’est pas convertie en actes V245 : après le règlement de l’ancienne sortie, une aventure réécrite encore non reconnue commence à sa nouvelle amorce. Une sortie V244 suspendue peut, elle, être reprise avant ce règlement.

Les récits achevés en V244 sont conservés comme mémoires historiques, avec leur titre et leur prémisse d’origine. Ils peuvent débloquer leurs suites sans recevoir des décisions V245 fictives. Leur amorce ne revient pas comme une aventure inconnue. Une progression V245 qui aurait déjà commencé demeure reprenable, mais la reconnaissance historique empêche un deuxième paiement.

## Fichiers et vérifications

Les données jouées sont dans `app/game/data/quests-v245/`. La bible et son [résumé structuré](campagne/quetes-regionales-v245/catalogue-summary.json) sont générés depuis ces mêmes fichiers par `scripts/build-homeworld-quest-bible-v245.mjs`. Le contrôle vérifie notamment tous les chemins de décision, les minima de chasse, les contacts de hall, les dialogues, les commentaires, les préalables et l’absence de cycles.

Les résultats exécutés, leurs commandes et leurs limites sont consignés dans [docs/qa/homeworld-v245](qa/homeworld-v245/README.md). La recette distingue les tests de simulation, les composants rendus, les scénarios Chromium avec positions préparées et un véritable départ/rechargement du Garage. Un trajet automatisé intégral ne remplace pas les essais humains des deux cents aventures.

## Portée de cette livraison

Les scènes, répliques et coutumes ajoutées sont des créations du projet. Les comportements visent la compatibilité avec les références retenues ; une réussite de test ne certifie pas une fidélité culturelle ou artistique 1:1 à toute la franchise. Les budgets de durée restent à mesurer auprès de joueurs.

Les PNJ utilisent des poses fixes existantes. Les objets cités par les textes ne disposent pas tous d’une nouvelle illustration et d’une interaction physique spécifique : les points d’acte restent des repères de navigation. Les gestes de la bible sont des indications de mise en scène. Aucune nouvelle escorte mobile, capture vivante, porte dynamique, arme exclusive ou cinématique n’est déclarée réalisée par ce raccord.

La livraison prolonge la PR #255 en brouillon sur `feat/homeworld-traversee-v236`, depuis `4cf6730892774c20d75b8b4a4e376c7f7a7f8141`. Elle n’est pas déclarée fusionnée dans `main` ni déployée en production.

# Vérification documentaire — passe parallèle R5

**8 décembre 2026 · SYS-02, SYS-10 et SYS-18 · Conception vérifiée, gameplay non exécuté.**

Parent documentaire : **a4abe6f8e983165910d9eb31dac3daa72a7742df**, livraison R4 dans la [PR #288](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/288). Les sources de jeu inspectées restent celles de **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. La [PR #286](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/286), qui rassemble R1–R3, est déjà fusionnée ; son merge sur main est **cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c**. Les statuts de fusion et les révisions d’audit restent distincts.

Ce relevé accompagne le [lot commun R5](LOT-PARALLELE-SYS02-SYS10-SYS18-R5-20261208.md). Le [relevé machine](VERIFICATION-PARALLELE-R5-20261208.json) expose les comptes et les empreintes des **23 fichiers de contenu** ; les deux rapports sont exclus de leurs propres empreintes.

## Résultat et portée

| Ensemble | Contrôle effectué | Résultat documentaire |
| --- | --- | --- |
| Recettes R5 | Schéma, titres, champs non vides, préconditions/actions/attendus/invariants, priorités et IDs | **42 recettes** : 12 SYS-02, 12 SYS-10, 12 SYS-18 et 6 communes ; toutes non exécutées. |
| Recettes cumulées | IDs R1–R5 distincts et statuts antérieurs conservés | **210 recettes déclaratives**, sans promotion en preuve de gameplay. |
| Voyages SYS-02 | Manifeste, unités, ancres, admissibilité, graphes et reprises | **4 voyages, 51 états, 129 transitions et 10 terminaux**. Les reprises reconnaissent aussi un état terminal déjà durable. |
| Profils SYS-10 | Provenance, acquisition, compatibilité, métriques, graphes et retours | **4 profils, 50 états, 82 transitions et 13 terminaux**. Livraison du fret, accusé et retour du porteur restent distincts. |
| Protocoles SYS-18 | Préconditions, présentation, propriétaire, engagement, précision de reprise et isolement | **4 protocoles, 38 états, 59 transitions et 12 terminaux**. Les garanties des writers restent attribuées à leur véritable appelant. |
| Métriques de mobilité | Unité et base déclarées ; nombres finis et bornés ou inconnues nulles | **15 valeurs proposées non qualifiées dans ces parcours**, dont des seuils natifs repris avec leur provenance, et **13 mesures à produire**, conservées à null. |
| Liaisons aux sources | Chemins suivis, symboles présents et limites déclarées | **50 couples fichier/symbole distincts**, retrouvés dans les sources de la branche inspectée. |
| Production R5 | Comparaison des CSV aux cinq colonnes des tableaux des trois chapitres | **36 tâches** uniques, avec priorité, dépendances et acceptation ; toutes à implémenter. |
| Production cumulée | Reprise exacte des 144 lignes antérieures puis ajout des 36 lignes R5 | **180 tâches**, **414 dépendances nommées** après développement des plages ; aucun cycle de tâches. |
| Triage | IDs, fiches de base, périmètres et limites d’audit | **19 systèmes**, dont quinze approfondis dans les cinq passes ; aucun taux d’achèvement runtime déduit. |
| Bible principale | Retrait en mémoire du seul nouveau paragraphe R5 puis comparaison au parent | Texte antérieur identique ; missions, décisions et programmes historiques conservés. |
| Livrables propres à R1–R4 | Comparaison binaire avec le parent | **59 fichiers antérieurs inchangés** : 11 R1, puis 16 pour chacune des passes R2, R3 et R4, rapports compris. |
| Liens et chemins | Nouveaux liens des fichiers modifiés et totalité des liens des nouveaux documents, y compris les références Markdown | Cibles locales résolues dans l’arbre Git ; fichiers et dossiers non matérialisés par le checkout partiel pris en compte. Comptes exacts dans le relevé machine. |
| Périmètre et espaces | Diff de campagne et contrôle Git des espaces | **25 fichiers R5**, dont 16 nouveaux et 9 index/fiches existants ; aucun fichier de runtime ou asset modifié. |

Les catalogues réunissent **139 états de conception et 270 transitions**. Tous les états sont accessibles depuis leur entrée ; chaque état peut rejoindre un terminal ; les terminaux n’ont pas de sortie. Cela valide une structure logique, sans prouver que le corps chargé traverse une porte ni qu’une animation reproduit son déplacement.

Les trois chapitres et le raccord commun représentent environ **15 100 mots**. Chaque chapitre décrit quatre parcours originaux en six phases : douze pour R5, soixante pour les cinq passes. Le scénario de raccord sert à examiner leurs interactions et n’ajoute pas une mission historique. Les **68 missions, L-01 à L-10, le programme des 40 quêtes biomask et les arcs de loyauté** restent conservés.

## Méthode de contrôle

1. Charger les sept catalogues/scénarios JSON, contrôler statuts, identifiants, champs et provenance. Le huitième JSON R5 est le relevé de vérification lui-même.
2. Parcourir les trois familles de graphes depuis leur entrée. Vérifier destinations, accessibilité, chemin vers une issue et absence de sortie des terminaux ; relire séparément les conditions matérielles de ces transitions.
3. Vérifier les contrats propres à chaque catalogue : personnes/appareil/fret/réservations/réception et échelles pour les voyages ; obtention, gabarits et compatibilité pour la mobilité ; présentation, engagement, point de reprise et domaines isolés pour les transitions.
4. Contrôler les métriques numériques : unité, justification, valeur dans ses bornes et statut explicite. Une donnée à mesurer garde ses trois valeurs nulles ; elle n’est ni zéro ni une performance qualifiée.
5. Retrouver les symboles dans les fichiers du parent. Lire les callers pertinents pour distinguer état calculé, écriture confirmée, affichage et passage physique. La présence d’un symbole ne constitue pas un test de comportement.
6. Comparer les tableaux de tâches aux CSV, conserver exactement le cumul précédent et développer les plages de dépendances avant recherche de cycles. Les dépendances inter-systèmes ne dispensent pas de raccorder les vrais propriétaires lors de l’implémentation.
7. Résoudre les liens directs et les définitions de références Markdown contre l’arbre du dépôt. Les liens historiques non modifiés restent hors de cette recertification.
8. Comparer la bible hors nouveau paragraphe, puis les 59 livrables antérieurs. Contrôler le périmètre, les espaces Git et les empreintes avant publication. Aucun contrôle documentaire ne lance de build ou de simulation de jeu.

## Relecture croisée et corrections intégrées

Les trois auteurs ont relu un autre domaine ; le lot commun et ses six recettes ont également été confrontés aux contrats observés. Les corrections suivantes sont présentes dans les chapitres, catalogues ou recettes concernés.

- **Admission d’une monture et réception réelle :** l’accueil peut être accepté avant le départ, mais la réception nominative suit le débarquement. Une réservation n’est pas un animal arrivé au clan.
- **Redépart après réparation :** énergie, pilote, droits, charge et route sont réévalués. Réparer n’équivaut pas à recharger ; la machine conserve ses consommations et son état réel.
- **Retour du porteur :** le coffre reçu, l’accusé source et le trajet de retour ont des étapes explicites. Une panne de retour ne remet pas le coffre déjà livré dans l’engin. La clôture du prêt attend la réception propre du porteur.
- **Rendez-vous avec une coque :** sortir d’une rencontre ne donne pas un accès direct à l’épave ou à son fret. Le graphe repasse par le trajet et vérifie rendez-vous, arrimage et accès.
- **Reprise de voyage :** les phases interrompues reconnaissent la dernière phase durable, y compris les terminaux déjà écrits. Les journaux, propriétaires et reçus font foi ; une position seule ne prouve pas l’opération.
- **Solde nul pendant F2 :** la recette prépare 180 marques restantes après F1 puis confirme le supplément natif pour atteindre zéro. Elle ne suppose plus une modification libre du solde pendant une rotation dont l’état est déjà engagé.
- **Sortie Homeworld bloquée :** le retour explicite V111 vers un ancien point extérieur proche enregistré par un cargo interrompu sans charge est conservé comme issue native lorsque ses conditions sont réunies. Ce n’est ni une marche à travers la porte ni une nouvelle ancre improvisée.
- **Réception dans le protocole de transition :** effet durable, accusé et clôture source sont séparés ; la reprise reconnaît aussi une clôture déjà acquise.
- **Portée du refus d’écriture :** les contrôleurs de mobilité identifiés, le Canvas général et l’archive V14 ne sont pas déclarés équivalents. Le callback void du Canvas reste une limite précise ; R5 n’y attribue pas une garantie universelle de gel.

## Sources voisines et frontières préservées

| Chantier | Révision lue ou observée | Portée conservée |
| --- | --- | --- |
| [#278, secours et visite](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278) | a094faba08196d32e43c84cd92fbf63af888926f | Rapport primaire E/F2 lu : supplément distinct, retour préparé, débarquements explicites, réservation des trois spécialistes jusqu’à la fin réelle, reprise de salle. Aucun transport général de fret ou de montures. |
| [#270, abordage](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270) | 1b3e33bdbf5eb41005ea03489dae8cef4325253b | Rapport primaire V14 lu : combat, décision et retour, configuration engagée, premier snapshot avant simulation et refus d’écriture. Pas de seconde archive d’abordage proposée. |
| [#269, sellerie et écosystème](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269) | 9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4 | Rapport de sellerie V19 lu : matériaux, recrutement, BOND, reçu et réduction de fatigue dans les exercices admis. Pas de soin, nouveau transport ni bonus généralisé. |
| [#287, éclaireurs et laisse](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/287) | 98c4ded4426766ce5d55783409084cbf946b7b24 | Frontières des acteurs observées ; drone, éclaireur ailé, chien et monture ne deviennent pas interchangeables. Aucun audit intégral de cette branche revendiqué. |

Ces têtes étaient ouvertes et non fusionnées au relevé initial R5. Leurs tests et comptes de réussite ne sont pas repris comme résultats de cette passe. Les observations héritées dans le triage restent attachées à leur passe d’origine ; seules les lignes mises à jour portent les nouveaux constats.

Le [guide Level Design épinglé par le projet](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/level-design/SKILL.md) a été lu : les métriques viennent du contrôleur réel, la route doit rester franchissable avec la charge et les moyens disponibles, et la connexité logique ne prouve pas une traversée spatiale. Aucune valeur d’exemple d’un autre moteur n’a été importée comme mesure du jeu.

Les empreintes antérieures restent historiques à leurs livraisons : [R1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d62f7e942cdbf695aafebe0526e5c1bb21a0d176/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R1-20261208.json), [R2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/91fa937784f99a37d298c9b671c59ba928612d41/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R2-20261208.json), [R3](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R3-20261208.json) et [R4](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a4abe6f8e983165910d9eb31dac3daa72a7742df/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R4-20261208.json). Les index recevant des liens R5 ne correspondent plus à leurs anciennes empreintes ; les rapports antérieurs ne sont pas réécrits.

**Aucun test runtime, build, parcours navigateur, mesure de performance ou examen artistique exécuté pour cette passe documentaire. Aucun sprite, animation ou son nouveau produit.** Les parcours, adaptateurs et comportements ajoutés par R5 restent à implémenter et à qualifier dans les PR de code correspondantes.

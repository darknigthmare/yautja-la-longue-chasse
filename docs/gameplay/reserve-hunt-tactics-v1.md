# Réserves — perception, ripostes et HUD de terrain

Suite du chantier : [ramures et dissimulation sur plusieurs plans](reserve-hunt-habitat-v1.md).
Les attestations ci-dessous restent celles du jalon tactique indiqué.

**Continuation du 8 décembre 2026.** Ce chantier prolonge les [28 secteurs hybrides](reserve-hunt-hybrid-v2.md) et la [préparation persistante](reserve-hunt-command-v1.md). Il concerne les nouvelles chasses engagées depuis la console, la lecture du terrain et la réaction des individus déjà présents au manifeste.

Les profils de combat, les distances, les durées et les adaptations d'interface sont des règles originales du jeu. Ils ne constituent pas une affirmation de comportement universel des humains, espèces extraterrestres ou clans Yautja. Les ressources et identités du catalogue existant sont conservées.

## But jouable

Les trois vues offrent des choix de terrain. Les proies doivent maintenant exploiter ces choix : percevoir une menace, réagir à un bruit, chercher une dernière position connue, préparer une attaque identifiable, puis laisser une possibilité de réponse. Une proie perdue de vue ne doit pas recevoir en permanence les coordonnées exactes du joueur.

Le HUD doit rendre cette boucle lisible : espace de jeu dominant, cible et neutralisation, intention visible, danger annoncé au bon emplacement, accès au réseau nommé pendant la pause et cap vers une entrée physique.

## Contrats de campagne

Le lancement ajoute explicitement `encounterRules: 'tactics-v1'` à `layout: 'hybrid-v2'`. La même transaction engage le manifeste, les captifs, les soutiens, le coût et les règles. L'extension persistante est `active.hybrid.tactics.version = 1`.

| Sortie ou commande | Règles conservées |
| --- | --- |
| Ancienne commande sans `layout` | Terrain et simulation historiques V1. |
| Ancienne commande avec `layout: 'hybrid-v2'` seulement | Terrain hybride et comportement V2 d'origine. |
| Nouveau départ depuis la console | Terrain hybride et perception tactique explicitement enregistrée. |
| Sauvegarde d'une sortie déjà engagée | Ses règles restent inchangées après rechargement. |

L'activation des nouvelles règles exige le tick zéro de l'insertion. Le writer n'accepte pas une extension ajoutée manuellement à une ancienne sortie. Les commandes de versions inconnues ou dépourvues du terrain compatible sont refusées. Une écriture refusée conserve la sauvegarde précédente et réessaie exactement la même commande.

## Perception et décision

La décision et la navigation restent séparées. La simulation tactique exprime un objectif; le cheminement existant conduit l'acteur autour des obstacles et jusqu'aux entrées. Le système garde les identifiants du manifeste et ne génère pas d'adversaires supplémentaires au changement de vue.

- La vision utilise la scène, la portée, l'orientation et les obstacles.
- Un bruit conserve sa position et sa date d'émission. Il n'actualise pas la position cachée de son auteur.
- La mémoire expire et la recherche inspecte la zone connue avant une nouvelle décision.
- La perception des créatures et les réactions des rivaux sont adaptées à leur rôle.
- Les traces suivies par le groupe proviennent des informations effectivement accessibles aux nouvelles règles.
- Les données de bruit, de trace, d'observation et de retour visuel restent bornées et sont sauvegardables.

Les états d'intention distinguent la vigilance, l'investigation, la recherche, l'engagement, le repli, la préparation d'attaque et la récupération. Le rendu ne doit montrer une intention que pour un contact effectivement perceptible dans le secteur.

## Ripostes et possibilités de réponse

Les préparations d'attaque enregistrent une destination et une échéance. Le joueur peut lire la menace puis se déplacer, prendre un couvert, esquiver ou profiter de la hauteur lorsque la géométrie le permet. La phase de récupération crée une occasion de neutralisation.

Les profils couvrent les lignes de tir humaines, la tireuse de précision, les charges de créatures, la frappe lourde, le filet du rival maître-filet et l'approche du traqueur Yautja. Le retrait des équipements des proies ne retire pas les capacités naturelles des créatures.

| Profil du catalogue | Intention de combat | Réponse offerte au joueur |
| --- | --- | --- |
| Humain armé | Cherche une distance de tir et prépare sa rafale; se replie lorsque sa santé devient basse. | Briser la ligne de vue ou quitter le point annoncé, puis exploiter la récupération. |
| Tireuse de précision | Prépare plus longuement un tir à distance. | Lire l'axe du tir, se déplacer et se rapprocher par les couverts. |
| Créature poursuivante | Défend son territoire, perçoit une odeur proche et charge physiquement vers son point visé. | Quitter la ligne de charge; la cible verrouillée ne se déplace pas avec le joueur. |
| Créature lourde | Annonce une frappe locale au sol. | S'écarter ou exploiter un palier réellement hors de sa portée verticale. |
| Maître-filet Yautja | Prépare un lancer vers une position précise. | Éviter la zone; un saut ou une esquive rompt une entrave reçue. |
| Traqueur Yautja | Approche sous camouflage, contourne puis ferme la distance pour ses lames. | Détecter un contour au scanner, réagir à sa révélation et à sa préparation d'attaque. |
| Humain ou Yautja à armement neutralisé | Cherche la voie de fuite. | Poursuivre, neutraliser puis maintenir l'interaction de capture. |

Pendant la fermeture visuelle d'une entrée, le joueur ne doit pas subir une attaque qu'il ne peut pas éviter. Après activation du retour, il est à bord de la navette pendant le rappel; ses auxiliaires restent exposés tant qu'ils ne l'ont pas rejointe. La protection ne suspend pas le reste du territoire et n'accorde aucune extraction instantanée aux soutiens.

## Lecture du terrain

Pendant la chasse hybride, le grand en-tête de préparation cède son espace au HUD de terrain. Le bouton Retour conserve sa sauvegarde des dernières entrées. La préparation et le bilan gardent leur présentation complète.

La sélection anticipée d'un coup et son exécution utilisent le même calcul. Le joueur peut distinguer portée, profondeur, hauteur, couvert, orientation, récupération et restriction d'équipement. Une jauge de neutralisation doit informer de la progression vers la capture vivante sans être confondue avec la santé.

La carte en pause montre des secteurs nommés, les connexions praticables et un cap. Elle ne modifie aucune position. Le guidage utilise le prochain seuil à atteindre; le retour devient un objectif explicite lorsque les proies de la sortie sont réglées.

## Critères de vérification du chantier

| Domaine | Comportement à constater |
| --- | --- |
| Compatibilité | Les anciennes commandes restent rejouables et aucune chasse engagée ne reçoit de nouvelles règles implicitement. |
| Perception | Une cible invisible ne met pas à jour sa position connue; un bruit est localisé où il a été émis. |
| Riposte | Une préparation peut être évitée; l'impact respecte la profondeur, les obstacles et l'élévation. |
| Arrivée et retour | Le joueur ne reçoit pas de coup pendant une transition bloquant ses commandes ni après embarquement; les auxiliaires gardent leurs risques. |
| Sauvegarde | Rechargement, refus d'écriture et réessai exact conservent les mêmes décisions, échéances et identités. |
| HUD | Cible, neutralisation, intention et cap reflètent la simulation; aucune connaissance exacte des proies hors champ n'est ajoutée par la présentation. |
| Accessibilité | Commandes tactiles, focus, pause externe, mouvements réduits et formats mobiles restent utilisables. |

## Revue indépendante et défauts corrigés

La revue a comparé 2 400 entrées sur les quatre mondes entre le V2 historique du commit `2f659024` et le nouveau code sans extension tactique : les snapshots JSON restent strictement identiques à chaque tick. Elle a également validé 4 800 snapshots tactiques, soit 1 200 ticks par monde, avec six profils de proies et un groupe comprenant acolyte, chien et monture; la sérialisation conserve des états acceptés par le validateur.

Deux défauts reproduits ont été corrigés. Un Cryostalker au sol pouvait atteindre le chasseur situé sur la plateforme haute des racines : le déclenchement et l'impact vérifient maintenant aussi la hauteur de l'attaquant. Une définition de proie inconnue pouvait provoquer une exception pendant l'import : elle est désormais rejetée avant tout calcul du profil. Les reproductions minimales ont été rejouées indépendamment après correction, et leurs régressions font partie des tests du moteur.

La validation a aussi corrigé la fin d'approche du traqueur Yautja, qui restait à distance après son contournement, ainsi qu'une règle CSS de retour à la ligne qui répartissait le contenu de la pause en colonnes hors écran.

## Résultats de la recette

| Contrôle | Résultat du lot tactique |
| --- | --- |
| Dix suites Réserve : préparation, campagne, rendu, routage, terrains, simulation et tactique | 123 cas distincts réussis. |
| Réserve V66 historique | 11 cas réussis. |
| Contrats gantelet V133/V141 | 9 cas réussis. |
| Total de logique et rendu | **143 cas distincts réussis**, aucun ignoré. |
| ESLint ciblé sur les sources, tests et recette modifiés | Réussi. |
| TypeScript global, GameClient et sauvegardes compris | [Réussi sur b6000ab](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48111462098/job/147637324783). |
| Build frontend `vinext` | [Réussi sur le même commit](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48111462681/job/147637326258). |
| Recette navigateur complète du lot tactique | **58 contrôles réussis**, aucune exception et aucune ressource demandée manquante. [Job exécuté](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48111462098/job/147637325396). |

Le lot final de **143 tests** a passé intégralement dans la CI, sans échec, annulation ni test ignoré. Deux régressions supplémentaires concernent le pilote de test : repartir d'une position légale près d'un obstacle, puis approcher une proie dont le centre est trop proche d'un couvert pour le gabarit du joueur. Les 28 cas de la suite simulation V2 réussissent après ces corrections, qui ne modifient pas le moteur du jeu. Le total ne compte aucune répétition.

Le pilote garde une marge de navigation de 30 unités; seul le raccord depuis la position légale du joueur utilise son vrai rayon de 18. Pour une proie près du couvert, il choisit une approche accessible avec ligne libre à moins de 64 unités, puis continue à émettre les commandes ordinaires de déplacement, de neutralisation et de capture. Le marché conserve ses noms individuels incluant le convoi : le scénario armé lit désormais ce nom dans l'offre réelle, au lieu de chercher un titre incomplet.

Le [workflow Réserves](../../.github/workflows/reserve-hunt-tactics.yml) automatise le graphe TypeScript global et, dans un autre job, ces treize suites puis le parcours navigateur. Il utilise le headless shell correspondant au `playwright-core` verrouillé, conserve les empreintes des sources ainsi que les captures et rapports, y compris en cas d'échec. Les changements de Réserves, de sauvegarde, de GameClient ou des dépendances déclenchent ce contrôle dans la PR; le push sur `main` le reconduit après intégration.

La recette joue la préparation, le largage avec acolyte et chien, les trois vues, les sauts, le scan, les ordres, la pause et ses onglets, les formats mobiles, le refus d'écriture, son réessai exact et le rechargement. Elle poursuit la même proie, mesure les jauges de neutralisation et de fermeture du caisson, vérifie le retour automatique malgré un ancien cap manuel, rappelle physiquement les survivants, clôt le bilan puis archive. Une seconde sortie vérifie les mains nues et la sortie sauvegardée. Une campagne indépendante conserve l'armement original de Sere Voss, observe l'annonce de sa rafale, l'impact et la récupération, puis recharge exactement la mémoire de rencontre.

| Fenêtre de recette | Hauteur du terrain | Part de la hauteur totale |
| --- | --- | --- |
| 1 440 × 900 | 739,5 px | 82,2 % |
| 390 × 844 | 532,3 px | 63,1 % |
| 360 × 800 | 490,5 px | 61,3 % |

Les boutons tactiles conservent une cible d'au moins 44 px. La pause garde ses actions dans la fenêtre et son contenu long défile à l'intérieur du panneau. Ces mesures décrivent l'interface exécutée dans le banc de recette; elles ne constituent pas une mesure de fréquence d'images.

## Captures et preuves conservées

Les captures proviennent de l'exécution réussie du commit `b6000ab2c603a2237c452a7ddece6283751bc970`. Les SHA-256 des **20 sources suivies** dans le [rapport navigateur](reserve-hunt-tactics-evidence/browser-qa.json) correspondent au checkout de livraison. Les captures n'ont pas été retouchées.

- [Traque isométrique](reserve-hunt-tactics-evidence/isometric.png), [passage latéral](reserve-hunt-tactics-evidence/side.png) et [combat en profondeur](reserve-hunt-tactics-evidence/depth.png).
- [Carte tactique nommée](reserve-hunt-tactics-evidence/tactical-map.png) et [cap de retour après capture](reserve-hunt-tactics-evidence/return-route.png).
- [Attaque humaine annoncée](reserve-hunt-tactics-evidence/telegraph.png) et [bilan individuel](reserve-hunt-tactics-evidence/debrief.png).
- [Terrain sur mobile](reserve-hunt-tactics-evidence/mobile.png) et [carte sur mobile](reserve-hunt-tactics-evidence/mobile-map.png).
- [Manifeste de vérification](reserve-hunt-tactics-evidence/verification.json), [journal des 143 tests](reserve-hunt-tactics-evidence/node-tests.log) et [journal des 58 contrôles navigateur](reserve-hunt-tactics-evidence/browser.log).

Les preuves historiques V2 restent conservées avec leurs propres empreintes de source. Le banc navigateur utilise les vrais composants, le moteur, le writer, le stockage local et le parseur dans une campagne isolée. Il ne remplace pas un parcours complet de GameClient en production, une mesure de performances sur matériel cible ou un essai à la manette physique.

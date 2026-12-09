# Enfance V3 · douze sorties des foyers

Suite de la V2 fusionnée dans `main` (`86fa64f75eca9a109f620591c6a9b9fdddac4679`). Les six foyers et toutes les sorties ci-dessous sont des créations de **La Longue Chasse**. Les profils morphologiques orientent leur foyer de campagne ; ils ne constituent pas une liste de patries canoniques imposées à une espèce.

## Parcours livré

Une nouvelle partie conserve la naissance narrative et le premier passage V2. Deux sorties supplémentaires du foyer se jouent ensuite, avant la cohorte interclans et la nurserie historique. Chacune comporte un départ explicite, trois objectifs spatiaux, un retour parcouru, un compte rendu distinct et une continuation choisie. Les douze définitions servent les six origines familiales ; cela produit **72 sorties vérifiées par la recette comportementale**, pas 72 cartes différentes.

| Foyer | Première sortie | Deuxième sortie |
| --- | --- | --- |
| Veilleurs de la Canopée | **Sous les traces de la ramure** : suivre trois indices dans les racines creuses, sans inventer la position actuelle de la bête | **Le dernier sur la branche** : guider Neri vers un refuge puis revenir avec lui |
| Gardiens des Falaises | **La piste après le souffle** : attendre la retombée de poussière et comparer les bords de trois marques | **La jarre du retour** : prendre une jarre, resserrer sa sangle et la ramener en gérant souffle et vent |
| Garde de Basalte | **Le cadre qui doit tenir** : porter le cadre, équilibrer ses attaches et le rendre sur ses appuis | **L’atelier attend le signal** : lire la marque, recevoir la réponse du relais et rapporter la plaquette |
| Veilleurs des Crêtes | **La voix du versant** : identifier le relais, transmettre à vue et rapporter sa plaquette | **Attendre sous la pierre** : accompagner Khel à la corniche, traverser au bon moment et revenir à deux |
| Dépositaires du Seuil | **L’écho ne donne pas le passage** : examiner trois traces accessibles dans la galerie | **La plaque et la pierre** : prendre une plaque d’exercice, protéger son relief et la rendre |
| Sentinelles des Marées | **Le flotteur hors du courant** : récupérer le flotteur, fixer son cordon et le rapporter | **Les deux retours du rivage** : conduire Seli vers l’abri des racines puis revenir avec lui |

La charge, la plaquette et le relief sont du matériel d’exercice. Aucun rang, trophée, massacre, ascendance criminelle ou rite Blooded n’est attribué par ces tâches.

## Actions et géométrie

Le moteur reste celui du prologue : Canvas 2D de 960 × 540, appuis discrets commandés au clavier, à la manette ou au tactile, rendu animé interpolé entre les appuis. Les douze parcours ont leurs propres hauteurs, lieux, objets et objectifs. Ils utilisent quatre mécanismes combinés :

- **Trace** : observer depuis un appui adjacent, avec visibilité suffisante, puis rejoindre la trace pour relever ce qui a été vu. La lecture à distance ou pendant l’obscurcissement est refusée.
- **Charge** : l’objet est pris au point réel et affiché sur l’ancre de main du Youngling. Le déplacement consomme le souffle ; les haltes le restaurent, plus vite sous l’abri. L’attache doit être ajustée avant le passage concerné et la restitution.
- **Partenaire** : un autre Youngling reste sur son propre appui. Après l’accord initial, chaque signal reçu à deux appuis au plus le fait avancer d’un seul appui. Le vent ou l’eau peuvent couper le passage et le signal. Il ne se téléporte pas vers le joueur ; les deux corps doivent atteindre les lieux demandés puis revenir.
- **Relais** : une observation identifie le destinataire. Le signal est envoyé depuis le relais, pendant la visibilité. Sa réponse doit être reçue avant d’être consignée. La plaquette n’est récupérable qu’ensuite et doit être ramenée.

La météo progresse sur la commande d’attente, sans minuteur punitif ni blessure infligée à l’enfant. Un appui dangereux est refusé sur place. Un joueur à bout de souffle peut toujours faire halte : aucun épuisement ne condamne la sauvegarde à une impasse.

Le compte rendu reste verrouillé tant que le joueur n’est pas revenu auprès du guide. Pour l’escorte, la présence du partenaire est vérifiée aussi. La fin de la dernière tâche, le retour et le compte rendu sont trois moments distincts.

## Origine et mémoire

Les réponses finales suivent l’origine déjà choisie : Dhera situe le geste propre de l’enfant face aux attentes de Varek ; Sael conserve son relevé distinct du récit ancestral ; Tava reçoit le retour dans le foyer encore habité ; Evar n’attribue pas la faute de l’ancêtre au jeune ; Saar reprend les gestes avec l’enfant pour O5 et reçoit son récit au milieu des autres jeunes pour O6. La catastrophe ultérieure d’O3 et la future rencontre adulte avec Mara d’O5 ne sont ni déplacées ni annoncées par ces dialogues.

La morphologie et le clan restent ceux du `BirthClanIdentityV2` scellé dans la première séquence. Changer son apparence adulte ne réécrit pas le foyer.

## Sauvegarde et compatibilité

L’extension optionnelle `chaptersV3: { version: 1, journal }` est placée dans le `BirthPreludeV1` version 2 existant. Aucun nouveau champ global `SaveGame` n’est requis.

`enableBirthPreludeV1(..., true)` n’ajoute cette extension qu’au moment où le prologue neuf crée son premier registre. Un registre V1 ou V2 déjà présent conserve son parcours, même s’il est rechargé par le nouvel écran. Les appels historiques sans le quatrième argument gardent leur comportement.

Les positions, charges, réponses reçues, partenaire et résultats sont reconstruits depuis les commandes. Une version future, un tableau creux, une action impossible ou des chapitres commencés avant la fin du premier passage sont refusés. L’extension d’un récit commencé ne peut être retirée, ajoutée rétroactivement ni réduite en effaçant un compte rendu. Seules les boucles de marche et de météo revenant à un état équivalent peuvent être compactées.

`nurseryCampaign.ts` impose les deux comptes rendus avant une transition hors de la phase `prompt`. L’écran écrit chaque commande via le callback de campagne existant ; une écriture refusée garde la dernière position, le partenaire et l’objet confirmé. Un rechargement reprend ce même état.

## Rendu et ressources

Six nouvelles planches de fond V3 sont intégrées à `/game/childhood/v3/clan-{canopy,arid,basalt,crags,cavern,marsh}-grounds.webp` : chacune représente le secteur du foyer qui contient ses deux sorties. Le décor ne remplace jamais les supports ni les objets interactifs : hauteurs, météo, objectifs, ancrages et signaux sont dessinés depuis les mêmes données que les règles.

Le personnage utilise l’atlas Youngling V214 correspondant à l’identité de naissance, avec ses orientations et cycles natifs. Les partenaires utilisent le Youngling rival existant ; le guide utilise l’instructeur civil existant. Ces réemplois ne sont pas déclarés comme de nouveaux ensembles d’animations ou des silhouettes individuelles inédites. Les jarres, cadres, plaques, flotteurs et relais sont des dessins procéduraux originaux du parcours. Ils ne prétendent pas reproduire une arme ou un accessoire de film 1:1. La pause arrête le mouvement interpolé et l’horloge des poses ; son panneau présente les commandes de la sortie en cours.

## Vérification

Commande exécutée :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/childhood-chapters-v3.test.mjs tests/birth-clans-v2.test.mjs tests/birth-origins-v1.test.mjs
```

Résultat : **20/20 tests réussis**, aucun échec. Les huit tests V3 couvrent les 72 sorties, les observations spatiales et cachées, le souffle réel et la restitution, la réception du signal et le retour du partenaire, la réponse d’un relais, les anciennes versions et versions futures, le vrai écrivain de campagne et l’import de sauvegarde, puis la transition réelle de la nurserie et le bornage du journal. Les douze tests V1/V2 vérifient les trajets historiques et leurs reprises.

Le lint ciblé et la recette navigateur font l’objet de leur propre compte rendu dans `docs/qa/life-paths-v3-20261209/childhood/README.md`. Une traversée de ces panneaux et une sauvegarde de recette ne prouvent pas une traversée intégrale de `GameClient`, ni la fin de vie biologique du personnage.

## Limites de production

Ce lot ajoute deux sorties courtes par foyer. Il n’ajoute pas six mondes d’enfance ouverts ou une génération complète de familles. Les scènes réemploient les cycles de marche et de repos existants ; les animations détaillées de portage, d’observation et de signal restent à produire. Le moteur d’exercice conserve les appuis discrets du premier passage. La présentation des fonds et leur provenance sont documentées dans le manifeste livré et la planche contact `docs/qa/life-paths-v3-20261209/childhood-grounds-contact.webp`, séparément des résultats comportementaux.

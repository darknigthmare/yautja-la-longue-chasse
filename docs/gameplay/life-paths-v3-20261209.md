# Vie du Yautja — terrains et continuité V3

## Objet du lot

La V2 est fusionnée dans le jeu. Ce lot poursuit ses trois manques concrets : deux sorties d’enfance après le premier passage propre à chaque clan ; les dix-huit apprentis supplémentaires réellement déployables avec les systèmes de compagnons existants ; quatre rencontres Bad Blood dans HuntCanvas. Les six carrières déjà présentes — Bad Blood, exil, Enforcer, mentor, adjutant et fédération — conservent leurs propriétaires de progression.

La référence de départ est `main` au commit `86fa64f75eca9a109f620591c6a9b9fdddac4679`. Les travaux de Réserve arrivés ensuite dans `main` doivent être conservés lors de l’intégration.

## Enfance : douze séquences, six lieux nouveaux

| Foyer | Première sortie ajoutée | Deuxième sortie ajoutée |
| --- | --- | --- |
| Canopée | Sous les traces de la ramure | Le dernier sur la branche |
| Désert | La piste après le souffle | La jarre du retour |
| Basalte | Le cadre qui doit tenir | L’atelier attend le signal |
| Crêtes | La voix du versant | Attendre sous la pierre |
| Cavernes | L’écho ne donne pas le passage | La plaque et la pierre |
| Marais | Le flotteur hors du courant | Les deux retours du rivage |

Ces sorties se placent après le premier passage V2 et avant la cohorte commune. Déplacements, observation, charges, souffle, signaux reçus, retour du partenaire et compte rendu sont enregistrés par les règles du parcours. Les six origines familiales ont leurs réponses propres. Le clan scellé dans l’identité de naissance demeure le même après une personnalisation adulte.

Six nouveaux fonds WebP sont générés et intégrés. Le manifeste `public/game/childhood/v3/manifest.json` conserve les prompts, références, dimensions et empreintes. Il s’agit de lieux originaux du jeu, pas de reconstitutions de décors officiels. Les deux sorties d’un clan utilisent le même fond avec leurs propres objectifs et interactions. Les partenaires et gestes réemploient les atlas natifs existants ; ce lot ne fournit pas douze ensembles d’animations entièrement nouveaux.

L’extension `chaptersV3` est activée seulement pour un nouveau départ. Une sauvegarde ancienne reste sur son parcours acquis, sans ajout rétroactif d’obligations. Une version future ou un journal incohérent ne sont pas rabattus silencieusement vers un récit neuf.

## Mentor : les vingt individus conservent leur identité

Le catalogue reste composé de vingt apprentis : les deux cadets historiques et les dix-huit personnes originales V2. Les dix-huit ont maintenant une entrée de compagnon natif, un corps, un équipement, une cadence et des caractéristiques de combat, une alcôve, un contrat et les mêmes règles médicales que les autres compagnons. Les trente-cinq identités de compagnons précédentes restent préservées.

Le départ demande trois exercices réellement joués, un accord personnel actif, les droits sociaux de formation, une vie ouverte et un état permettant l’expédition. Le panneau renvoie vers l’accord de terrain et l’alcôve, puis vers le briefing. Il montre les reçus de terrain, la maîtrise et l’état médical réels. Aucun simple exercice ne transforme un Unblooded en Blooded.

Le retour est le résultat de la simulation : marcher vers la balise, embarquer, rester blessé ou être laissé sur place sont des états distincts. Un absent ne reçoit pas de maîtrise pour une extraction qu’il n’a pas accomplie. Rapatriement et soins sont séparés. Le moteur des compagnons Yautja ne possède pas encore d’événement de mort confirmée : ce lot ne transforme pas arbitrairement « à terre » en décès et ne prétend pas ajouter une résurrection.

## Bad Blood : quatre adultes dans le moteur natif

| Personne originale | Lieu | Position au départ |
| --- | --- | --- |
| Tharak-Vel | Relais des Trois Dalles | Veilleur adulte des relais |
| Sha-Rek | Corniche du Goulet salé | Porteuse adulte des haltes côtières |
| Orvash-Kel | Galerie des Supports fendus | Forgeron adulte de retour au clan |
| Keshra-Tal | Col des Bannières usées | Guide adulte du passage haut |

Les quatre niveaux ont leurs couverts, corniches, escalades et sortie physique. Les victimes possèdent une recette modulaire propre ; le renderer n’utilise pas un personnage officiel simplement renommé. Au départ elles patrouillent sans attaquer. Le joueur peut rejoindre le seuil droit et repartir sans agression. Une autorisation explicite permet une attaque volontaire ; seul le coup réellement infligé crée l’acte.

Le premier coup et le coup fatal produisent une transaction unique avec le checkpoint du corps après l’impact. Le masque transmet les faits au poste nommé dans le briefing. La justice, les mandats et l’honneur sont les systèmes existants. La cible blessée qui revient au dossier est retirée sous protection ; la cible tuée ne réapparaît pas. Les duels, mandats légitimes et guerres existants n’empruntent pas ce parcours d’embuscade.

HuntCanvas conserve la perception, les déplacements, les armes et la riposte de son IA Yautja. La mécanique du boss volcano ne s’exécute pas : aucune purge, aucun trophée de rite, aucun mérite de chasse ou preuve d’apprenti n’est attribué. L’identifiant de mission hérité sert uniquement d’enveloppe technique, sans résultat de campagne ordinaire.

## Sauvegarde, pause et fin de vie

`badBloodNativeV3` est optionnel et absent des anciennes parties. Chaque sortie possède son propriétaire, sa cible, son identité de terrain et sa difficulté. Le vrai décodeur de HuntCanvas vérifie le checkpoint complet ; le journal de campagne vérifie sa relation avec les actes et la justice.

Une écriture refusée fige le candidat du premier coup, du coup fatal ou du retour. Le bouton de reprise réessaie ce même candidat. Aucun checkpoint antérieur ne peut ranimer la victime ou supprimer le crime. Le menu permet également de relire la sauvegarde confirmée. Les activités de vie, les voyages, les chasses normales et les sorties de Réserve ne s’exécutent pas en parallèle de cette opération.

En mode Hardcore, une défaite réelle à zéro santé inscrit la mort du joueur et archive la sortie dans la même transaction. Chacun des quatre passages a son propre lieu de décès, sans créditer faussement la mission du Paria. Le journal garde la date réelle transmise une fois par l’hôte ; un réessai conserve cette date. La clôture et le legs passent ensuite par le système Hardcore existant.

## Sources et relecture

Les règles de développement appliquées sont `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, les références épinglées `custom-engines` et `save-systems`, ainsi que les textes de `culture-yautja`. Les personnes, annexes et organisations nouvelles sont des inventions de campagne. Aucune correspondance « morphologie = clan officiel unique = mentalité obligatoire » n’est ajoutée. Les actes sont attribués à leur auteur et les signaux ne deviennent une connaissance que lorsqu’ils sont reçus.

Les modules spécialisés décrivent les contrats en détail :

- [Enfance](childhood-chapters-v3-20261209.md).
- [Apprentis natifs](apprentice-native-v3-20261209.md).
- [Prédation native et Hardcore](bad-blood-native-v3-20261209.md).

## Qualification

Les tests automatisés distinguent règles, simulation native, transactions de sauvegarde et rendu. Les admissions de scénario sont explicites dans les fixtures : un combat ciblé d’apprenti n’est pas une traversée intégrale des huit cartes de campagne. Les quatre sorties pacifiques Bad Blood sont, elles, traversées depuis leur point d’entrée avec les commandes réelles, sans déplacer directement le joueur.

Les résultats finaux et les limites sont consignés dans `docs/qa/life-paths-v3-20261209/qualification.md` et dans les artefacts du workflow `life-paths-v3.yml`. Aucun statut « validé 1:1 par un humain » n’est posé sur les images générées. La recette navigateur reste distincte d’un lancement complet de GameClient en production.

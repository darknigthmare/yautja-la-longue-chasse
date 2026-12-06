# V243 — Pistes régionales et tactiques de la grande chasse

## Résultat

La V243 prolonge les souterrains et les dix territoires élites livrés en V242.
Elle ajoute **30 sites examinables, 30 fragments de carnet et 10 contrats
régionaux**. Le joueur dispose ainsi de 40 contrats de chasse avec les 30
contrats précédents. Les grandes proies reçoivent dix profils régionaux,
construits à partir de trois familles de tactiques réellement simulées.

Les dimensions et l'accès tardif des territoires V242 restent leur fondation :
rang Élite ou Elder, rapport régional et contrat de chambre profonde remis au
clan. Les nouveaux indices donnent une raison supplémentaire de revenir dans
chaque région. Les combats régionaux concernent également ses souterrains.

Cette livraison ne crée pas une nouvelle carte générale ni de nouvelles
créatures. Elle réutilise la faune, les lieux, les voies, les collisions et les
ressources graphiques déjà présents dans le projet.

## Une activité propre à chaque région

| Région | Nouveau contrat | Particularité du combat |
| --- | --- | --- |
| Marches de Cendre | Lire la chasse dans les cendres : deux relevés, Brise-Basalte, puis sa mémoire | Braise annoncée après une frappe au sol |
| Désert de Verre | Les trois traces du verre : trois indices ordonnés, puis deux fouisseurs de la patrouille désignée | Charges prolongées, récupération exposée et éclats persistants |
| Jungle des Piliers | Sous les piliers silencieux : deux relevés, Griffe des Piliers, puis la stèle | Charges et racines annoncées |
| Marais Luminescents | Marcher entre les eaux calmes : approche sûre à pied, patrouille et borne finale | Nappe persistante après la frappe |
| Chaîne des Orages | Les échos des trois vents : trois traces avant la patrouille | Second impact annoncé sur une position figée |
| Côte des Léviathans | Le retour de la marée : approche sûre, chasse et retour au rivage | Seconde onde extérieure après le premier anneau |
| Grottes Thermiques, extérieur élite | La mesure de la roche chaude : ordre des artisans, dominant, régulateur, table | Évent de vapeur annoncé |
| Couronne Froide | La piste sous le dernier givre : trois indices avant la chasse | Charge prolongée et fenêtre de récupération |
| Ruines de la Première Cité | Le registre du colosse : sceau, Colosse des Colonnes, dispositif, registre | Garde frontale contournable |
| Réserve Interdite | Les bornes du confinement : approche sûre et contrôle extérieur | Garde frontale et charges |

Le catalogue détaillé des étapes, textes, matériaux et valeurs figure dans
[Pistes, relevés et engagements](homeworld-hunt-discovery-v243.md). Les cycles,
durées et contre-jeux figurent dans
[Tactiques régionales](homeworld-regional-combat-v243.md).

Les quatre parcours ont des conditions différentes. Une chasse anticipée ne
compte pas rétroactivement ; le carnet désigne la patrouille exacte. Les étapes
d'approche demandent 240 unités de marche continue sans menace ni blessure.
Dans les Ruines, la cible du mécanisme est bien le géant automate Colosse des
Colonnes, et non le Serpent organique du territoire.

## Examiner, combattre et rapporter

1. Rejoindre un indice à pied et s'immobiliser à portée.
2. Maintenir **E pendant 90 pas de simulation**, soit 1,5 seconde à 60 Hz. Le
   bouton maintenu du HUD envoie la même commande que le clavier.
3. Lire le fragment débloqué, puis suivre le carnet **J** et ses guides.
4. Accomplir la chasse demandée après ses préalables.
5. Revenir physiquement vivant à un accueil de clan ou à la capitale.

Relâcher E, bouger, attaquer, esquiver, changer de mobilité avec F ou subir un
danger interrompt l'examen. Les annonces de danger et les effets encore actifs
après la mort de leur source empêchent aussi de se reposer ou d'examiner au
mauvais endroit. Les interactions de passage V241 gardent leur priorité quand
elles possèdent réellement la commande E.

Les commandes de combat restent **X : lames, C : plasma, V : esquive**. La V243
ajoute un engagement offensif commun de 18 pas : deux attaques X/C ne produisent
plus leurs dégâts dans le même pas. Les gardes dorées protègent l'avant ; les
flancs et les récupérations offrent des ouvertures. Les zones de danger affichées
utilisent les mêmes formes que les contrôles de dégâts.

Un retour sûr conserve les étapes partielles sans payer un contrat incomplet.
Le contrat achevé donne sa récompense une seule fois : 22 honneur / 14 marques
pour une chasse de patrouille, 30 / 20 pour un dominant, 42 / 28 pour le Colosse,
avec les matériaux régionaux associés. Mort et secours abandonnent les nouvelles
preuves de la sortie ; les preuves précédemment rapportées restent acquises.

## Carte, assemblages et guidage

Chaque indice est composé de trois ou quatre pièces tirées de vingt ressources
graphiques existantes. Les pièces sont placées et ordonnées en profondeur dans
la scène ; le marqueur d'atlas et le point de guidage utilisent la position du
site. Le carnet affiche les fragments uniquement après leur acquisition.

Les deux sections de contrats occupent maintenant toute la largeur de l'atlas.
Le guide d'une chasse pointe vers son territoire réel, et signale les préalables
ou l'absence de cibles restantes. Les voies larges, corniches piétonnes, passages
de monture et corridors naturels restent gouvernés par la navigation existante.

Un défaut précis du raccord Forges–Désert est corrigé : un passage sans trace
de 6 517 unités dépassait le budget d'un seul balayage physique. La vérification
le découpe désormais en portions natives bornées, dans les deux sens, sans
modifier sa géométrie. Un segment traversant un véritable piédroit reste refusé.

## Sauvegarde et compatibilité

Le Garage active explicitement `huntContentVersion: 243` sur les nouveaux
départs. Le moteur de chasse conserve `huntsVersion: 242` et reçoit une option
régionale distincte. Une reprise conserve les révisions de son instantané de
départ : une ancienne sortie V242 n'est pas convertie en cours de route.

Le registre `homeworldHuntContentV243` est normalisé avec la campagne. Les
récompenses sont calculées depuis le rejeu des commandes et intégrées dans la
transaction de retour existante, avec les garde-fous de propriétaire, d'ordre
des preuves et d'unicité. Le HUD ne décide jamais de leur attribution.

## Vérification et portée

Le [rapport QA](qa/homeworld-hunts-v243.md) regroupe **368 tests réussis**, les
contrôles ciblés de types et de lint, un parcours physique complet automatisé
dans le Désert et les vérifications natives du navigateur. Les captures et les
empreintes sont conservées dans `docs/qa/homeworld-v243/`.

La branche de livraison est `feat/homeworld-traversee-v236`, suivie dans la
[PR 255](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/255).
Le rapport décrit les preuves locales ; les résultats distants doivent être
lus sur le commit exact de cette PR.

Les recettes de faisabilité ne certifient pas un équilibrage humain complet.
Cette évolution ne fournit pas de synchronisation de world boss entre joueurs,
ni de certification artistique au canon. Le bilan ne revendique pas un build
global Next/vinext ou un contrôle statique global du dépôt.

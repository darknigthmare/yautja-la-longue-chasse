# Clan Leader — poignet droit, lot V266

Préparation isolée depuis `5a4032f98a243af54e027cfc46b95e7204f9c915`.
Le gel des huit lots et ses preuves restent autonomes. Aucun raccord de ce lot
n'est admis dans leurs reçus.

Le poignet droit reprend uniquement le contrat V264 de la PR318 au commit
`63dd376a02a784eefd58dfce7c7b18b4c092b4e9`. Le champ persistant reste
`clanLeaderTentacleMountV264`. Son absence conserve le montage gauche historique.
Le choix droit retire seulement la référence gauche de ce même objet et inversement.
Une préférence de catalogue ancienne ne déplace pas rétroactivement le tentacule.

Les maîtres et kits d'arsenal restent inchangés : SHA256
`f0439f8f5891f038dddb8f77846816858c795936dd75df7174415fe6526fb2ae`,
sept pièces natives et leur échelle. Les pins V265 valident le master brut et sa
registration gauche avant une copie avec rotation et pivot droits calculés à partir
de `HUNTER_RIG_BIND_POINTS`, sans arrondi. Le propriétaire droit est
`armBackLower` dans le DOM, la chasse et la traversée. Il utilise leur passe lointaine,
avant le torse réel ; le côté gauche garde son ordre frontal historique. La profondeur
24 reste inférieure au torse personnalisé à 25 et au torse natif à 34. La traversée ne crée pas
de seconde copie dorsale du montage droit.

Le nouveau module `hunterOfficialArsenalReferencesV266.ts` complète V265.
Le module V264 qui possède les références Anubis/Ahab et le refus de la paire
Exalted incomplète reste distinct. Les deux fixations d'épaule Clan Leader restent
sans adaptateur d'arsenal. Aucun PNG, modèle physique, statistique, acquisition
ou validation artistique humaine n'est ajouté.

Le DOM conserve le master entier jusqu'au décodage des sept pièces aux dimensions
natives. Un échec ou une pièce en attente ne produit pas de chaîne partielle.
La chasse conserve son repli complet existant ; la traversée applique aussi ce
contrôle complet. Les gestes, les masques, les prothèses, la radio, le HUD de Forge
et l'adaptateur Exalted V280 restent sous leurs propriétaires existants.

Les [pins et montages conservés V265](official-arsenal-reference-links-v265.md) restent distincts des [raccords Anubis/Ahab et du refus Exalted V264](official-arsenal-reference-links-v264.md). Ces dossiers gardent leurs sources et leurs comptes historiques ; la suite droite n’en remplace aucun.

## Contrats raccordés

| Propriétaire | Raccord |
| --- | --- |
| Choix de catalogue V251 | Action réelle, bouton actif d'après le côté explicite, exclusivité du même objet |
| `save.ts` | Normalisation du champ après modèle et références ; sauvegardes anciennes et entrées invalides |
| `producedArsenal.ts` | Copie de registration droite après sélection, master brut intact |
| `HunterRigPreview.tsx` | Os et profondeur droits, attente des sept décodages avant la chaîne |
| `HuntCanvas.tsx` | Os réel du même équipement ; second rendu Exalted conservé |
| `homeworldTraversalAvatarV246.ts` | Même os et matrices, repli entier et absence de doublon dorsal |

## Qualification du lot isolé et portée

La source isolée `67a26f2a5497ce3f5a810d02876358d5f003a810` a passé la [CI V266](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48709362258) : 138 tests natifs, TypeScript global, lint ciblé et 57 contrôles Chromium avec 12 captures et 240 ressources. Ces résultats ne qualifient pas automatiquement une composition ultérieure.

La recette navigateur utilise la Forge et les renderers de production, avec persistance `normalizeSave` et localStorage. Elle ne qualifie ni le writer complet de GameClient ni une campagne entière. Les 96 matrices et 48 contrôles d’ordre ci-dessous imposent les frames du rig.

Le workflow `official-arsenal-v266-20261211.yml` vérifie TypeScript global,
les régressions ciblées et un lint borné. Le test V266 appelle le renderer de
campagne réel sur 96 compositions imposées : huit anatomies, six poses et deux
directions. Il compare les matrices des sept pièces, le choix gauche/droit,
la persistance, l'exclusivité, les épaules refusées, les données invalides
et le repli master. Un contrôle d'occlusion complémentaire exerce 48 compositions
sur Classique et Couronne osseuse : gauche/droit, maître/sept pièces, trois poses,
deux directions ; il compare l'ordre réel des appels Canvas et les profondeurs
DOM/traversée au torse issu du catalogue. Ces compositions imposent les frames du rig ; elles ne
constituent pas 96 scènes jouées ni une nouvelle validation de campagne.

La recette navigateur monte la Forge de production : huit sélections, confirmations
et rechargements gauche/droit sur Classique et Couronne osseuse ; 48 compositions
sur les huit anatomies ; une vraie requête retardée de la septième image, avec
capture du master entier puis de la chaîne complète. Les rapports conservent les
empreintes des sources et ressources réellement servies.

À cette source isolée, le manifeste sourceInputs conserve les 3 758 chemins historiques et explicite
les 20 chemins consommés de ce lot : douze chemins supplémentaires, dont sept
nouveaux fichiers et cinq propriétaires app existants auparavant collectés
automatiquement. L'ensemble compte 3 770 chemins uniques triés. Les alias
d'admission des huit lots restent figés.

Partition attendue après raccord : 407 références, 69 reliées à l'arsenal,
227 seulement référencées dont quatre études et 223 manquantes. Les six études
historiques gardent leur statut. Ces compteurs ne sont pas des nouveaux modèles.

## Relecture culturelle et portée

Variante retenue : tentacule de la figurine NECA Deluxe Clan Leader déjà produite,
monté au poignet de l'individu présenté. Les sockets documentés motivent le choix
d'équipement ; le pivot 2D et les mouvements de groupes de maillons restent des
adaptations du jeu. Aucun nouveau geste, rite de clan, pouvoir perceptif ou
témoignage n'est inventé. Les consignes AGENTS, GAMEDEV_AGENT_GUIDE et la fiche de
relecture culturelle ont été consultées. Les images restent
`generated-unvalidated`, sans certification humaine 1:1.

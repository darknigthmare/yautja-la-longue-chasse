# Enfance V5 · choisir et préparer son passage

## Objectif et raccord

La [V4](childhood-presentation-v4-20261210.md) rend visibles les gestes des douze sorties et diffère les images des étapes suivantes. La V5 ajoute une décision de terrain : deux voies physiques relient les bifurcations de chaque foyer. Elles ont leurs propres appuis, leur préparation et leurs contraintes de visibilité, de météo ou de charge. Certaines traces et les relais occupent la voie haute et doivent être atteints sur cette voie.

Les douze sorties, les six origines familiales, le départ, les trois objectifs, le retour au guide et le compte rendu restent les propriétaires du parcours. Les nouvelles parties sélectionnent explicitement le registre enfance **version 2**. Une partie commencée avec le registre version 1 conserve les règles V3 et la présentation V4 ; elle ne reçoit pas de bifurcations ajoutées après coup.

La base de ce volet est la V4 `ca78a87f`, dont l’arbre correspond à la livraison distante `5e03fb2`. Les corrections de CI et les autres volets de vie sont intégrés séparément par le parent du chantier.

## Six terrains qui ne demandent pas le même choix

| Foyer | Voie basse et autre passage | Préparation et conséquence réelle |
| --- | --- | --- |
| Canopée | Tronc couché / ramure haute | Éprouver les prises ouvre la ramure depuis la bifurcation inspectée. Le tronc est interrompu lorsque le feuillage remue. La feuille retournée se relève sur la voie haute. |
| Désert | Couloir exposé / halte ombragée | Tendre l’ombrière ouvre le détour. Porter dans le couloir coûte deux points de souffle par appui intérieur ; le détour en coûte un. Une halte à l’ombre rend trois points. |
| Basalte | Marches de l’atelier / rampe de service | Vérifier et caler la petite rampe permet de l’emprunter. Une marche avec dénivelé coûte deux points avec une charge ; la rampe en coûte un. Le relais est sur sa terrasse haute. |
| Crêtes | Corniche exposée / repli sous la pierre | Vérifier l’amarrage ouvre le repli depuis le repère. La corniche attend la fin d’une rafale ; le passage abrité reste praticable. Le signal de relais s’émet du balcon haut. |
| Cavernes | Galerie basse / rebord du coude | Orienter une lampe rend lisibles les indices à un appui de son repère, même pendant la faible lueur. Le rebord porte la seconde trace. Une lampe éloignée n’établit aucune observation derrière la paroi. |
| Marais | Rive basse / racines hautes | Une sonde récente et des eaux basses sont nécessaires au franchissement de la rive. Toute attente fait évoluer les eaux et périme cette sonde, y compris si le cycle revient plus tard à la même phase. Les racines restent une solution sans sonde. |

Les bifurcations se trouvent aux appuis 2 et 6 de la géométrie interne. Les changements de voie ne sont autorisés qu’à ces raccords. Le joueur continue ensuite entre les appuis de la voie choisie. Le rendu dessine les raccords et les supports depuis les mêmes coordonnées ; les axes ne sont pas une simple sélection de texte dans un catalogue.

La préparation est locale. Vérifier le départ d’un côté ne valide pas automatiquement l’autre extrémité. Dans la canopée, le désert, le basalte et les crêtes, chaque départ vers la voie haute demande sa propre préparation. Les lampes des cavernes gardent chacune leur zone proche. La sonde des marais renseigne l’état courant des eaux ; le prochain changement doit être observé à nouveau si l’on veut reprendre le passage bas.

Attendre reste toujours possible. Un enfant ne subit ni blessure ni condamnation parce qu’un passage est fermé ou que le souffle manque. La voie haute permet notamment de rendre le flotteur avec une rive noyée jamais sondée. Le compte rendu distingue alors le passage réellement parcouru des repères restés non vérifiés.

## Partenaire et charge

Le partenaire possède sa propre position et sa propre voie. À une bifurcation, les deux jeunes doivent d’abord se rejoindre. Le joueur change de voie ; le partenaire reste sur le support confirmé. Il répond ensuite au signal et parcourt le raccord. Son changement de voie compte comme un déplacement distinct d’un appui horizontal. Aucun ordre ne le téléporte sur la voie du joueur.

Sur une même voie, le signal reçu fait avancer le partenaire d’un seul appui, dans la portée existante. Les conditions de franchissement sont vérifiées pour son propre pas. Un partenaire sur l’autre voie ne répond au changement qu’au raccord partagé. Le compte rendu exige les deux jeunes sur la voie basse, auprès du guide.

Le portage conserve l’objet et l’attache V3. Le coût du déplacement dépend maintenant du support et de la voie. Un changement de voie avec charge coûte aussi un point de souffle. Le cadre de basalte se prend sur l’appui haut de l’atelier puis s’attache au support situé avant les bifurcations. Le joueur peut choisir la rampe ou gérer les haltes sur les marches. La jarre, la plaque et le flotteur restent des objets d’exercice, sans crédit de chasse.

## Commandes et présentation

Les commandes de marche, d’observation, de signal, de halte et de compte rendu sont conservées. Deux commandes complètent les sorties V5 :

- **Préparer le repère** : commande de coup léger remappée, ou **X** sur une manette standard ; bouton portant le nom du geste propre au foyer.
- **Changer de voie** : commande de projection remappée, ou **RB** ; bouton indiquant le passage qui sera rejoint.

Les boutons de bifurcation apparaissent auprès de l’explication du passage lorsque le personnage se trouve sur un raccord. Un message précise la préparation manquante, le partenaire encore absent ou le souffle nécessaire. Les libellés de touches sont obtenus depuis les réglages existants. La pause présente aussi les deux commandes.

L’interpolation suit les deux coordonnées de route. La réponse du partenaire précède son interpolation comme en V4. La pause gèle l’avancement horizontal, le raccord de voie, l’horloge et le geste. Avec mouvements réduits, la position confirmée est présentée directement, avec les poses explicites V4. Les deux jeunes réunis partagent visuellement la largeur de leur support afin de garder leurs corps lisibles.

Les supports, la petite rampe, les amarrages, l’ombrière, les lampes et la sonde sont des formes procédurales originales de l’exercice. Les fonds V3 et les atlas Youngling ne sont pas remplacés. Aucune nouvelle collection de sprites ni animation articulée entièrement redessinée n’est revendiquée.

## Contrat de sauvegarde

| Registre | Création | Relecture |
| --- | --- | --- |
| `chaptersV3.version: 1` | Appel historique `enableBirthPreludeV1(..., true)` | Règles des douze sorties V3, sans voies V5 |
| `chaptersV3.version: 2` | Appel explicite `enableBirthPreludeV1(..., 'routes-v5')` pour un départ neuf | Même journal de commandes, enrichi de `prepare-route` et `change-route`, avec règles V5 |

Le nom du champ de campagne `chaptersV3` demeure inchangé. La voie, la voie du partenaire, les repères vérifiés, la sonde et les passages utilisés sont reconstruits depuis le journal ; ils ne sont pas acceptés comme des drapeaux fournis par la sauvegarde. Aucun champ global de `SaveGame` n’est ajouté dans ce volet.

Le normaliseur accepte les deux versions connues, refuse une version future et refuse les commandes V5 dans un registre version 1. La protection de succession interdit de changer la version d’un registre déjà présent, d’effacer une préparation confirmée, une observation, une réponse de partenaire ou un compte rendu. Les boucles d’exploration équivalentes peuvent être compactées, y compris un aller-retour de bifurcation sans nouvel événement. Cette compaction compare aussi l’état de terrain V5 et conserve les passages effectivement utilisés.

Le composant propose chaque candidat au callback de campagne avant de remplacer son état confirmé. Un refus d’écriture ne change pas la position, la voie, le partenaire ou la préparation. Les gestes restent locaux à la présentation. Une reprise ne réémet pas l’ancien signal et ne rejoue pas un geste déjà confirmé.

## Fiche culturelle de cette création

- **Référence** : bible locale, [enseigner par l’exemple](../campagne/culture-yautja/ENSEIGNER_PAR_L_EXEMPLE.md), [perception](../campagne/culture-yautja/PERCEPTION_ET_FAUSSES_PISTES.md) et [déplacement ensemble](../campagne/culture-yautja/PORTER_ET_SE_DEPLACER_ENSEMBLE.md), appliqués aux foyers originaux V3.
- **Point de vue** : l’enfant lit un indice proche, vérifie un départ accessible, sonde une eau visible et constate une réponse reçue. Le guide écoute le retour ; il ne fournit pas la position d’une bête cachée.
- **Usage du clan ou choix individuel** : les six aménagements appartiennent à ces lieux d’exercice. Aucun gabarit n’impose un tempérament, un métier ou une coutume officielle universelle.
- **Geste lisible** : préparation au repère, déplacement sur les supports, charge dans la main ou posée pendant la halte, réponse du partenaire avant son départ.
- **Conséquence** : passage disponible, coût de portage, visibilité locale et compte rendu des voies parcourues. Aucun rang Blooded, trophée ou faute héritée n’est attribué à ces tâches.

## Organisation et preuve

`childhoodRoutesV5.ts` porte les six définitions et leurs coordonnées ; `childhoodFieldV5.ts` porte leurs règles de terrain. `childhoodChaptersV3.ts` sélectionne explicitement l’édition du replay et reste propriétaire des commandes. `birthOriginsV1.ts` expose seulement l’activation du départ neuf. Le composant et `childhoodRouteRenderingV5.ts` raccordent les interactions et le dessin.

Les scénarios reproductibles se trouvent dans `tests/childhood-routes-v5.test.mjs`, le pilote de commandes partagé et `scripts/qa-childhood-routes-v5.mjs`. La recette V4 part désormais d’un checkpoint historique explicite afin de continuer à vérifier les anciennes règles avec le composant courant. Les résultats, captures et limites de chaque exécution sont consignés dans [le dossier de qualification V5](../qa/life-paths-v5-20261210/childhood/README.md).

Les instructions locales AGENTS, GAMEDEV et Next ont été relues. Les références amont épinglées `custom-engines`, `level-design` et `save-systems` n’étaient pas accessibles par la recherche web pendant cette passe ; l’application suit leurs adaptations locales et les contrats effectivement lus dans le dépôt. Le projet reste dans son architecture React/Canvas et conserve ses dépendances verrouillées.

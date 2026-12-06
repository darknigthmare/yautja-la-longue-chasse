# Monde natal — Guidage par étapes et repères persistants V239

## Problème traité

La V238 permet de laisser son transport, de marcher et de revenir le chercher.
Le guidage V237 ne connaissait toutefois qu'un mode par trajet : viser le milieu
d'un sentier réservé aux piétons depuis un véhicule ou une monture donnait un
refus, même lorsqu'une dépose commune permettait de poursuivre à pied. La cible
de la carte disparaissait également à la fermeture de la page.

Cette passe complète cette continuité. Elle propose un trajet vers une dépose
vérifiée, annonce la suite à pied et conserve l'intention de navigation dans le
relevé de la sortie. Le réseau physique et les commandes de simulation restent
ceux des V237–V238.

Base du chantier : `f40c3fc9595a28e9b5ee9dbeb7b6247a037aa867`.
La [recette V239](qa/homeworld-guidage-v239.md) présente les vérifications, les
captures natives et leurs limites. Les dossiers historiques restent datés de
leurs propres passes.

## Parcours du joueur

1. Partir avec son véhicule ou sa monture dans une sortie à mobilité V238.
2. Ouvrir la carte avec **M**, choisir une région et sélectionner son sentier
   piéton dans les passages de la région.
3. Suivre l'étape active jusqu'à la dépose. Le tracé doré correspond au déplacement
   actuel ; les pointillés bleus montrent la suite à pied. Un hexagone bleu marque
   le lieu proposé pour descendre.
4. S'arrêter et utiliser **F**. L'action réelle vérifie encore le terrain, la
   vitesse, la santé et le chargement. Le guidage continue depuis la position
   réellement atteinte à pied, vers la même destination.
5. Si nécessaire, choisir **Retrouver mon transport**. La destination précédente
   est mise de côté ; après remontée elle redevient active, même si la sortie a
   été sauvegardée et rechargée entre-temps.

Descendre avant le point proposé reste possible sur un sol autorisé. Le trajet
à pied est alors calculé depuis cet autre emplacement. La proposition ne conduit
pas le transport automatiquement et ne déplace jamais le chasseur.

## Ce que couvre la proposition

| Situation | Résultat |
| --- | --- |
| Destination accessible au mode actuel | Guidage V237 habituel, avec le contournement du corps stationné V238 si nécessaire |
| Destination refusée parce qu'elle appartient à un sentier piéton V237, acteur embarqué en V238 | Recherche d'une dépose à l'une des deux extrémités communes du sentier |
| Destination sur un passage réservé aux montures, joueur en véhicule ou à pied | Restriction maintenue ; aucune fausse étape à pied n'est proposée |
| Convoi chargé non livré | Explication de l'obligation de livraison avant de quitter le transport |
| Transport cassé ou chasseur hors d'état de changer de déplacement | Raison donnée par la même autorité que l'action F |
| Réserve épuisée et dépose éloignée | Aucune proposition de trajet motorisé vers cette dépose |
| Réserve épuisée, déjà à une dépose sûre | Descente possible selon les règles V238 |
| Aucun raccord vérifié entre l'origine, la dépose et la destination | Refus explicite, sans ligne fictive traversant un obstacle |
| Ancienne sortie sans activation de la mobilité V238 | Navigation historique conservée |

Les dix sentiers piétons du réseau possèdent les jonctions communes utilisées
ici. Les voies larges, passages de montures et corridors sans trace gardent leur
géométrie, leur visibilité et leurs restrictions. La passe n'ajoute pas de
chaussée dans les déserts et ne transforme pas un corridor naturel en sol aménagé.

## Vérification d'une dépose

Le helper `planTraversalMultimodalV239` enveloppe le planner V237. Il commence
par demander le trajet direct. Un refus lié à un sentier piéton déclenche, sous
les conditions ci-dessus, l'examen de ses deux extrémités existantes.

Pour chaque extrémité, le helper :

- vérifie le trajet du transport avec son mode et son rayon de 20 unités ;
- prépare une copie arrêtée au point candidat, sans exécuter de pas de simulation ;
- demande à `traversalMobilityActionV238` une approche de descente sûre ;
- vérifie la marche depuis cette approche avec le rayon piéton de 10 unités ;
- applique le contournement V238 du futur corps stationné.

Le choix compare la somme des deux distances vérifiées. Il ne prédit pas le temps
de parcours, la consommation future ni le comportement des ennemis. L'orientation
prévue sert seulement à obtenir une approche possible. Après F, l'orientation et
la position réellement choisies par le joueur deviennent la référence du guidage.

La recherche est bornée à **deux candidats**, **quatre plans auxiliaires** et un
plan direct initial. Lors d'un recalcul, une dépose précédente compatible avec
la destination, le modèle et le mode est conservée si ses deux étapes restent
vérifiées. Cela évite de changer d'extrémité au moindre recalcul. Une proposition
périmée est écartée.

## Rendu et messages

L'atlas et la mini-carte représentent séparément l'étape active, la suite à pied,
le point de dépose et la destination finale. Le tracé secondaire est découpé aux
limites de la carte et limité à 1 024 points. Il reste hors du cache géographique
pour pouvoir disparaître après la descente.

Dans la scène, seul le repère local de dépose est ajouté ; il est projeté à la
hauteur du terrain. Les pointillés de marche restent sur les cartes. À l'arrivée
de la première étape, le guidage indique la dépose et la commande F, en reprenant
le motif de refus réel si l'action est indisponible. Le repère courant du monde
reste alors sur la dépose ; la destination finale demeure visible sur la carte.

L'étape à pied annoncée est une prévision, libellée « environ ». La distance
active est recalculée après la vraie transition. Aucune animation d'embarquement
ni nouveau sprite de transport n'est introduit par cette passe.

## Intention sauvegardée

Le format extérieur du checkpoint reste **236**. Un champ optionnel
`navigationV239` contient uniquement :

```ts
{
  version: 239,
  target: { x, y, label, siteId?, transportId? } | null,
  interrupted: { x, y, label, siteId? } | null
}
```

L'intention ne contient ni trajet, ni pose de simulation, ni récompense. La reprise
rejoue les commandes comme auparavant, puis recalcule la navigation. Une cible
de transport est réhydratée avec l'approche du transport réellement reconstruit.
Si la remontée avait déjà eu lieu, la destination interrompue est restaurée.

Les coordonnées doivent être finies et appartenir au monde 96 000 × 72 000. Les
libellés sont bornés, les clés inconnues refusées, les sites vérifiés et les
modèles de transport reconnus. Une cible de transport doit correspondre au
modèle du départ. Une destination interrompue exige une cible de retour vers ce
transport ; elle ne peut pas désigner un autre transport.

Le clone projette les seuls champs persistés. Les propriétés de rendu du repère
vivant, comme `kind` et `key`, ne sont pas enregistrées. Les objets de reprise
ne partagent pas leurs références avec le relevé sauvegardé.

## Écriture pendant la pause et reprise après erreur

Le choix ou l'effacement d'une cible met à jour la référence courante avant la
demande de sauvegarde. Le Garage compare les métadonnées en plus des commandes :
un choix sur la carte peut donc augmenter la séquence du relevé sans ajouter un
seul tick de simulation.

Une absence de champ dans un ancien appelant conserve l'intention enregistrée.
L'objet explicite `target: null, interrupted: null` l'efface. Un appel identique
ne réécrit pas le relevé.

Une écriture refusée conserve la tentative exacte, son horodatage et ses objets
copiés. Une écriture réussie suivie d'une relecture défaillante est réconciliée
avec cette même tentative. Les vérifications de propriétaire, de séquence,
d'extension des commandes et de bail restent en place. Prendre un nouveau bail
ne permet pas de modifier en même temps l'intention du précédent relevé.

Le règlement continue d'utiliser exclusivement le départ et les commandes
rejouées. Modifier un repère n'accorde ni découverte, ni distance, ni matériau,
ni honneur, et n'évite pas l'usure réellement enregistrée.

## Critères de réception

- Les dix sentiers piétons proposent deux étapes vérifiées pour les deux modes
  représentatifs contrôlés : glisseur de clan et Kha'Rha.
- La vraie commande F peut produire une approche différente de la prévision ;
  le guidage reprend depuis cette approche et évite le corps stationné.
- Les restrictions de montures, de chargement, de terrain et de ressources ne
  sont pas contournées par la proposition.
- Choisir, remplacer et effacer une destination pendant la pause survit à la
  reprise sans nouveau tick. Le détour de récupération conserve son objectif.
- Les erreurs de quota, relectures ambiguës et changements de bail n'effacent
  pas silencieusement le dernier relevé confirmé.
- Le rendu sans proposition V239 garde ses empreintes V238. Les anciens rejeux
  et plans de règlement gardent leur résultat.

## Limites et suites identifiées

Cette première orchestration couvre le passage **transport → pied** vers les
sentiers piétons cartographiés. Elle n'est pas un solveur général combinant tous
les modes, une location de monture ou plusieurs changements de transport. Les
lieux hors du réseau doivent toujours disposer d'un raccord réellement vérifié.
Les calculs portent sur le terrain statique et le transport stationné ; la
présence future d'un ennemi ne fait pas partie de cette preuve d'accès.

La conservation de l'intention s'applique à la reprise de la sortie en cours.
Le retour au Garage clôt cette sortie comme auparavant. Les limites de durée,
de taille du relevé et le stockage local du navigateur restent ceux de V236–V238.

L'audit a également repéré des suites d'exploration distinctes : rendre le
résultat des vigies visible sur la carte, harmoniser les verbes d'interaction
avec les découvertes déjà rapportées et différencier le retour visuel des
caches et mémoires. Elles ne sont pas déclarées réalisées par le guidage V239.

## Fichiers et références de travail

| Fonction | Source |
| --- | --- |
| Proposition transport puis marche | `app/game/systems/homeworldTraversalMultimodalV239.ts` |
| Validation et copie de l'intention | `app/game/systems/homeworldTraversalNavigationIntentV239.ts` |
| Reprise et protections d'écriture | `app/game/systems/homeworldTraversalCheckpointV236.ts` |
| Conservation au Garage | `app/game/MobilityGarage.tsx` |
| Choix du repère, étapes, messages | `app/game/HomeworldOpenWorldV225.tsx` |
| Dépose et tracé secondaire | `app/game/homeworldTraversalRendererV231.ts` |

Les instructions du dépôt, le guide local `GAMEDEV_AGENT_GUIDE.md`, les contrats
V237–V238 et la documentation locale de la frontière client Next ont été utilisés.
Les lectures des références externes épinglées « level-design » et « save-systems »
ont échoué pendant cette passe ; elles ne sont pas présentées comme consultées.
La vérification s'appuie sur les sources, les tests et la scène native du projet.

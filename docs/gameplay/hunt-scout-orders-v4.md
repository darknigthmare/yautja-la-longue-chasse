# Éclaireurs : point choisi et réserve de retour V4

## Évolution du système existant

Base de travail : `069056e2215eb1cc529bd4b9c7820bfde98aa6d5`, suite de la PR 287.

Le moteur V1 possédait déjà les trois identités, les déplacements avec collisions,
les ordres vers un point, le rappel, les relevés datés à ligne de vue, les réserves
persistantes et la récupération physique. La V4 conserve ces contrats.

Deux manques vérifiés dans cette base motivent la modification :

- `HuntScoutOrdersV1` ne proposait que des destinations calculées devant le porteur.
  Le composant accepte maintenant un point fourni par la chasse et une demande de
  sélection. Il ne consulte pas les positions des ennemis pour choisir ce point.
- Le retour automatique dépendait seulement d'un seuil de batterie/endurance.
  La longueur réelle d'un détour pouvait demander davantage de réserve. Un second
  ordre du même type gardait aussi brièvement le trajet du premier ordre en cache.

## Contrat de l'aperçu

`app/game/systems/huntScoutV1.ts` exporte la fonction pure suivante :

```ts
previewHuntScoutOrderV4(state, { type: "scout" | "patrol", point }, world)
```

Elle retourne :

| Champ | Sens |
| --- | --- |
| `accepted`, `reason` | Décision identique à celle du moteur au moment du calcul. |
| `point` | Centre borné par les limites du monde et le rayon du corps, ou `null` si l'ordre n'est pas disponible. |
| `route` | Trajet physique jusqu'au centre choisi. |
| `patrolPoints` | Pour une patrouille, les deux extrémités bornées à 70 unités de part et d'autre du centre. |
| `returnRoute` | Le plus long trajet de retour évalué depuis les arrêts prévus ; vide pour le drone jetable. |
| `outboundSeconds` | Estimation du trajet aller ; une patrouille inclut un balayage des deux extrémités. |
| `returnSeconds` | Estimation du plus long retour évalué ; zéro pour le drone jetable. |
| `requiredResource` | Fraction minimale de réserve pour accepter l'ordre ; peut dépasser `1`, auquel cas l'ordre est refusé. |

Les estimations sont `null` lorsqu'un refus empêche de calculer le trajet complet.
Tous les tableaux et points retournés sont indépendants de l'état de simulation.
Un aperçu et un refus ne consomment ni temps, ni batterie, ni santé, ni unité, ni
numéro de déploiement.

Les boutons envoient les commandes V1 existantes. L'acceptation définitive appartient
toujours à la simulation : le terrain, la liaison, le porteur ou les réserves peuvent
changer entre l'affichage de l'aperçu et le traitement de l'entrée.

## Coût du trajet et retour

Le budget utilise le graphe de visibilité V1 avec les obstacles élargis par le rayon
du corps. Chaque segment prévoit l'accélération et le freinage, avec une marge de
réorientation. Les sommets des trajets aller doivent rester dans la portée des
ordres avec la marge existante de 40 unités. Cette vérification couvre aussi les
segments, puisque le disque de portée est convexe.

Pour un modèle réutilisable, la réserve minimale couvre le trajet demandé, une
impulsion d'observation et le plus grand des deux budgets suivants : le seuil de
retour historique, ou la durée du retour physique augmentée de 1,2 seconde de marge.
La marge et le coût de réorientation permettent d'anticiper le prochain recalcul.
La patrouille est vérifiée à son centre et à ses deux extrémités avant acceptation.
Le départ et l'ordre de suivi utilisent également ce contrôle de réserve.

En vol, le moteur recalcule le retour au même rythme que le cheminement, au maximum
toutes les 0,6 seconde de simulation. Une réserve devenue insuffisante, une liaison
perdue ou l'absence de passage vers le porteur déclenche le retour autonome.
Un changement d'ordre remplace immédiatement le trajet précédent ; le mouvement
reste limité par la vitesse, l'accélération et les collisions.

Ce budget reste une estimation prudente dans le monde courant. Il ne garantit pas
un retour si le porteur continue de s'éloigner, si le terrain se ferme ou si
l'éclaireur est blessé. Le rappel vise la position courante du porteur. Un retour
bloqué aboutit à l'atterrissage récupérable V1, sans traverser un obstacle. La capture
au portage garde la proximité de 14 unités du moteur V1.

### Différences des trois profils

- **Falconer** : le retour ne recharge pas sa batterie. Les réparations et recharges
  de la campagne V2 restent nécessaires selon son état.
- **Drone de la Sorcière** : seul le trajet demandé et un relevé doivent être financés.
  Aucun retour ni remboursement d'unité n'est annoncé. La désactivation et
  l'épuisement consomment toujours l'unité déployée.
- **Éclaireur ailé original** : le budget porte sur l'endurance. Son repos au portage
  et son indépendance vis-à-vis du brouillage radio restent ceux de V1. La V4 n'ajoute
  aucune attribution canonique à cet animal original.

Les observations restent les dernières positions effectivement vues, avec leurs
dates d'observation et d'expiration. La sélection d'un point n'accorde aucun relevé
et ne transforme pas une cible cachée en cible suivie en permanence.

## Raccordement du composant

`HuntScoutOrdersV1` accepte ces propriétés facultatives :

```ts
target?: HuntScoutPointV1 | null;
onRequestTarget?: (type: "scout" | "patrol") => void;
orderPreviews?: Partial<Record<"scout" | "patrol", HuntScoutOrderPreviewV4>>;
```

Sans point choisi, les boutons appellent le sélecteur fourni par la chasse. Avec un
point choisi, « Reconnaître ici » et « Patrouiller ici » envoient une copie de ses
coordonnées. « Changer de point » permet une nouvelle sélection. Les aperçus affichent
la réserve minimale et, pour les modèles réutilisables, le retour estimé. Un ordre
refusé par son aperçu reste indisponible, tandis que le rappel et les autres commandes
gardent leurs propres conditions.

Les anciens appelants sans ces propriétés gardent leurs boutons devant le porteur.
Le composant ne crée jamais de scout, ne modifie aucune réserve et ne fait avancer
aucune horloge. La sélection de caméra, souris, clavier et tactile appartient à
`HuntCanvas`, propriétaire des entrées et de la projection du monde.

## Sauvegardes et vérification

Le schéma de `HuntScoutStateV1` reste strictement inchangé : `version: 1`, mêmes
champs et même validation. Les aperçus et budgets V4 sont dérivés à la demande ; ils
ne sont pas sérialisés. Les baux V2 et les stocks V3 ne sont pas modifiés.

Vérification comportementale ciblée :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/hunt-scout-v1.test.mjs tests/hunt-scout-orders-v4.test.mjs tests/hunt-scout-view-v1.test.mjs
```

Le scénario des trois cloisons alternées place une destination à 640 unités du
porteur. Le chemin de retour demande environ 12 secondes selon le budget, au-delà
des 8,64 secondes du seuil fixe Falconer. La simulation vérifie l'arrivée au point,
le retour anticipé, l'absence de pénétration des obstacles et la récupération avec
une batterie positive, conservée ensuite au portage. D'autres cas couvrent un porteur
mobile, une route refermée, une sélection hors limites, un détour hors liaison, les
extrémités de patrouille, Witch, l'animal, le remplacement d'un ordre et une reprise
V1 avec le même résultat de simulation.

Les tests du composant couvrent le texte, les conditions des commandes et l'appel
effectif des callbacks de sélection et d'envoi. Ils ne constituent pas une preuve
de clic sur le canvas, de rendu graphique en jeu ou de fidélité artistique.

### Parcours navigateur du ciblage

`scripts/qa-hunt-scout-target-v4.mjs` ajoute un contrôle dans Chromium des deux vrais
composants, des fonctions natives de sélection/commande/vol et des callbacks de
pointeur, perte de focus et Échap extraits directement de `HuntCanvas`. Ces callbacks
et les fichiers de production sont identifiés par leurs empreintes dans
`docs/gameplay/hunt-scout-target-v4-browser-qa.json`.

Le parcours a réussi ses neuf groupes de vérification sur un terrain de contrôle
isolé : point souris converti avec la caméra et l'échelle CSS, absence de mêlée ou
de dépense pendant la sélection, confirmation distincte suivie du vol réel, refus
d'obstacle et de réserve insuffisante, nouvelle sélection, annulation, Échap, perte
de focus et purge des commandes lors de la pause. La vue de 390 pixels couvre aussi
les nombres en cours d'édition, les limites du monde, l'isolation des raccourcis de
la scène, le toucher et les commandes d'au moins 44 pixels, sans débordement horizontal.

Trois captures ont été produites et inspectées :

- `docs/gameplay/hunt-scout-target-v4-desktop-selected.png` : trajet, réticule,
  réserve annoncée et confirmation distincte lisibles.
- `docs/gameplay/hunt-scout-target-v4-obstacle-refused.png` : point bloqué visible,
  boutons de confirmation désactivés et motif de refus affiché.
- `docs/gameplay/hunt-scout-target-v4-mobile.png` : commandes et coordonnées
  accessibles dans une colonne ; le contenu peut défiler verticalement.

La fixture fait avancer la simulation explicitement et utilise un vrai sprite
Falconer. Elle ne monte pas toute la campagne ou le cycle React complet de
`HuntCanvas`. Les écritures de persistance sont neutralisées et le test de focus
émet un événement navigateur `blur`, sans reproduire un changement de fenêtre du
système d'exploitation. Aucune certification artistique ou canonique n'en découle.

```sh
node --max-old-space-size=1024 scripts/qa-hunt-scout-target-v4.mjs
```

Le guide local de développement et la documentation locale Next `use client` ont
été lus. La référence externe `game-ai` épinglée dans
`docs/gamedev-skill-sources.json` n'était pas accessible lors de cette extension ;
aucune consultation de son contenu n'est revendiquée.

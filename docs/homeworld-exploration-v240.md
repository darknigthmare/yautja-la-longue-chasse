# Monde natal — Cartographie et confirmations de terrain V240

## Résultat pour le joueur

V240 complète les trois suites identifiées dans le dossier du
[guidage V239](homeworld-guidage-v239.md) : le résultat des vigies devient
visible, les indications des sites tiennent compte des découvertes rapportées
au clan et les quatre fonctions de terrain possèdent une confirmation distincte.

Le réseau V237 conserve ses voies larges, sentiers piétons, passages de monture
et corridors sans trace. La dépose puis la marche V239 restent disponibles.
Cette passe complète la lecture et l'usage des lieux desservis par ce réseau.

1. Rejoindre une vigie, s'arrêter à portée et utiliser **E**.
2. Ouvrir **M** : les six secteurs de sa région sont cartographiés. Leurs
   contours, leurs approches et les noms de la région sélectionnée apparaissent.
3. Choisir une **approche relevée** pour guider le déplacement vers l'entrée
   réelle du secteur. Le calcul conserve les contraintes du mode actif.
4. Ouvrir **J** : le site visité possède son relevé ; les autres restent à explorer.
5. Rentrer au clan pour rapporter les découvertes. Les vigies déjà rapportées
   permettent de retrouver leur cartographie lors d'une nouvelle sortie.

La [recette V240](qa/homeworld-exploration-v240.md) précise les contrôles exécutés,
les observations dans la scène et les limites de validation.

## Une cartographie utile sans visites fictives

La simulation V232 enregistrait déjà les six identifiants de secteur dans
`surveyedDistricts` après la première interaction avec une vigie. V240 lit
cette liste et reconstruit les secteurs durables à partir des vigies présentes
dans les découvertes de campagne. Deux vigies d'une même région ne doublent
aucun compteur.

Le catalogue actuel comporte **60 sites et 60 secteurs, six par région**. Les
identifiants étrangers au catalogue sont exclus de cette présentation. Les
collections suivent l'ordre stable du catalogue et sont figées.

Les routes et les lieux déjà représentés par l'atlas restent visibles. Le
relevé ajoute les détails de secteur et leurs accès ; il n'ouvre pas de passage,
ne modifie pas les collisions et ne marque pas les autres sites comme visités.
Les boutons d'approche utilisent `terrainDistrictApproachV231`, puis le guidage
existant depuis la position réelle du chasseur ou de son transport.

L'atlas limite les noms détaillés aux six secteurs de la région sélectionnée.
Le placement évite les noms de région et les autres étiquettes déjà placées.
La mini-carte conserve les symboles et contours sans ces noms supplémentaires.
Les tracés de navigation et de la seconde étape piétonne sont dessinés au-dessus
de la couche cartographique. Cette couche reste hors du cache géographique.

## Sites : fonction et état

| Fonction | Symbole | Confirmation après une première interaction acceptée |
| --- | --- | --- |
| Halte | Abri triangulaire | Halte utilisée |
| Vigie | Œil | Paysage relevé |
| Cache | Coffre rectangulaire | Cache fouillée |
| Mémoire du clan | Stèle | Mémoire honorée |

| État du carnet | Sens | Présentation sur l'atlas |
| --- | --- | --- |
| À explorer | Aucune découverte de sortie ou de campagne | Contour clair |
| Relevé de la sortie | Découverte actuelle encore absente du registre de campagne | Or |
| Rapporté | Découverte déjà enregistrée au clan | Vert |
| Halte utilisée | Repos de cette halte consommé pendant la sortie actuelle | Gris |

La priorité d'affichage est halte utilisée, rapporté, relevé de la sortie,
puis à explorer. Les sources restent distinctes : un site peut être rapporté
et revisité pendant la sortie. Le compteur de nouveaux relevés exclut ces
revisites. Les textes et les états restent disponibles dans le DOM, en plus
des symboles et des couleurs du Canvas.

Une cache connue propose **Consulter la cache**, une mémoire connue **Relire
la mémoire**, une vigie connue **Relire le relevé**. Le helper conserve exactement
la disponibilité et la raison de refus calculées par la simulation. Les
conditions de portée, vitesse, élévation, menace et priorité de combat restent
applicables. Une halte rapportée conserve **Se reposer** jusqu'à son utilisation
dans la nouvelle sortie.

## Une confirmation liée au pas accepté

Le signal visuel est dérivé après chaque vrai `stepOpenWorldV225`, avant
l'agrégation des événements de la trame :

- Un événement `poi` associé à un site V232 découvert confirme son interaction.
- Pour une halte, un événement `rest` doit accompagner l'ajout réel du site à
  `restedSites`. Le type d'événement seul ne suffit pas : les refus utilisent
  également `rest`.
- Les états doivent appartenir à deux ticks adjacents. Une restauration de
  snapshot ne produit pas un nouveau succès.

Le signal distingue visite, repos et relecture. Les connaissances de campagne
adaptent le texte d'une consultation sans modifier l'événement simulé. Le
maintien de E, une action refusée ou la priorité de F ne créent pas de
confirmation supplémentaire.

Le renderer projette un anneau local, le symbole de fonction et un texte bref
sur le terrain réel. La durée est de **120 ticks de simulation**. La pause
arrête cette horloge. La préférence de réduction des mouvements remplace
l'expansion et le déplacement du texte par un signal statique de même durée.
Le signal n'est pas persisté et ne se rejoue pas à la reprise.

La scène met à jour la connaissance et le signal dans la même transition
acceptée avant le premier dessin ; l'effet ne dépend donc pas du prochain
rafraîchissement du HUD pour reconnaître une première découverte.

## Repos et récompenses

Les confirmations n'annoncent aucun gain de campagne garanti. Le règlement
V229 conserve la déduplication des caches, de l'honneur et des sorties.
Une consultation dans une nouvelle sortie ne paie pas une seconde récompense.

Les bénéfices existants des haltes restent limités à une utilisation par sortie,
tous modes confondus, avec leurs plafonds habituels :

| Mode actif | Effet du repos |
| --- | --- |
| À pied | Santé +25, souffle +35, chaleur −45 |
| Monture | Endurance +35, chaleur −45 ; blessures inchangées |
| Véhicule | Chaleur −45 ; énergie et condition inchangées |

Le repos à pied ne soigne pas le transport stationné. Sa récupération passive
reste régie par V238. Une halte consommée avec un véhicule n'offre pas ensuite
une deuxième utilisation en descendant à pied.

## Contrats conservés et portée

`ExplorationKnowledgeV240` est une projection de présentation. Sa version 240
n'est pas une nouvelle version de monde, de simulation ou de sauvegarde.
Le monde reste V231, l'exploration V232, le réseau V237, la mobilité V238 et
l'intention de guidage V239. Les checkpoints restent V236.

Les découvertes de campagne n'entrent jamais dans l'état initial du rejeu. Les
commandes restent l'autorité du déplacement, du repos, des visites et du règlement.
Aucun checkpoint ne contient le signal temporaire ni une copie de cette vue
cartographique. L'absence de la vue optionnelle V240 conserve le rendu historique
des appels directs au renderer.

Cette passe livre des confirmations graphiques et des indications cohérentes.
Elle n'ajoute pas d'animation corporelle de fouille, de nouvelle interaction à
durée, de condition imposant la descente pour examiner un site, ni de nouvel
élément artistique généré. Les assets conservent leurs états de revue existants.
La disponibilité d'un passage reste celle du terrain et du mode, pas une
garantie d'absence de danger futur.

## Sources de travail

| Rôle | Fichier |
| --- | --- |
| Projection, provenance, présentation des verbes et signaux | `app/game/systems/homeworldExplorationKnowledgeV240.ts` |
| Boucle native, carnet, approches et métadonnées de recette | `app/game/HomeworldOpenWorldV225.tsx` |
| Atlas, mini-carte, silhouettes et signal local | `app/game/homeworldTraversalRendererV231.ts` |
| Présentation et adaptation des fenêtres | `app/game/HomeworldOpenWorldV231.module.css` |
| Exercice de développement | `app/dev/campaign-exercise.tsx`, `app/dev/updates.ts` |
| Scènes isolées de contrôle | `tests/browser/homeworld-traversal-v236.fixture.tsx` |

Les consignes `AGENTS.md`, le guide local de développement et la documentation
Next locale de la frontière client ont été lus. Les lectures des références
externes épinglées « custom-engines » et « game-feel » ont échoué pendant cette
passe ; elles ne sont pas déclarées consultées. La réalisation et sa validation
s'appuient sur les sources, les tests et la scène native du projet.

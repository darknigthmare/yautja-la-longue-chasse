# Réserves — secours du groupe, couverts et commandes

## Point de reprise

Continuation de « Interface de chasse Réserve 1 - Old », depuis le commit
`b0c64bb598737da206af4458fe145f2de8c39362` de l’intégration des PR du jeu.
Cette base contient déjà le chantier de la PR 289 : préparation en six étapes,
quatre mondes et 28 secteurs, habitats sur plusieurs plans, canopée et plongées.
Le présent lot prolonge ces systèmes ; les preuves précédentes gardent leur
attribution à leurs commits respectifs.

Trois défauts motivent cette tranche. L’interface indiquait « À SECOURIR » sans
action permettant de sauver un soutien. Le seuil de mouvement des couverts
laissait les humains les plus lents considérés comme immobiles. Enfin, les
appuis de manette entre deux ticks pouvaient être perdus et les interruptions
de fenêtre ne sauvegardaient pas immédiatement les dernières entrées.

## Secourir un compagnon sur le terrain

Le secours concerne les acolytes, chiens et montures du manifeste qui sont **à
terre**, avec une identité conservée. Ce n’est ni une résurrection ni le
recrutement d’une proie. Le joueur rejoint le blessé à pied, dans la même scène,
sur un appui stable et au même niveau. Le passage entre les deux acteurs doit
être libre ; un mur, une crevasse ou une branche sur un autre niveau ne permet
pas de soigner à travers le décor.

| Étape | Comportement livré |
| --- | --- |
| Repérer | Signal du blessé dans la scène et cap vers son secteur sur la carte tactique. |
| Stabiliser | Maintenir **Interagir** à portée pendant 60 ticks à 30 Hz, soit deux secondes. |
| Interrompre | Relâcher, bouger, attaquer, sauter, esquiver, changer d’action ou recevoir un coup annule la progression. |
| Réussir | Le même soutien retrouve un cinquième de sa santé maximale, arrondi à l’entier supérieur. |
| Se retirer | Il rejoint physiquement la navette par la navigation existante, sans combattre ni reprendre un ordre offensif. |
| Rentrer | Le bilan conserve ses blessures et son identité. Un acolyte revenu reste en récupération, au lieu d’être marqué disparu. |

Les attaques ennemies et les dangers de terrain restent actifs pendant le
secours et la retraite. Les dégâts sont traités avant la dernière étape de
stabilisation : être touché au soixantième tick ne rend pas les PV. Le chasseur
interrompt son camouflage pendant le geste. Il peut protéger la route du
blessé, mais le secours n’achève pas les soins du dispensaire.

Le geste ne débite aucune nouvelle monnaie et n’attribue aucun honneur
automatique. Cette règle de coopération appartient au jeu et à son groupe de
chasse. Elle ne pose pas une coutume universelle des Yautja. La relecture suit
le [chapitre culturel](../campagne/culture-yautja/README.md) et la distinction
entre individu, groupe, soins et jugement du clan.

Un secours valide prend la priorité sur une capture, un arbre, une porte ou un
départ situé à proximité. Après réussite, il faut relâcher la commande avant
une nouvelle interaction ; son maintien ne déclenche pas un départ involontaire.
Une monture en retraite ne peut plus être montée. Le retour conserve les
contraintes des voies larges et les possibilités de saut déjà nécessaires aux
passages latéraux.

### Interface

Le panneau du blessé reprend la place du contact de chasse lorsqu’il est
réellement à portée au sol. Il montre le nom, l’action possible et le temps de
stabilisation restant. Le HUD d’embuscade reste prioritaire sur une branche ou
pendant une plongée. Les annonces de danger restent visibles.

Le bouton tactile devient **Secourir**, puis les marqueurs distinguent
**À secourir**, **Évacuation** et **À bord**. La carte ne déplace personne : son
bouton pose un cap vers le secteur du blessé. Les sorties anciennes, sans
règle de secours, affichent **À terre** sans promettre une action indisponible.

## Mouvement et dissimulation

Les nouvelles sorties enregistrent le déplacement dans les herbes dès qu’il
dépasse `0,01` unité par tick. Le seuil précédent était de deux unités, ce qui
ignorait notamment les marches natives d’Ilya, Marek et Sere. Les minuscules
corrections numériques restent exclues.

La durée d’exposition au mouvement demeure de six ticks après l’arrêt. Cette
correction ne crée ni nouveau terrain ni nouvelle animation. Une observation
depuis la hauteur conserve également son avantage lorsque la proie commence
à marcher : le mouvement ne peut plus réduire artificiellement la portée qui
permettait déjà de la percevoir immobile.

## Commandes et interruptions

Les fronts de boutons manette sont maintenant lus à chaque frame de rendu,
puis conservés jusqu’à leur consommation par la simulation. Les maintiens
restent continus pour la capture et le secours. Le même tampon sépare deux
appuis successifs ; il n’invente pas d’entrées dans la sauvegarde.

Une déconnexion, le remplacement du contrôleur actif ou un changement de
mapping suspend la chasse et demande un retour au neutre. Un bouton déjà
maintenu sur la manette qui remplace la précédente ne devient pas une attaque.
Les invites suivent la dernière modalité utilisée : raccourcis clavier
personnalisés, boutons manette configurés ou commandes tactiles. Préparation,
débrief et pause emploient les mêmes boutons de confirmation et de retour.

La perte de focus, le masquage de l’onglet et `pagehide` écrivent les dernières
entrées via le writer de campagne. En cas de refus du stockage, le précédent
checkpoint demeure intact. Les autres événements de suspension ne relancent
pas implicitement l’écriture : **Réessayer et reprendre** rejoue exactement la
commande en attente.

## Contrats de sauvegarde

| Lancement enregistré | Règles conservées |
| --- | --- |
| Sans `layout` | Terrain et simulation historiques V1. |
| `layout: hybrid-v2`, sans extension | Terrain hybride et comportement V2 d’origine. |
| `encounterRules: tactics-v1` | Perception et ripostes tactiques déjà publiées. |
| `terrainRules: habitat-v1` | Habitat version 1, sans plongée. |
| `terrainRules: habitat-v2` | Habitat version 1 et canopée version 1. |
| `terrainRules: habitat-v3` | Habitat version 2 et canopée version 1. |
| `rescueRules: support-rescue-v1` | Secours version 1, choisi explicitement sur un lancement compatible. |

La console actuelle engage `habitat-v3`, `support-rescue-v1` et le contrat
médical existant `recovery-v1` dans la même transaction que le manifeste et le
coût. Une partie déjà engagée ne reçoit aucune nouvelle règle implicitement.
Le writer refuse les commandes de secours dans les anciennes sorties, même
si le champ est envoyé avec la valeur `false`.

La progression du secours, son patient, le point d’appui, les individus
stabilisés et la garde de relâchement sont sérialisés. Les contrôles d’import
rejettent les versions inconnues, les identités étrangères, les appuis
incohérents et une santé supérieure à celle autorisée après stabilisation.

## Vérification et portée

Les nouvelles suites exécutent les modules de production. Une campagne de
test déclare un statut Elite, 10 000 marques, Ka’rhek déjà recruté, le netgun
acquis et un équipement netgun/capteur de mouvement. Ces prérequis sont fixés
avant la première écriture. Toutes les positions, blessures et captures suivantes sont produites par des
commandes ordinaires rejouées par le writer : Ilya met réellement l’acolyte à
terre ; le chasseur neutralise et capture la tireuse, puis rejoint le blessé.
Aucun statut ni PV n’est injecté pendant cette partie.

Le checkpoint utilisé par la recette navigateur est proche de la navette :
le retour visible y est court. Les traversées de plusieurs secteurs des
acolytes, chiens et montures sont vérifiées séparément par la simulation.

- Suites : `tests/reserve-hunt-rescue-v1.test.mjs`,
  `tests/reserve-hunt-rescue-campaign-v1.test.mjs`,
  `tests/reserve-hunt-controls-v3.test.mjs` et
  `tests/reserve-hunt-habitat-motion-v2.test.mjs`.
- Parcours navigateur : `scripts/qa-reserve-continuation-browser.mjs`, avec les
  vrais composants, le writer, le stockage et le parseur dans une campagne
  isolée. Les entrées de manette standard y sont virtuelles.
- Compatibilité : `scripts/qa-reserve-canopy-legacy.mjs <rapport.json>
  b0c64bb598737da206af4458fe145f2de8c39362 --include-canopy` compare aussi
  les anciennes sorties avec plongées.
- Le workflow Réserves exécute les nouvelles suites et la recette, puis
  conserve leurs journaux, captures et empreintes de sources.

Les résultats de cette livraison sont consignés dans le
[dossier de preuves](reserve-hunt-continuation-evidence/README.md).
Ils ne constituent pas une qualification complète de GameClient en
production, d’une manette physique ou de la fréquence d’images sur matériel
cible. Ce lot n’ajoute pas de sprite ou d’animation artistique dédiée au
secours ; il réutilise le rendu natif du groupe.

## Travaux qui restent distincts

L’habitat végétal interactif couvre toujours les huit arènes de combat en
profondeur. Étendre ces règles aux secteurs isométriques et latéraux demande
leurs propres placements et contrôles de passage. Les captifs acquis au
marché sont individuels et persistants ; un raccord général de tous les
humains et Yautja capturés dans les autres modes exige encore un contrat de
provenance partagé. Le secours situé livré ici ne clôt pas ces deux chantiers.

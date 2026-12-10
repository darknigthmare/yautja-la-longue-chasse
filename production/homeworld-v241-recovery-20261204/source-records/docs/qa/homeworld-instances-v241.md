# Recette — Lieux instanciés et décors composés V241

## Périmètre

Travail du **4 décembre 2026**, branche `feat/homeworld-traversee-v236`, depuis
`730bf15ae36594d05bce5d698f5c85f273a2fde0`. La PR de travail reste **#255**, en
brouillon sur `codex/bible-consolidation-20261203`.

Le [dossier de conception](../homeworld-instances-v241.md) décrit les contrats
des 21 entrées, 31 zones locales et 24 assemblages extérieurs. Le
[dossier artistique](../../art-source/homeworld-instances-v241/README.md)
documente les deux planches, les 24 découpes et leurs références composées.

## Résultat des sources finales

| Contrôle | Résultat | Portée |
| --- | --- | --- |
| Régression Traversée, 27 fichiers | **263/263**, 0 échec, annulation ou test ignoré, **138.859 s** | 229 cas historiques et 34 cas V241 |
| Nouveaux cas V241 | **12 runtime, 3 navigation, 7 rendu, 4 chargement, 8 assemblages** | Fonctions de production et commandes Canvas |
| TypeScript strict ciblé | **16 fichiers réels**, 2 315 sources résolues, **0 diagnostic** | Cibles changées et vrais consommateurs Garage/GameClient ; pas le projet entier |
| ESLint comparé à la base | **16 erreurs préexistantes, 0 nouvelle**, 0 avertissement, sur **23 fichiers** | Configuration inchangée, multisets identiques, aucune directive ajoutée ; sortie absolue 1 |
| Fixture native | **Compilation réussie**, 30 observations, 10 captures | Interaction dans le navigateur, scènes isolées et vraie sortie du Garage |
| Art et contenu | **24 sprites, 24 assemblages, 345 pièces, 21 entrées, 31 zones** | Références composées séparées des captures natives |
| Gel des sources | **62 empreintes inchangées** | Vérifiées après les contrôles et avant publication |

Le [bilan structuré et les empreintes](homeworld-v241/verification-final.json)
relient les résultats aux fichiers. Le [journal des 263 tests](homeworld-v241/regression-final.log)
et sa [commande exacte](homeworld-v241/regression-result.json) sont conservés.
Le [typage ciblé](homeworld-v241/typecheck-final.json) et la
[comparaison ESLint](homeworld-v241/lint-baseline.json) détaillent leurs limites.

Les 16 diagnostics ESLint restants sont les 4 déjà présents dans le composant
de traversée et les 12 du Garage, désormais modifié dans cette passe. Leur
identité `règle + gravité + ligne normalisée` est la même qu’à la base V240.
Une variable de test appelée `module` a été renommée pendant la vérification ;
le dernier contrôle ne contient plus de nouveau diagnostic.

## Couverture comportementale

Les suites existantes de Traversée, cartographie, réseau de routes, mobilité,
convois, montures, guidage et règlement de campagne sont conservées. Les cinq
fichiers V241 ajoutent des contrôles sur les fonctions de production :

- Catalogue : 21 seuils sûrs dans leurs régions réelles, 31 identifiants locaux,
  quatre topologies de grottes, points de départ et portails accessibles.
- Accès : les 21 entrées et leurs retours, refus en véhicule ou monture,
  vitesse, menace, dénivelé, priorité F/E et maintien de la touche E.
- Navigation : **114 destinations** des 31 zones accessibles depuis le départ
  et au retour ; contrôle de chaque segment, passage réel par le pont de ravin,
  cibles dans le vide, non finies ou appartenant à un autre étage refusées.
- Simulation : collision balayée, acteurs extérieurs suspendus, ressources du
  transport conservées, halte limitée par zone et sortie, relevés dédupliqués.
- Campagne : vraie marche enregistrée depuis les Forges jusqu’au hall de la
  capitale, entrée, persistance, rejeu exact, sortie, règlement et idempotence.
  Les événements vers les dix villages et le monde natal restaurent d’abord
  les coordonnées extérieures et réutilisent les portes existantes.
- Assemblages : 24 lieux et 345 pièces, 162 itinéraires préservés, approches
  dégagées, groupes de portes rigides, pivots, sol et collisions cohérents.
- Chargement : lot borné, décodage, erreurs, délais, réessai, rappels périmés et
  libération des références lors des transitions.
- Rendu : carte locale, portails, chemin, profondeur des pièces, contours de
  parois d’aire non nulle et absence de scène extérieure pendant un chargement
  incomplet ou en erreur. Les modes historiques restent soumis à leurs
  empreintes Canvas.

La navigation de présentation n’agit pas comme une commande de déplacement et
ne participe pas aux récompenses. Les découvertes intérieures rejoignent le
registre existant sans inventer d’honneur, de trophée ou de matériau.

## Recette native dans le navigateur

Compilation de la fixture :

```sh
node scripts/qa-homeworld-traversal-v236.mjs /mnt/data/qa-v236
```

La scène observée utilise les vrais `MobilityGarage`, `HomeworldOpenWorldV225`,
renderers, simulation, stockage et règlement du dépôt. URL locale de recette :
`http://127.0.0.1:4173/qa-v236/`, fenêtre **1363 × 936**.

Les [observations du navigateur](homeworld-v241/browser-observations.json)
conservent les attributs du HUD, les textes et les métadonnées des Canvas. Les
actions passent par les boutons visibles, les sélecteurs de recette et les
touches du jeu. Aucun état de jeu ni sauvegarde n’a été injecté depuis la
console du navigateur.

Deux modalités sont distinguées : les scènes isolées placent explicitement le
chasseur près d’un seuil, d’un escalier ou d’un relevé et n’archivent aucune
sortie ; la campagne isolée du Garage enregistre réellement les commandes,
permet la reprise puis règle la sortie. Un scénario d’escalier préparé par le
sélecteur ne constitue pas une marche complète à travers toute la grotte.

### Grotte, carte et deux niveaux

Au seuil de la Couronne Froide, E ouvre la galerie haute. Le chargeur passe
par `loading`, la simulation et les commandes de marche sont suspendues,
puis les **13 ressources** décodées rendent le lieu jouable. Le HUD, la
mini-carte et l’atlas désignent la zone locale ; les acteurs extérieurs ne
sont pas dessinés derrière elle.

La sélection de la halte produit un trajet local. Une marche réelle fait
diminuer la distance. Dans la scène préparée près de l’escalier, un appui
maintenu sur E descend une seule fois vers la chambre profonde. La carte
montre un tracé différent et distingue la galerie déjà visitée de l’étage
courant. Le chasseur rejoint ensuite réellement l’escalier de retour, s’arrête
et utilise E pour remonter ; l’ancien repère local est effacé.

Le relevé des marques passe de « À examiner » à « Relevé de la sortie » après
E. Il ne révèle pas la chambre profonde à la place du joueur. Le carnet garde
la halte distincte et ne mélange pas ces points avec les 60 sites extérieurs.

![Galerie haute et parois composées](homeworld-v241/cave-interior.jpg)

![Carte de la chambre profonde](homeworld-v241/lower-floor-map.jpg)

![Relevé intérieur consigné](homeworld-v241/interior-journal.jpg)

### Transport stationné et retour exact

Le glisseur reçoit le refus explicite d’entrer en véhicule. Après F, le
chasseur est à pied et le glisseur conserve son repère extérieur. E ouvre
la grotte. Durant la visite et la marche jusqu’à la sortie, l’état du transport
reste **98,56**, son énergie **100** et son trajet **0** ; il reste à
`22989.00134071196 / 4135.075812424751`.

La sortie remet le chasseur exactement à son point d’entrée accepté,
`22925.00134071196 / 4135.075812424751`, à 64 unités du glisseur. Ce résultat
vérifie un retour depuis une position de dépose réelle, différente du centre
du portail. Le bouton de reprise du transport redevient disponible.

### Chaîne complète depuis le Garage

Le scénario part du bouton **Partir**, à pied, depuis les Forges. L’atlas
permet de choisir **Maison du clan · Capitale** et produit un itinéraire
praticable d’environ 1 006 unités. Le chasseur suit réellement ce raccord,
s’arrête près du seuil puis entre avec E.

Dans la carte du hall, le repère **Consulter la mémoire du clan** est choisi
pendant la pause. La sauvegarde contient ce repère et **1 984 ticks de
commandes**. Après rechargement de la page, **Reprendre la traversée** retrouve
le même hall, la position **700 / 1840**, le compteur de visite et le repère
intérieur. Le chargement du lot est lui aussi repris. Les attributs du HUD
étaient rafraîchis tous les six dessins : avant le rechargement ils affichaient
1 979, tandis que le checkpoint contenait déjà 1 984. La reprise correspond
au checkpoint, pas à ce dernier affichage différé.

Les [observations avant](homeworld-v241/campaign-checkpoint-before.json) et
[après](homeworld-v241/campaign-checkpoint-after.json) consignent séparément
ces valeurs. La marche réelle vers la sortie du hall restaure la position
extérieure **48016.23247033026 / 30820.168827589998** et le guidage extérieur
**Maison du clan · Capitale**. Le repère intérieur n’est pas appliqué au monde.

Le retour par la commande de pause archive ensuite la sortie. Le registre
passe de **4 à 5 retours**, de **0 à 1 lieu**, avec **0 honneur, 0 trophée et
aucun matériau ajouté** ; il n’y a plus de sortie en attente. Un nouveau
rechargement conserve ces résultats. Il s’agit d’une campagne de recette
isolée, pas d’une modification de la campagne principale du joueur.

![Façade composée de la capitale](homeworld-v241/capital-exterior.jpg)

![Salle d’accueil et sortie locale](homeworld-v241/capital-interior.jpg)

![Reprise du hall depuis le Garage](homeworld-v241/capital-interior-resume.jpg)

## Corrections issues de la recette

Une implantation intermédiaire échouait à trouver un seuil supporté ; elle
provoquait une erreur au démarrage de la fixture. La recherche d’approche a
été corrigée, le catalogue rendu paresseux, puis les 21 entrées contrôlées.
Cette exécution interrompue n’est pas déclarée réussie. Aucun nouvel arrêt
du renderer du navigateur n’a été observé dans les scénarios suivants.

La comparaison des pièces a corrigé un linteau de grotte trop haut et trop
large. La recette a ensuite révélé des espaces entre les parois verticales :
leur face avait une aire nulle et le pas des sprites dépassait leur hauteur
opaque. La nouvelle face possède une épaisseur visuelle vers le vide, avec
des sprites rapprochés ; la collision n’a pas changé.

Les messages de l’ancienne zone sont effacés à la transition ; le blizzard
extérieur ne reste donc plus affiché dans la galerie. Les sous-libellés des
destinations sont séparés et lisibles. Le guidage local n’est recalculé qu’à
la sélection ou après une sortie du trajet, avec un délai borné.

Le Village des Citernes présentait un cristal procédural qui traversait le
socle. Sa position et son rayon sont aussi utilisés par la collision ; le
supprimer aurait créé un obstacle invisible. En V241, les décors qui empiètent
sur l’architecture sont désormais bornés à leur diamètre physique. Une pièce
ne disparaît que lorsque son empreinte entière est déjà couverte par un solide
architectural. Le cristal réel conserve son pied et son rayon ; sa largeur
passe d’environ 251 à 106,92 unités. La capture finale confirme le raccord sans
modifier le terrain, les ponts, les rampes ou la simulation.

![Village des Citernes après correction du décor](homeworld-v241/clan-citernes-exterior.jpg)

![Entrée de la grotte, avec ses pièces raccordées](homeworld-v241/cave-exterior.jpg)

Les 30 observations suivent le développement de la recette ; les libellés
`final-clan-desert-physical-props`, `final-cave-exterior` et
`final-cave-interior-accepted` correspondent au dernier bundle. Les premières
observations de carte et de marche précèdent les retouches de présentation.
Les dix captures conservées couvrent les différentes étapes décrites. Le
modèle de prévisualisation du glisseur dans le Garage est indisponible dans
cette fixture partielle ; cela n’a pas bloqué le départ, les images du terrain,
le stationnement ou le retour du scénario.

## Portée de la validation

Les captures natives établissent le rendu et les interactions observés sur
cette fenêtre. Les images du dossier artistique sont des compositions de
référence sans terrain ni acteur ; elles ne sont pas présentées comme des
captures jouables ou comme une validation humaine.

Les intérieurs actuels servent à la traversée, aux relevés et au repos. Ils
n’ajoutent pas de combats, de butins ni de quêtes souterraines complets. Les
quatre topologies de grottes sont réutilisées entre régions ; les 31 zones
ne correspondent pas à 31 plans artistiques entièrement uniques.

Le typage porte sur les cibles listées avec leurs vraies dépendances. Aucun
build complet Next/vinext, typage global, mesure de FPS, appareil mobile
physique ou fidélité canonique 1:1 n’est déclaré. Les ressources sont des
adaptations originales du lore et des assets existants, en attente de revue
artistique humaine. Les guides externes épinglés `custom-engines`,
`level-design` et `save-systems` n’ont pas pu être ouverts ; les guides locaux,
catalogues et contrats existants ont été consultés.

La CI du commit publié reste à lire dans la PR. Le travail ne fusionne ni
PR252 ni main et ne déclenche pas de déploiement de production demandé par
l’assistant.

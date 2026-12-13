# Gore V286 — trophées partiels illustrés et cadrage conservé

Continuation du 11 décembre 2026 de **« Améliorer les animations gore 7-Old »**,
après [V285](CHANTIER_GORE_V285.md). Base publiée utilisée :
`73bec51f16140f36da23068f2cdbf814f1f8ecc5`, même PR #317.

Suite : [V287 — les trois dents séparées, brutes et nettoyées](CHANTIER_GORE_V287.md).

## Sept nouvelles images correspondant à une absence réelle

Le registre V285 disposait d’images de pièces entières. Dès qu’un enfant
anatomique avait été prélevé, le sélecteur refusait ces images et utilisait
la géométrie procédurale. V286 ajoute les variantes explicitement partielles
suivantes, sans ouvrir de nouveau droit de prélèvement.

| Espèce exacte | Parent conservé | Enfant absent | Nouvelles images |
| --- | --- | --- | --- |
| `bad-blood-duelist` | Mandibule inférieure gauche | Défense sélectionnée | Brute + nettoyée |
| `xeno-drone` | Mâchoire interne | Dent sélectionnée | Brute + nettoyée |
| `hell-hound-stalker` | Mâchoire inférieure | Croc sélectionné | Brute + nettoyée |
| `weyland-synth` | Tête | Optique anatomique gauche | Nettoyée |

Les sept PNG représentent **7 498 142 octets**. Ils portent le registre
cumulé à **18 images : 8 brutes et 10 bases préparées**. Une même base
nettoyée sert les états nettoyé, traité, séché et monté. Il ne s’agit pas
de quatre illustrations différentes pour ces quatre travaux.

Les sorties originales du générateur ont été copiées sans retouche des
pixels ni réencodage. Le [dossier d’art](../production/hunt-feedback-v286/art/)
conserve les prompts, références, empreintes, contrôles et limites ;
[integration.json](../production/hunt-feedback-v286/art/integration.json)
relie les sept images à leur parent intact et à leur échelle.

### Correspondance des enfants retirés

La mandibule Bad Blood perd sa seule grande défense terminale. Son support
et son logement restent présents. La mâchoire interne Xéno perd une petite
dent de la rangée supérieure proche, repérée autour de `(621, 1218)` dans
la référence 1024 × 1536. Le Hell-Hound perd le grand croc avant-centre,
sans enlever les autres crocs. La tête synthétique tournée vers la droite
perd la petite optique éloignée, à droite de l’image ; l’œil proche reste.

Le catalogue possède un slot `selected-tooth`, mais les anciens PNG Xéno
et Hell-Hound ne numérotaient pas leurs dents. Leur correspondance pixel
est une décision graphique documentée du projet. Elle ne constitue pas
une nouvelle règle anatomique canonique. Le coupleur Weyland reste une
ressource indépendante du tronc : il ne devient pas un enfant de la tête.

## Sélection exacte, sans restauration d’un enfant déjà pris

Le sélecteur exige l’espèce, le parent, le stade et **l’ensemble exact des
enfants absents**. Il vérifie cet ensemble avec le catalogue des ressources
physiques. Les doublons, identifiants inconnus, exclusions de soi-même,
enfants indépendants ou descendants imbriqués incomplets sont refusés.
L’ordre des identifiants ne change pas la sélection et la liste du joueur
n’est pas modifiée. Deux images concurrentes pour la même empreinte
rendent cette sélection ambiguë et entraînent un refus.

Une image intacte ne sert jamais de secours à une pièce partielle. Si la
variante manque, ne charge pas, ne correspond pas au chemin attendu ou
présente des dimensions différentes, le rendu procédural garde les
absences. Le fragment source V283 demeure prioritaire lorsqu’il est
compatible ; son refus des pièces partielles reste actif. La tête
synthétique partielle brute conserve donc son secours procédural.

La banque terrain charge les huit images brutes admises. Les dix bases
préparées appartiennent aux aperçus d’atelier. En gore réduit, ces images
ne sont ni chargées par cette banque ni sélectionnées par ces rendus.

## Taille physique et aperçus cohérents

Les sept variantes gardent le canevas, le pivot de prise et l’axe virtuel
de leur référence intacte. La disparition d’une défense n’oblige pas le
tip de cet axe à rester sur un pixel visible. La hauteur de placement est
calculée depuis le rapport **pixels du parent / unités du monde**, puis
appliquée aux nouvelles limites visibles. Une mandibule raccourcie ne
grossit donc pas dans la main pour retrouver sa hauteur antérieure.

Les aperçus entier et partiel partagent aussi un cadre commun, calculé
sur l’union de leurs limites alpha. Le composant SVG conserve le cadre
procédural intact tout en dessinant les primitives réellement partielles
pendant le chargement ou en cas d’erreur. L’espace laissé par la dent
reste ainsi vide dans l’atelier au lieu de devenir un zoom du support.

## Continuité du prélèvement à la réserve

La recette V286 utilise les fonctions de production pour prélever d’abord
quatre enfants, puis leurs quatre parents, avec une mandibule entière
témoin. Elle produit neuf spécimens et neuf reçus. Les cinq parents passent
les quatre travaux payés, soit vingt travaux, soixante-quinze gestes et
soixante-dix marques. Leurs identités, qualités, ressources et exclusions
sont comparées avant et après chaque stade. Les quatre enfants restent
des objets séparés ; les cinq parents forment cinq lots de réserve.

La recette navigateur utilise les boutons du véritable panneau de
conservation, les pauses et reprises, deux rechargements de campagne et
des actions rejouées. Elle vérifie que les sept nouvelles images sont
chargées par l’atelier avant tout préchargement terrain. Une rencontre
Hell-Hound distincte utilise `stepGame`, prélève le croc, attend la fin
naturelle de sa victoire, puis montre la mâchoire partielle pendant la
coupe, la tenue et la victoire. Elle mesure le pivot dans la main et
contrôle que le PNG intact n’est jamais peint pour cette prise.

Les entrées de scène et le capital de départ sont contrôlés par la recette.
Ce parcours n’est pas une campagne complète jouée. Les résultats effectivement
exécutés figurent dans le [registre de vérification](../production/hunt-feedback-v286/README.md).

## Correctif du banc de sauvegarde et CI

La CI de `73bec51f` valide le dépôt/rechargement V111–V112 et le parcours
`dev-travel`. Un autre banc d’extraction appelait `restoreCheckpoint`
sans lui fournir `restoreFieldTrophyVictoryV282`. V286 exporte le véritable
helper dans `tests/hunt-exploration-save-runtime.test.mjs`, comme les autres
dépendances de production. Il n’ajoute pas de stub de restauration.

Les workflows incluent le dossier d’art V286 dans leurs extractions partielles,
et le workflow gameplay exécute les régressions des variantes partielles.

## Limites artistiques et suites identifiées

Les images conservent le statut `generated-review-draft`. Le générateur a
fait varier quelques textures, contours et reflets autour des pièces
conservées ; il ne s’agit pas de retouches identiques pixel par pixel hors
de l’enfant retiré. La première édition Xéno nettoyée, qui conservait la
dent visée, a été écartée. La seconde édition a été inspectée en gros plan.
Les halos de faible alpha hérités de certaines références restent décrits
dans leurs mesures ; les images n’ont pas été détourées par script.

Les corps aplatis n’ont toujours pas tous un masque indépendant pour une
petite pièce occultée. V286 ne prétend donc pas redessiner chaque corps
source après ces retraits. Restent aussi les autres espèces, les vues
supplémentaires et les illustrations propres aux différents degrés de
préparation. La branche publiée et ses preuves restent distinctes d’une
validation artistique humaine, d’une fusion ou d’un déploiement de production.

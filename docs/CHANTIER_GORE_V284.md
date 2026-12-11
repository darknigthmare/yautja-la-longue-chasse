# Gore V284 — sprites de prélèvement et préparation

Continuation du 11 décembre 2026 de **« Améliorer les animations gore 7-Old »**,
après la [reprise V283](CHANTIER_GORE_V283_REPRISE.md). Base publiée effectivement
utilisée : `7f7c6b76bdf4554be04779d9360c9ca4f11fd86d`, PR #317.

**Suite livrée : [V285 — pièces complémentaires et conservation de l’anatomie](CHANTIER_GORE_V285.md).**
Elle complète les trois paires manquantes ci-dessous et conserve les absences
anatomiques jusque dans la réserve et les débits de forge. Le présent chapitre
reste le relevé de V284 au moment de sa livraison.

## Objectif et résultat concret

Les prises V282 existaient dans le catalogue et disposaient de silhouettes
anatomiques. V283 avait ajouté la continuité des fragments réellement visibles
dans cinq cellules de mort. Cette passe donne des dessins dédiés à des petites
pièces non isolables dans ces cellules et à quatre pièces préparées.

**Huit PNG ont été générés, inspectés et intégrés : quatre pièces brutes et
quatre bases nettoyées.** Les PNG sont les sorties originales du générateur,
copiées sans retouche, redimensionnement, détourage secondaire ou recoloration.
Leur alpha, leurs dimensions, leurs points de prise et leur SHA-256 sont
mesurés. Les prompts, références et origines sont conservés dans le
[dossier d'art V284](../production/hunt-feedback-v284/art/).

| Espèce exacte du jeu | Pièce | Nouveau dessin brut | Nouvelle base nettoyée |
| --- | --- | --- | --- |
| `bad-blood-duelist` | Mandibule gauche | Oui | Oui, dérivée du brut |
| `xeno-drone` | Mâchoire interne | Oui | Oui, dérivée du brut |
| `weyland-synth` | Capteur optique | Oui | Non |
| `weyland-synth` | Coupleur secondaire | Oui | Non |
| `weyland-synth` | Tête | Le fragment V283 demeure | Oui |
| `hell-hound-stalker` | Mâchoire inférieure | La géométrie V282 demeure | Oui |

Une base nettoyée sert explicitement les quatre états `cleaned`, `treated`,
`dried` et `mounted`. Le cadre de montage et les gestes de préparation restent
ceux de l'atelier. Ces états ne représentent pas seize nouvelles images.
L'optique et le coupleur reprennent leur géométrie anatomique existante après
préparation, faute de nouvelle base nettoyée dédiée dans cette passe.

## Prélèvement, prise en main et victoire

Le catalogue des actions, les conditions d'admission, les temps de travail et
le contenu des reçus restent les règles existantes. Un dessin n'autorise aucun
nouveau prélèvement. Les méthodes rapide/soignée, les techniques propres aux
pièces et les présentations de victoire continuent à provenir de la simulation.

Le rendu essaie d'abord le fragment exact V283 lorsqu'il existe. Pour une
correspondance V284 admise, il utilise ensuite le PNG dédié. La géométrie V282
demeure disponible lorsque l'image manque, ne correspond pas à l'identité,
n'a pas les bonnes dimensions ou lorsque la pièce est partielle.

Le pivot mesuré du PNG se place sur la main effectivement résolue par le rig.
Un second point définit son axe ; la rotation du geste et la direction du
chasseur s'appliquent autour de cette prise. L'échelle uniforme reproduit la
taille occupée de la pièce V282 à la référence de terrain de 62 unités. La
résolution élevée du fichier ne transforme donc pas un œil en trophée géant.
Le dessin n'a ni horloge indépendante, ni générateur aléatoire, ni effet sur
le stock. Le même objet réel porté sert à la présentation de victoire.

Seuls les quatre PNG bruts sont chargés par la banque native de terrain. Les
bases préparées appartiennent à l'aperçu d'atelier. Le mode de gore réduit
n'admet et ne précharge aucun de ces huit dessins.

## Contacts propres aux cellules source

Les quatre nouvelles prises brutes utilisent des points de travail mesurés
dans les cellules de mort 256 × 192, liés au SHA et au découpage de leur source.
Le sol et la suspension projettent le même point local. Le chargement ou
l'absence de texture n'en change pas la position.

| Source et pièce | Point local | Signification et limite |
| --- | --- | --- |
| Bad Blood — mandibule | `(184, 173)` | Contact au bas du biomasque ; la mandibule est occultée dans la cellule. |
| Drone — mâchoire interne | `(183, 170)` | Contact au bord de la bouche ; le mécanisme interne n'est pas exposé. |
| Weyland — optique | `(134, 81)` | Surface du visage à la hauteur réelle de sa pose agenouillée. |
| Weyland — coupleur | `(111, 105)` | Point de travail du torse déjà mesuré en V283. |

Ces contacts ne constituent pas des masques de pixels retirés. Une petite
pièce cachée dans l'image aplatie ne reçoit pas une découpe inventée du visage
ou du torse. Le registre de prélèvements en conserve bien l'absence logique ;
un corps redessiné avec cette absence visible demeure un besoin artistique.
Les alias, autres espèces et autres pièces n'héritent pas de ces points.

Les [figures de contrôle](../production/hunt-feedback-v284/work-points/report.json)
montrent les cellules source agrandies et les contacts. Ce sont des vues
d'inspection annotées ; elles ne sont pas de nouveaux sprites de jeu.

## Atelier et absence d'image

Le composant de trophée conserve son tracé anatomique tant que le PNG n'est
pas chargé. Un chargement réussi masque ce tracé ; une erreur garde une pièce
visible. L'état d'échec est lié à l'URL concernée, de sorte qu'un trophée suivant
peut charger son propre dessin. L'URL ayant échoué n'est pas sollicitée en
boucle pendant la vie du composant.

Une pièce contenant déjà une sous-pièce prélevée reste représentée par la
géométrie de ses absences. Le dessin intact ne peut donc pas lui rendre un
œil, une dent ou une autre sous-pièce. Cette règle s'applique aussi aux nouveaux
PNG préparés et au mode de gore réduit.

Un défaut concret de l'atelier a été corrigé : l'avant-bras humain pouvait
réutiliser le crop de chair brute après nettoyage, traitement, séchage ou
montage. Ce crop est désormais limité à l'état `raw`. Les quatre états préparés
utilisent la représentation anatomique existante. Les autres pièces humaines
et les identités non humaines conservent leurs chemins propres.

## Sources et fidélité artistique

Les références sont des images du dépôt, inspectées avant génération. Les
deux variantes nettoyées Bad Blood et Drone prennent leur nouveau brut comme
référence directe pour conserver sa silhouette. La tête synthétique et la
mâchoire de Hell Hound proviennent des références spécifiques de ces proies.

Les huit entrées portent le statut `generated-review-draft`. Elles sont des
adaptations originales des références du projet, et non des extractions de
photogrammes ou une certification de fidélité canonique 1:1. L'optique et le
coupleur sont en particulier des interprétations de composants internes non
visibles dans la cellule source. Aucun nouveau rite universel, droit sur une
proie protégée ou règle culturelle Yautja n'est déduit de ces dessins.

## Vérification et besoins encore ouverts

Le [registre de vérification V284](../production/hunt-feedback-v284/README.md)
donne les commandes réellement exécutées, leurs résultats, les captures et
les empreintes des fichiers. Les tests de données contrôlent les huit fichiers
réels ; les tests de rendu contrôlent les pivots, l'échelle, les refus et les
retours au secours. Les scènes navigateur exercent les fonctions natives et
le vrai composant d'atelier, avec des états de départ contrôlés.

Cette livraison ne complète pas l'ensemble des races, vues et animations de
prélèvement. Restent notamment les pièces préparées dédiées à l'optique et au
coupleur, la mâchoire brute propre au Hell Hound, les corps redessinés après
retrait des petites pièces occultées, les autres espèces du catalogue et la
validation artistique humaine des nouveaux dessins. Les états de conservation
ne possèdent pas encore tous une image distincte. Une campagne intégrale,
l'écoute des sons et un build global ne sont pas remplacés par ces recettes
ciblées.

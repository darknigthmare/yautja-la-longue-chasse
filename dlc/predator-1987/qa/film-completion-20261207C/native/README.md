# Contrôle des nouveaux sprites — Predator (1987)

Relevé du **7 décembre 2026** pour le DLC *Yautja — La Longue Chasse*. Ce dossier conserve l’audit des **32 nouveaux PNG** : **31 candidats** et **1 étude exclue du lot confirmé**. Les 32 sprites du dépôt ont été comparés à leurs sorties natives et possèdent les mêmes SHA-256. Ils sont RGBA avec une vraie transparence ; leurs pixels n’ont pas été retouchés après génération.

La qualité technique d’un PNG et sa correspondance avec une référence ne constituent pas une certification de fidélité 1:1. Les surfaces cachées, changements de pose et éléments recomposés restent décrits individuellement. Les indicateurs `humanValidated` et `canonical1to1Validated` restent à `false`.

## Lire les résultats

- [Rapport comparatif](VISUAL_QA.md) : correspondances avec les photogrammes, limites de forme et points de composition.
- [Planche générale](native-overview-final.png) : aperçu des 32 PNG ; l’étude exclue est encadrée en rouge et l’adaptation en silhouettes est identifiée.
- [Audit JSON](native-asset-audit.json) et [tableau CSV](native-asset-audit.csv) : dimensions, alpha, marges, SHA-256 complets et URLs des références.
- [Observations visuelles](visual-observations.json) : conclusions par asset, distinctes des mesures automatiques.
- [Notes médicomp et véhicule](MEDICAL_VEHICLE_REFERENCES.md) et [registre des photogrammes consultés](medical-film-references.json) : recherche et repères du lot de six sprites.

Les liens `path` et `metadataPath` de l’audit JSON sont relatifs à ce dossier. Ils pointent vers les [PNG du DLC](../../../v0.4.0/assets/) et leurs [fiches de provenance](../../../v0.4.0/art-source/). Les références de film sont conservées sous forme d’URL publique et de SHA-256 des fichiers consultés. Les noms de sorties originales `exec-…png` sont des identifiants de provenance, pas des chemins locaux nécessaires à l’ouverture du DLC.

## Conclusions à conserver

**Le bidon rouge reste une étude.** Le photogramme 137 ne permet pas de distinguer de manière fiable ce prétendu réservoir d’un panneau rouge de la cabine. La poignée et le bouchon ne sont pas attestés. `camp-fuel-jerrycan-red` ne doit pas compter comme un manque film fermé ou comme un accessoire confirmé.

**Les silhouettes suspendues sont une adaptation déclarée.** `previous-team-hanging-shadow` reprend la disposition générale des trois figures du photogramme 093 dans une version sombre ; les détails anatomiques du film ne sont pas reproduits. Ce candidat ne satisfait donc pas une exigence de reproduction visuelle 1:1 des dépouilles.

**Certains raccords demandent une composition précise.** Le haut de la canopée et les cordes des silhouettes atteignent le bord supérieur de leur PNG. Les deux bandes de sol feuillu/humide occupent les côtés. Le sommet sectionné du tronc doit rester hors champ ou être couvert. Les extrémités des personnages elles-mêmes sont cadrées.

**Le nom de l’asset ne suffit pas à identifier son rôle dans le film.** `guerrilla-machine-gunner` représente le garde à casquette au premier plan droit de 151, avec un fusil à chargeur courbe. L’arme fixe du fond de ce plan est un autre élément.

## Échelle et points d’attache

La lisibilité a été examinée dans des aperçus de 64 × 64 et 128 × 128 px, sur damier et sur vert sombre. Les tailles ci-dessous sont des paramètres ou repères de composition, pas une preuve de résultat observé en navigateur. Leur source d’intégration est le [module film-completion](../../../v0.4.0/src/film-completion.mjs), au moment de ce relevé.

| Élément | Taille ou repère | Annotation pour la composition |
| --- | --- | --- |
| Instruments médicaux | Gros plan ; silhouette d’au moins 128 px pour les détails | À 64 px, les tiges peuvent n’occuper qu’environ un pixel. La cage de l’injecteur exige davantage de place. |
| Toile orbiculaire | Largeur prévue : 140 px | Le motif devient très fin à 64 px. Son contraste dépend du fond du refuge. |
| Vautours perchés | Hauteurs prévues : 52 et 48 px ; profondeur `foreground` | Le second vautour est retourné horizontalement. Ces valeurs de placement ne remplacent pas le contrôle de lisibilité en scène. |
| Grande feuille | Hauteur prévue : 125 px | La silhouette et la nervure principale restent lisibles à 64 px dans le contrôle. Aucun halo opaque observé dans la composition RGBA de contrôle. |
| Rideau de mousse | Hauteur prévue : 310 px | Les filaments les plus fins disparaissent à petite taille ; l’effet global du rideau reste lisible. |
| Tronc moussu | Hauteur prévue : 720 px, base à y = 570 | Sommet théorique vers y = −150 ; largeur proche de 790 px selon les bounds. La branche ne doit pas masquer les acteurs ou les indices. |
| Canopée | Largeur prévue : 1280 px, espace écran | Joindre la partie haute coupée au bord supérieur du cadre. L’arrangement horizontal est une reconstruction fonctionnelle. |
| Branches mortes | Largeur prévue : 260 px | Les brindilles très sombres doivent se distinguer du terrain. Le sprite représente un décor posé, pas une animation de chute. |
| Fourche de support | Largeur prévue : 600 px | Raccord local à l’arbre. Les points exacts de suspension ne sont pas attestés par une vue complète du film. |
| Silhouettes suspendues | Hauteur prévue : 310 px ; alpha de placement 0,82 | Faire rejoindre le haut des cordes à leur support. Conserver la qualification d’adaptation sombre. |
| Bandes de sol | Hauteur de matière prévue : 35 px | Utiliser les bounds, particulièrement pour le sol du camp qui laisse une grande marge transparente en haut du canevas. Vérifier les raccords de répétition. |
| Pickup sur supports | Centre de jante proche ≈ (0,83 ; 0,70) du PNG natif | Rayon vertical ≈ 0,12 × hauteur. Les cales soutiennent l’essieu ; les jantes restent libres pour la courroie séparée. |
| Perchoir de soin | Assise ≈ (0,275 ; 0,525) ; origine basse ≈ (0,14 ; 0,925) | Repères sur le canevas natif entier, à convertir si le renderer utilise une découpe alpha. |

Ces points sont visuels et approximatifs. Ils ne constituent pas une mesure photogrammétrique. Les contrôles de collision, d’occlusion et de placement effectif relèvent du [rapport navigateur séparé](../browser-final/film-completion-report.json). **Ce dossier natif n’atteste aucun résultat de parcours navigateur et ne décrit pas l’état courant de ce contrôle séparé.**

## Intégrité des fichiers

Les empreintes ci-dessous sont les préfixes de 16 caractères des SHA-256. Les valeurs complètes, incluant celle de ce README, sont dans [SHA256SUMS](SHA256SUMS). Les SHA des 32 sprites sources sont dans l’audit JSON/CSV et permettent de contrôler les PNG présents dans le dépôt.

| Fichier conservé | SHA-256, préfixe 16 |
| --- | --- |
| [VISUAL_QA.md](VISUAL_QA.md) | `a2b347c39411660e` |
| [native-asset-audit.json](native-asset-audit.json) | `1397bd4904ad6080` |
| [native-asset-audit.csv](native-asset-audit.csv) | `4b9819eb48a790c2` |
| [visual-observations.json](visual-observations.json) | `d3446c6461c38f95` |
| [native-overview-final.png](native-overview-final.png) | `d686f35d13e05a28` |
| [native-overview-final.json](native-overview-final.json) | `38ac10e4158b8087` |
| [MEDICAL_VEHICLE_REFERENCES.md](MEDICAL_VEHICLE_REFERENCES.md) | `6b7b4dfea7b7a1ef` |
| [medical-film-references.json](medical-film-references.json) | `5bc9daf457b5b6c9` |

La planche générale est un composite de contrôle qui utilise des aperçus redimensionnés. Elle n’est pas destinée au runtime et ne remplace aucun PNG natif. Son [reçu](native-overview-final.json) conserve les SHA des sprites utilisés pour la construire.

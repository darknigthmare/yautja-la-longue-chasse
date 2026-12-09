# Portraits de dialogue V200 et V202

Les douze interlocuteurs de la cité et les six membres d’équipage disposent chacun d’un buste de 384 × 464 px. Le PNG de ce dossier et le WebP sans perte de `public/game/portraits/v200/` partagent le même identifiant et restituent les mêmes pixels. Les dix-huit images ont un fond opaque et un cadrage vers la gauche. Aucune certification visuelle externe 1:1 n’est attribuée.

## Illustrations produites pour les descriptions V200 et V202

Les illustrations originales suivent les fiches de `docs/art/v200-prompts-codex.md`. Elles ont été générées individuellement, puis cadrées et exportées dans les deux formats.

| Identifiant | Détails visibles |
|---|---|
| `market-artisan` | Masque relevé, mandibules visibles, tablier de cuir, outils de l’artisane |
| `forge-artisan` | Masque gravé, fils métalliques, étoffe rouge et filet |
| `enforcer-captain` | Masque noir, marques ivoire, cuirasse sombre à plaques symétriques |
| `memory-keeper` | Lentilles ambre, bandes métalliques, robe et tablette gravée |
| `crew-cold-trace` | Kesh’var en biomask givré et fourrure d’épaule |

## Huit interlocuteurs de Yautja Prime

Le buste d’origine reprenait le dessin de l’acteur en pied. Chaque portrait de dialogue garde son cadrage, sa palette et des éléments de tenue. Le masque peut être porté, tenu en main ou abaissé selon ce que le personnage fait pendant la conversation. [Comparaison des huit habitants](../../../docs/campagne/culture-yautja/portraits-cite.webp)

Les chemins V84 du tableau sont relatifs à `public/game/homeworld/v84/npcs/`. Les deux rôles d’histoire utilisent `public/game/homeworld/v72/civilian-roles-atlas.png`. La cité attribue ces images via `homeworldNpcVariantV84` et conserve les cellules d’histoire de `homeworldCivilianArtV72`. La composition des huit bustes d’origine employait le décor recadré et assombri de `public/game/assets/v37/tribes/v2/interieur-lava-v2--6347615fe9b4cc70.webp`.

| Identifiant | Dessin employé pour le buste d’origine | Détails visibles en dialogue |
| --- | --- | --- |
| `dock-officer` | `dock-officer/15.png` | Visière étroite et deux câbles attachés au harnais de quai. Les anneaux de bronze distinguent les appendices des câbles. |
| `undercity-witness` | `witness/20.png` | Plaque rayée, lanières de cuir latérales, cape bleu-gris tenue à la broche. |
| `trophy-herald` | `herald/14.png` | Le héraut examine une mâchoire. Il porte un masque à crête, trois petits crânes au collier et des anneaux dorés. |
| `terrace-instructor` | Atlas V72, cellule 6, rectangle (768, 512, 384, 512) | Le vétéran présente le sillon qui traverse son biomasque. Le visage découvert et les pièces gravées de son harnais restent visibles ensemble. |
| `clan-healer` | `healer/20.png` | La soigneuse consulte son medicomp, visage découvert. Le masque est accroché à la sangle. Deux plumes noires sont liées aux appendices. |
| `arena-steward` | `arena-steward/17.png` | Biomasque lourd, épaulières à lames superposées et deux dents attachées aux anneaux de la tenue ocre. |
| `rite-keeper` | `rite-keeper/03.png` | Les cornes sont liées à la plaque du masque par des attaches métalliques. La cendre grise marque l’épaule du manteau prune. |
| `hunt-king` | Atlas V72, cellule 0, rectangle (0, 0, 384, 512) | La couronne de l’Ancien prend la forme de reliefs intégrés à la plaque de bronze. Le manteau conserve ses trophées. Au mur, la large crête ajourée du crâne de reine reprend la silhouette du [trophée de reine du catalogue](../../../public/game/assets/v16/franchise-trophies/franchise-avp-jaguar-queen-skull.webp). |

## Cinq portraits de dialogue redessinés pour le vaisseau

Le navire associe chaque membre à `clanShipCrewArtIdentity`, à un rôle de `app/game/clanShipCrew.ts` et à un dessin V84. Les bustes précédents combinaient ce dessin et un décor de `public/game/clan-ship/interiors/`. Les cinq nouvelles illustrations reprennent le cadrage, les vêtements, les accessoires et les couleurs de ces bustes. Les expressions changent pour les conversations au poste. Les acteurs en pied V84 conservent leur dessin propre.

| Portrait | Dessin V84 et décor du buste précédent | Équipement et geste visibles en dialogue |
| --- | --- | --- |
| Dhar’sek · `crew-ash-scar` | `instructor/01.png` · `entrainement-v1.webp` | Visage découvert, masque balafré et cendre sur la tenue d’entraînement. |
| Osh’veli · `crew-star-watch` | `dock-officer/13.png` · `conseil-v1.webp` | L’optique bleutée et la carte stellaire apparaissent ensemble dans le portrait du navigateur. |
| Korr’dhak · `crew-iron-claw` | `forge-master/05.png` · `armurerie-v1.webp` | Ses deux gantelets articulés tiennent une plaque d’armure incurvée par les bords. |
| Nha’serk · `crew-black-suture` | `healer/07.png` · `soins-v1.webp` | Le medicomp ouvert contient une ampoule. Ses fioles turquoise et la suture sur son épaule restent visibles. |
| Thar’zek · `crew-threshold-guard` | `guard/10.png` · `hangar-v1.webp` | Le garde tient sa hampe au seuil. Les plaques articulées du plastron et des épaulières laissent libres le cou et la main. |

Les têtes de tournage de *Predator* montrent le front, l’implantation des appendices et l’articulation du visage découvert. Richard Landon, qui a construit la tête mécanique, décrit les deux paires de mandibules. Les portraits replient ces mandibules autour de la bouche pour montrer les membres du clan en conversation. Leurs couleurs, leurs vêtements et leur expression au poste appartiennent au jeu. [Photographies de Stan Winston Studio](https://www.stanwinstonschool.com/blog/predator-30th-anniversary-behind-the-scenes) · [Entretien avec Richard Landon](https://www.conancompletist.com/eatersofthedead/interviews/landon.htm)

Chaque nouveau PNG est cadré depuis l’illustration à haute résolution, puis exporté en WebP sans perte. La comparaison des pixels décodés porte sur les deux fichiers de 384 × 464 px. Les dialogues affichent les portraits à 96 × 116 px sur grand écran et à 68 × 82 px sur mobile. [Planche des dix-huit interlocuteurs](../../../docs/art/v200/portraits.jpg)

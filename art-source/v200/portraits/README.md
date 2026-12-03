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

## Dessins d’origine et fiches de costume des treize nouvelles illustrations

Les treize nouveaux bustes ont été illustrés en prenant les anciens portraits comme références. Les tableaux conservent la provenance de ces modèles et les éléments repris dans les fiches de costume. Les PNG de production et les WebP en jeu restituent les mêmes pixels en 384 × 464.

Les chemins V84 du tableau sont relatifs à `public/game/homeworld/v84/npcs/`. Les deux rôles d’histoire utilisent `public/game/homeworld/v72/civilian-roles-atlas.png`. La cité attribue les dessins des acteurs via `homeworldNpcVariantV84` et conserve les cellules d’histoire de `homeworldCivilianArtV72`. Les huit bustes de la cité partagent le décor recadré et assombri de `public/game/assets/v37/tribes/v2/interieur-lava-v2--6347615fe9b4cc70.webp`.

| Identifiant | Dessin affiché dans la cité | Détails demandés dans la fiche V200 |
|---|---|---|
| `dock-officer` | `dock-officer/15.png` | Visière étroite et câbles du harnais |
| `undercity-witness` | `witness/20.png` | Masque usé et lanières. Le dessin porte une cape bleu-gris |
| `trophy-herald` | `herald/14.png` | Masque à crête et colliers de crânes |
| `terrace-instructor` | Atlas V72, cellule 6, rectangle (768, 512, 384, 512) | Balafres du masque et ornements d’os gravé. Le visage de l’instructeur est découvert |
| `clan-healer` | `healer/20.png` | Masque bas, medicomp et plumes noires |
| `arena-steward` | `arena-steward/17.png` | Masque lourd, épaulières massives et dents de bête |
| `rite-keeper` | `rite-keeper/03.png` | Masque cornu et ornements d’os et de cendre |
| `hunt-king` | Atlas V72, cellule 0, rectangle (0, 0, 384, 512) | Masque couronné et crânes de reines. Le dessin conserve le manteau cérémoniel et sa garniture d’os |

Le navire utilise les identités stables de `clanShipCrewArtIdentity`, leurs rôles de `app/game/clanShipCrew.ts` et le résolveur V84. Les décors d’équipage proviennent de `public/game/clan-ship/interiors/`.

| Identifiant | Dessin V84 | Décor | Détails demandés dans la fiche V202 |
|---|---|---|---|
| `crew-ash-scar` | `instructor/01.png` | `entrainement-v1.webp` | Masque balafré et patine de cendre de Dhar’sek |
| `crew-star-watch` | `dock-officer/13.png` | `conseil-v1.webp` | Lentilles bleutées et cartes stellaires d’Osh’veli |
| `crew-iron-claw` | `forge-master/05.png` | `armurerie-v1.webp` | Gantelets massifs de Korr’dhak |
| `crew-black-suture` | `healer/07.png` | `soins-v1.webp` | Medicomp et sutures de Nha’serk |
| `crew-threshold-guard` | `guard/10.png` | `hangar-v1.webp` | Armure lourde de sas de Thar’zek |

Les [portraits en jeu](../../../docs/art/v200/portraits.jpg) permettent de comparer les costumes. L’instructeur garde le visage découvert et porte son masque balafré à l’épaule. La soigneuse garde le visage visible au-dessus du masque abaissé.

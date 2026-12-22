# SPEE — Piège, capteur et leurre (22/12/2026)

Écart de la bible SPEE traité : « Capteur et piège posés ». Règle appliquée : fidélité 1:1 dès qu'un modèle officiel existe.

## Références
| Objet | Modèle officiel | Ce qui en est repris |
|---|---|---|
| Piège | *Bear Trap*, Predator: Hunting Grounds | Plaque octogonale en laiton usé, disque percé, couronne d'acier à crans ; cercle rouge au sol ; trois par chasse ; peu de dégâts, capture, alerte |
| Capteur | *Motion Detector*, Predator: Hunting Grounds | Quatre pétales en pointe autour d'un cœur cannelé, fentes rouges ; champ de détection, alerte et marquage |
| Leurre | *Audio Decoy*, Predator: Hunting Grounds | Boîtier sombre à dos rond, panneau de glyphes rouges, plaques en croissant. Il remplace le trépied inventé du lot précédent |

Source consultée : fiches et images d'Alien vs. Predator Wiki (avp.fandom.com), pour étude seulement ; aucune n'est dans le dépôt.
**Interprétation** : la référence ne montre le piège qu'au repos. Les mâchoires qui se dressent à la fermeture sont une création.

## Commandes
| Clavier | Manette | Téléphone | Effet |
|---|---|---|---|
| `4` | LS + B | Piège | Lancer ; à portée de main, reprendre |
| `5` | LS + RB | Capteur | Lancer ; à portée de main, reprendre |

La hauteur du regard règle la distance, au minimum 3,2 m. Le leurre suit désormais la même règle.

## Règles
- **Piège** : armé après 2 s. Il ne prend que les prédateurs adultes et valides ; jeunes, mères, bêtes affaiblies et troupeaux passent dessus.
  Il blesse de 8 points sans jamais tuer, et retient 7,5 à 10,5 s. Chaque blessure abrège la prise.
- **Honneur** : tuer une bête encore prise compte comme une prise ordinaire, ni duel ni approche invisible.
- **Capteur** : champ de 42 m. Il marque ce qui bouge et ignore l'immobile.
- **Leurre et piège** : le leurre attire la bête jusque dans le cercle.
- **Récupération** : un piège refermé se reprend à la main. Tout revient à la ceinture en quittant le monde ou à plus de 420 m.
- Colosses, plantes et gardes des cités ignorent les pièges. Rien de nouveau dans la sauvegarde.

Réglages : `data/exoGadgets.json`. Règles : `exoGadgets.ts`, `exoHunt.ts`. Modèles : `ExoGadgetView.ts`.

## Vérifications
- `tests/spee-exo-gadgets.test.mjs` : 12 tests, dont le même déroulé à 30 et 144 images par seconde.
- Scènes navigateur `pieges`, `prise`, `piegestactile` (390 × 844 et 844 × 390, aucun chevauchement).
- Captures : `production/qa/evidence/spee-pieges-20261222/`.

## Limites
- L'équilibrage n'a été joué par personne. Les sons sont synthétisés et n'ont pas été écoutés.
- Aucune mesure sur une vraie carte graphique ni sur un téléphone réel.

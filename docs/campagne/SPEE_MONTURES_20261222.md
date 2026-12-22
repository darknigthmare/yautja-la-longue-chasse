# SPEE : apprivoiser et monter (22 décembre 2026)

Demande : « fait l apprivoisement de monture et le montage de monture », avec la règle de fidélité 1:1 à la franchise quand une référence existe.

## Référence

La seule monture de bataille montrée dans la franchise est le cheval de guerre de la statue « Predator on Horse » (Sideshow). Il sert aux conflits entre clans, pas à la Chasse. Relevé sur les images officielles, étudiées hors dépôt :

| Trait de la statue | Dans le jeu |
|---|---|
| Corps écorché rouge sang, faisceaux séparés de noir | Muscles sculptés par membre, stries en relief et en teinte |
| Encolure longue, presque droite, cordes devant, plaques d'os derrière | Deux segments, trois cordes saillantes, crête osseuse |
| Tête : dôme noir lisse sans yeux, posé à plat, qui déborde vers l'arrière | Même forme, brillante |
| Dents carrées à nu, or et os, sur tout le devant | Trois rangs courbes, et un rang sur la mâchoire |
| Trèfle de cuivre ciselé à la joue, éventail nervuré sous le menton | Présents dès que la bête est dressée |
| Corde tressée de la joue à la selle | Suit l'encolure et la main du cavalier |
| Bronze : feuille d'épaule, bandes aux antérieurs, écailles et plaque cloutée de croupe | Barde complète |
| Selle à arçons de bois, étriers en griffe de cuivre, queue tressée | Présents |

Un destrier sauvage n'a ni barde, ni corde, ni cuivre. Le texte du jeu ne cite aucun nom de la franchise.

## Règles

1. **Approcher.** Des destriers vivent sur environ la moitié des mondes. Marcher, sans voile ni bruit, puis tenir **E** immobile à portée de main tendue (bouton à maintenir sur téléphone) : la confiance monte. Courir, tirer ou se voiler la fait perdre, et il s'enfuit.
2. **Sauter sur son dos.** À partir de 30 % de confiance, **E** au contact. Une bête du catalogue peut aussi être montée : adulte, sans petit, d'un gabarit porteur, surprise ou prise au piège.
3. **Tenir bon.** Elle s'écarte à gauche, à droite ou se cabre : se pencher à l'opposé calme la bête, se tromper coûte la prise. **E** maintenu serre la prise mais ralentit le calme. Sans prise, le chasseur tombe et la bête reprend sa place.
4. **Monter.** Pas, trot, galop (Maj), avec élan, rayon de virage et souffle. Le bond (Espace, N) part du dos de la monture. Le galop alourdit les lames, et le poitrail bouscule ce qu'il heurte.
5. **Vivre avec.** **U** fait venir ou attendre, dans la limite de sa portée d'ouïe. Le lien grandit avec la distance et le partage des prises. La monture encaisse 55 % des coups portés à son cavalier. À terre, elle se relève seule ou avec une trousse (**H**). Elle ne meurt pas.
6. **Écurie.** Six montures au plus, page « Montures » du carnet : lien, santé, galop, chemin, lieu, choix de celle qui accompagne. Celle qui est près de la navette monte à bord.

## Où c'est écrit

- `data/exoMounts.json` : toutes les valeurs. `exoMounts.ts` : règles pures. `exoMountSession.ts` : déroulé, sauvegarde séparée `spee.exo.montures`.
- `ExoSteedModel.ts` : destrier articulé, allures avec sabots posés au sol. `ExoMountView.ts` : cavalier en selle, bêtes du catalogue sellées. `ExoMountHud.tsx` : affichage et écurie. `exoMountSounds.ts` : sabots, hennissement, sifflet.

Un registre illisible ou plus récent est conservé tel quel et n'est jamais écrasé.

## Limites

- L'équilibrage n'a pas été joué longuement ; les valeurs sont des choix de jeu.
- Les sons sont synthétisés et n'ont pas été écoutés.
- Le voile rend le destrier translucide avec son cavalier, mais pas une bête du catalogue.
- Pas de combat monté contre un autre cavalier, ni de montures volantes ou nageuses.
- La monture traverse les troncs, comme le chasseur.

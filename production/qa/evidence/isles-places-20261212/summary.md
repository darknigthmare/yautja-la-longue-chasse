# Objets par type de lieu — 12 décembre 2026

Story : ISLES-PLACES-20261212. Captures prises avec `node scripts/perf-isles-archipelago-v1.mjs --review --sites … [--shift dx,dz]`
(Chromium sans écran, WebGL logiciel, 1280 × 720, midi, interface masquée).

| Fichier | Lieu | Ce qu'on y voit |
|---|---|---|
| `town-maple-hollow-2.4.png` | Maple Hollow (2.4), rue au sud-est du repère | trottoirs clairs, chaussée grise, feux aux angles, lampadaires, bancs, abribus, arbre de rue, borne à incendie, voiture |
| `school-2.5.png` | École (2.5) | cars scolaires, jeux, but, bancs, poubelles, abribus, lampadaires, voiture |
| `farm-2.7.png` | Ferme (2.7) | tracteurs, abreuvoirs, charrettes, tas de bois, botte de foin, épouvantail, clôture |
| `warehouses-5.1.png` | Entrepôts (5.1) | camion, chariot élévateur |
| `northwick-13.1.png` | Northwick (13.1) | pick-up, fourgon, un petit engin bleu (non identifié à l'image) |

## Vérifié

- Tests : `tests/isles-places-v1.test.mjs` 7/7, `tests/isles-archipelago-world-v1.test.mjs` 23/23, `tests/isles-render-resources-v270.test.mjs` 18/18 ;
  tous les `tests/isles-*.mjs` passent, sauf trois fichiers qui lisent des sources absentes de cette extraction partielle.
- Navigateur : les cinq lieux ci-dessus, vus un par un.

## Non vérifié

- Calder Midtown (4.3) et Downtown (4.6) : les tours cachent la rue dans la vue de dessus ; les trottoirs, passages et feux y sont
  couverts par les tests, pas par une capture lisible.
- Les passages piétons ne sont pas visibles sur la capture de Maple Hollow (hors cadre ou cachés par les toits).
- Les 43 autres types de lieux (port, marina, aéroport, mine, zoo…) n'ont pas été regardés un par un.
- Aucune mesure de performance après ce lot.

## Défauts vus et laissés

- En ville, la vue de dessus est presque toute occupée par les toits : la rue se lit mal.
- Les ombres des immeubles assombrissent la chaussée au point de la confondre avec l'asphalte.

## Seconde passe : 17 espèces et 18 métiers (même jour)

- Tests : tous les `tests/isles-*.mjs` passent, sauf les trois fichiers absents de cette extraction.
- Navigateur : le jeu charge avec les nouvelles données à Harvest Flats (2.7) et à l'autel de Verdant (9.1), sans erreur de page.
- **Non vu à l'écran** : aucune des 17 espèces ni aucun des 18 métiers n'a été identifié sur une capture. La recette a cherché
  une vache et un gnou près de ces deux lieux et n'en a trouvé aucun.

## Troisième passe : places pavées (foire, port, quai, parking)

Avant, le sol pavé d'une foire ou d'un port était traité comme une rue : seuls quelques véhicules y étaient posés
(la foire 6.3 ne montrait qu'un fourgon). Une tuile de route sans marque dans un lieu est maintenant sa place pavée
et reçoit les objets du lieu.

| Fichier | Lieu | Ce qu'on y voit |
|---|---|---|
| `fair-6.3.png` | Fête foraine (6.3) | étals, tentes, kiosque, parasol, mât et drapeau, bancs, poubelles, lampadaires |
| `port-5.2.png` | Port (5.2) | camions, conteneurs, touret de câble, chariot élévateur, piles de caisses |
| `beach-4.13.png` | Plage (4.13) | parasol, transats, cabines, bancs, poubelles, lampadaires, voiture, palmiers |

Défaut vu et laissé : la cour du centre commercial (6.1) reste vide sur la capture ; l'aéroport (4.16), la marina (4.12),
l'église (7.3) et le ranch (14.3) ont été capturés mais pas regardés.

## Quatrième passe : espacement des objets

Vu à l'aéroport (4.16) et au ranch (14.3) : un car posé sur une voiture et deux fourgons, une charrette dans une voiture
(un objet par tuile de 2 m, mais un car fait 10 m). Règle ajoutée dans `islesPropsV1.ts` : jamais deux objets tirés sur
des tuiles voisines, rien à moins de deux tuiles d'un objet long (car, camion, conteneur, barque…).

| Fichier | Ce qu'on y voit |
|---|---|
| `airport-4.16-spaced.png` | même cadrage après la règle : plus aucun chevauchement ; moins d'objets qu'avant |
| `ranch-14.3-spaced.png` | même cadrage après la règle : plus aucun chevauchement |

Test : `tests/isles-places-v1.test.mjs`, « two drawn props never stand on neighbouring tiles » (cinq lieux).
Les captures des passes précédentes datent d'avant cette règle : les lieux y sont un peu plus chargés qu'ils ne le sont maintenant.
Lampadaires et feux gardent leur pas fixe et peuvent encore toucher un objet voisin (non corrigé).

## Cinquième passe : règles de pose tirées de la vie réelle

Chaque objet est tourné d'après ce qui l'entoure (`islesPropFacingV1`, données `props.facing` de `islesLivingWorldV1.json`) :

| Objet | Règle |
|---|---|
| Voitures, fourgons, cars, motos, vélos | garés contre un trottoir seulement, parallèles à la rue, trottoir à leur droite ; jamais dans un carrefour, une voie du milieu ou sur une route qui traverse |
| Abribus, bancs, boîtes aux lettres, kiosques, étals, bornes | face à la chaussée (l'abribus s'ouvre sur la rue, le banc la regarde) |
| Lampadaires, abribus, bornes incendie, arbres de rue, panneaux, potelets, poubelles | sur la tuile de trottoir côté chaussée, pas contre les murs |
| Feux et panneaux | un par coin de carrefour, tourné vers les conducteurs qui arrivent sur la voie voisine |
| Lampadaires d'une route hors grille | une seule ligne, d'un seul côté, sur la première tuile hors chaussée, à pas régulier |
| Transats, barques, canoës | face à l'eau la plus proche |
| Tombes, panneaux solaires | tous dans le même sens |
| Clôtures, haies, barrières, sacs de sable | le long de la route |
| Loin d'une rue : bancs, étals, kiosques | dos au mur voisin (à deux tuiles au plus) |
| Loin d'une rue : bennes, conteneurs, clôtures | le long du mur voisin |

Les avenues de Calder ont maintenant trottoirs, passages piétons et coins à leur propre bord.

| Fichier | Ce qu'on y voit |
|---|---|
| `school-2.5-rules.png` | lycée (2.5) : plus de lampadaires en double le long des chemins ; car et voiture le long de la route |
| `maple-hollow-2.4-rules.png` | Maple Hollow (2.4) : feux aux coins, lampadaires et borne au bord du trottoir, banc sur le trottoir |
| `beach-4.13-rules.png` | plage (4.13) après les règles |

Tests : `tests/isles-places-v1.test.mjs`, sept tests de pose (15 au total, tous verts).
Non vérifié à l'image : le sens exact de l'ouverture des abribus et des feux (trop petits sur ces cadrages), les
passages piétons, les rues de Calder (cachées par les tours). Sur une route oblique, un lampadaire sur deux peut manquer.
La règle du mur n'a pas été vue à l'image (test seulement).

## Sixième passe : silhouettes propres aux équidés et aux bovins

Zèbres et poneys étaient dessinés avec le modèle du cerf (bois sur la tête), vaches et gnous avec celui du buffle.
Deux silhouettes en volumes simples les remplacent (`buildCreature`, formes `horse` et `cattle`) : le zèbre a ses rayures,
le poney sa crinière, la vache ses taches et de courtes cornes, le gnou des cornes courbes. Le renne garde le modèle à bois,
qui convient à l'espèce.

| Fichier | Ce qu'on y voit |
|---|---|
| `zebre-14.1-silhouette.png` | savane de Tallgrass (14.1) : zèbres rayés, sans bois |
| `vache-7.1-silhouette.png` | lande de Highland Isle (7.1) : vaches brunes, blanche et noire, avec leurs taches |

Le gnou a été vu au lodge (14.2) : silhouette lisible, mais le troupeau traverse le camp entre voitures et tente (défaut d’habitat, à corriger). Le poney n’a pas été relu.

## Septième passe : la faune sauvage loin des lieux habités

Vu au lodge (14.2) : un troupeau de gnous entre les voitures et la tente. Règle ajoutée (`islesFaunaV1.ts`,
`wildSiteMeters` = 110 m) : un groupe sauvage ne démarre pas à moins de 110 m d'un lieu nommé où des gens vivent ou
travaillent. Oiseaux, nuisibles, animaux dressés et bétail ne sont pas concernés. Test : `tests/isles-fauna-v1.test.mjs`,
« the wild keeps its distance from the places of people » (Tallgrass et Hollowpine). Pas encore revu à l'image ; un
troupeau peut encore s'approcher d'un lieu en broutant ou en migrant.

## Huitième passe : îlots de Calder découpés en parcelles

Repères réels retenus (connaissance générale des villes en grille, pas de relevé cartographique fait ici) : 80 à 100 m
entre axes de rues, chaussée de 10 à 12 m, avenue de 16 à 18 m, trottoirs de 4 m, immeubles mitoyens de hauteurs
différentes, ruelle de service entre deux rangs de parcelles. La grille avait déjà ces largeurs (îlot de 92 m, rue de
10–12 m, avenue de 16–18 m, trottoir de 4 m) ; l'îlot, lui, était un seul bloc en deux hauteurs. Il compte maintenant
deux rangs de trois parcelles, chacune à sa hauteur, et six îlots sur dix ont une ruelle de service d'une tuile.

| Fichier | Ce qu'on y voit |
|---|---|
| `calder-4.3-lots.png` | Midtown (4.3) vu des toits : plusieurs niveaux de toits dans un même îlot |

Non vu à l'image : les ruelles (cachées par les tours). Le test de foule de Midtown dépendait d'un tirage : il vérifie
maintenant que la majorité de six tirages atteint le niveau d'alerte 2.

## Neuvième passe — revue complète des types de lieux, portes, parc, étangs

Revue demandée par le propriétaire : une capture par type de lieu présent sur la carte (46 types), lues une à une.

Ce qui se lisait bien : mur de quarantaine, camp ARGOS, Grayhaven, village, scierie, tour de guet, école, ferme,
géothermie, lac, banlieue, marina, plage, chantier, aéroport, aérodrome et son avion, zoo, parc aquatique, croft, église
(tombes alignées), camp, fouilles, village sur pilotis, station polaire, lodge, ranch.

Défauts relevés et suite donnée :

| Défaut vu | Suite |
|---|---|
| Aucun bâtiment n'avait de porte | Corrigé : `islesDoorsV1.ts` |
| Parc 4.4 : étendue plate et terne, presque vide | Corrigé : nouveau plan du parc ; l'étendue terne était son étang, dessiné comme un sol |
| Voitures sur les pelouses du parc, voiture dans l'amphithéâtre 11.4 | Corrigé : lieux fermés à la circulation (`closedPlaces`) |
| Circuit 4.14, parking 6.6, centre commercial 6.1, observatoire 3.4, manoir 8.1 : seulement des toits | Défaut de cadrage : le repère du lieu est au milieu du bâtiment principal. À recapturer à côté |
| Port 5.2 et foire 6.3 vides en leur centre | Le centre est une allée ; à recapturer à côté avant de conclure |
| Motel 1S.2 sans bâtiment visible au centre, mine 1S.4 pauvre | Reste à faire |

Règles posées, tirées de la vie réelle :

- Porte : au niveau du sol, sur un trottoir, une cour ou une ruelle, jamais sur la chaussée ni sur un passage piéton.
  Une porte par tronçon de 7 tuiles de façade (14 m), réparties régulièrement ; un mur court a sa porte au milieu.
  Un bâtiment sans sol pavé à son pied ouvre au sud. Il faut 2,6 m de mur pour loger la porte.
- Parc : promenade circulaire et boucle intérieure, deux allées bordées d'arbres tous les 10 m qui se croisent à un
  kiosque, étang à l'écart des axes avec roseaux, berge de sable et sentier, jardin de haies, aire de jeux sur sable,
  pelouses ouvertes entre des bosquets, ceinture boisée au-delà de la promenade pour la transition avec les alentours.
- Eau dormante au-dessus du niveau de la mer (étang, bassin, marais) : une nappe de la même eau que la mer.
- Parc, église, amphithéâtre, pyramide : fermés à la circulation, aucun véhicule de l'île n'y est posé.

| Fichier | Ce qu'on y voit |
|---|---|
| `maple-hollow-2.4-doors.png` | Maple Hollow : portes sombres à cadre clair au pied des façades, côté trottoir |
| `park-4.4-allee.png` | Commons Park : allée bordée d'arbres, bancs, poubelles, statue, jeux, tables ; plus de voitures |
| `park-4.4-pond.png` | Commons Park : étang en eau, berge de sable, roseaux, sentier |

Non vu à l'image : le kiosque, le jardin de haies, la ceinture boisée ; les portes des ruelles de Calder ; les étangs
de la géothermie et du zoo avec leur nouvelle nappe. Les repères restent tirés de la connaissance générale des parcs
et des rues, sans relevé sur une carte en ligne.

### Recapture en vue large des lieux mal cadrés (80 m au sud du repère, un lieu par lancement)

| Lieu | Lecture |
|---|---|
| Port 5.2 (`port-5.2-wide.png`) | Piles de conteneurs, chariot, véhicules : se lit bien, pas de défaut |
| Foire 6.3 (`fair-6.3-wide.png`) | Stands, parasols, kiosques, bâtiments avec leurs portes : se lit bien |
| Centre commercial 6.1 (`mall-6.1-wide.png`), parking 6.6 | Bords de toits en escalier : le lieu est tourné par rapport à la grille de tuiles. Défaut réel, non corrigé |
| Circuit 4.14 | La vue tombe dans le dôme de l'arène, fait de gradins de 3 m ; la piste n'a pas été vue |
| Mine 1S.4 | À 80 m du repère : désert et épaves ; le carreau et la fosse n'ont pas été vus |

La recette de capture gagne `--zoom N` (N appuis sur la touche de zoom). Avec `--shift`, plusieurs lieux dans un même
lancement restent sur le deuxième lieu : cause non trouvée, contournée par un lancement par lieu.

## Dixième passe — circulation : on roule à droite

Les bus, cars et camions suivaient le milieu de leur route. Ils roulent maintenant à 1,75 m à droite de l'axe (une
demi-voie de 3,5 m) et s'arrêtent le long de ce bord ; deux véhicules qui se croisent passent chacun de leur côté.
L'horaire reste calculé sur l'axe de la route : arrêts, vitesses et accélérations sont inchangés. Trains, bateaux,
avions et câbles restent sur leur ligne.

Vérifié par test (`tests/isles-transport-v1.test.mjs`, 18 tests). Non vu à l'image : aucun bus n'a été capturé.
Piétons : personne ne démarre sur la chaussée, et une promenade ne traverse plus la circulation (un but de l'autre
côté de la chaussée est écarté ; quatre essais, sinon la personne attend). Mesuré sur une minute calme à Midtown :
96 relevés sur la chaussée sur 19 162 (0,5 %) ; avant la règle, des gens démarraient au milieu de la rue. Les passages
piétons restent ouverts aux piétons, mais rien ne les y conduit encore.

Reste à faire pour la circulation : arrêt des véhicules aux feux et aux passages piétons, traversée des piétons aux
passages. Non vu à l'image.

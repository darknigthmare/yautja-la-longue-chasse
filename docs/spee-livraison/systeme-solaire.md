# SPEE · Système solaire

Le module `app/game/spee/solar.ts` calcule à la demande les positions du Soleil, des huit planètes, de Cérès, Pluton, Hauméa, Makémaké et Éris, et de 21 satellites. Tous les calculs fonctionnent hors ligne dans le navigateur. Les coordonnées du registre historique `galaxyRegistry.ts` et les périodes de `systems/planetaryOrbitV1.ts` servent aux cartes de campagne. SPEE conserve ces données et utilise un référentiel astronomique indépendant, conformément à [SPEE V2.8](../spee/SPEE_Systemes_Stellaires_V28.md).

## Lire les valeurs

- Le repère héliocentrique est l’écliptique J2000. L’axe X pointe vers l’équinoxe de référence et Z vers le nord écliptique. Les vecteurs sont en mètres. Une unité astronomique vaut exactement 149 597 870 700 m.
- Le jour julien 2 451 545 correspond au 1er janvier 2000 à midi. Le jeu convertit la date UTC et traite ce jour comme une date dynamique approximative. Les corrections UTC–TT–TDB, l’aberration et le temps de propagation de l’image sont omis.
- La fiche donne le rayon moyen en mètres, la masse en kilogrammes et la gravité sphérique GM/R² en m/s². Elle omet la force centrifuge, l’aplatissement et les anomalies locales. Le rayon moyen terrestre concerne la vue solaire. Le globe terrestre garde son ellipsoïde WGS84.
- La distance du catalogue est le demi-grand axe autour du parent. La distance entre deux astres est la norme du vecteur qui joint leurs centres à la date choisie. L’inclinaison orbitale est mesurée sur l’écliptique. L’obliquité et les inclinaisons sont en degrés, les rotations du rendu en radians et les périodes de rotation sidérale en heures signées.
- La position se calcule directement à la date demandée. Les courbes fermées figent le parent à cette date. La courbe lunaire suit un mois sidéral et rejoint le point de départ. Le Soleil est le centre du repère et ne possède pas de courbe.

## Modèles et sources

| Corps | Calcul | Portée |
| --- | --- | --- |
| Huit planètes et Pluton | [JPL, Approximate Positions of the Planets, table 1](https://ssd.jpl.nasa.gov/planets/approx_pos.html), éléments à J2000 et variations par siècle. Résolution de Kepler par Newton, dix itérations au maximum. | Domaine nominal de 1800 à 2050. Au-delà, les valeurs sont des extrapolations. |
| Terre et Pluton | Le mouvement héliocentrique de chaque paire est celui du barycentre. Le vecteur relatif du compagnon, pondéré par le rapport de masse, restitue la position du corps principal. | La Lune et Charon sont comptés une seule fois. |
| Lune | Principaux termes périodiques de longitude, latitude et distance de Jean Meeus, *Astronomical Algorithms*, chapitre 47. Précession approchée de la longitude vers J2000. | Les petites perturbations et la libration ne sont pas modélisées. |
| Cérès, Hauméa, Makémaké et Éris | Éléments de petits corps publiés dans [Stellarium, ssystem_minor.ini](https://github.com/Stellarium/stellarium/blob/55b329e3fe6174dd5563e89c96b51e32c191a127/data/ssystem_minor.ini). Époque JD 2 461 000,5 pour Cérès et 2 460 600,5 pour les trois autres. | Ellipses képlériennes fixes. La précision se dégrade loin de l’époque de référence. |
| Vingt autres satellites | Orientation moyenne et rotation selon les constantes de pôles et méridiens IAU reprises dans [Stellarium, ssystem_major.ini](https://github.com/Stellarium/stellarium/blob/55b329e3fe6174dd5563e89c96b51e32c191a127/data/ssystem_major.ini). Le plan orbital est approché par le plan équatorial du satellite synchrone. | Phase approchée par le méridien tourné vers le parent, péricentre conventionnel, sans perturbations mutuelles. Ces phases servent au rendu. |

Les dimensions et masses utilisent les ordres de grandeur des [paramètres physiques des planètes](https://ssd.jpl.nasa.gov/planets/phys_par.html) et [des satellites](https://ssd.jpl.nasa.gov/sats/phys_par/). Les pôles des satellites synchrones sont supposés normaux à leur propre orbite. Le modèle sphérique d’Hauméa simplifie une forme très allongée. La masse de Makémaké est estimée. Un axe vertical conventionnel représente les orientations incertaines de Makémaké et d’Éris. Le méridien initial de ces deux corps et d’Hauméa est conventionnel. Aucune table astronomique externe n’est chargée en jeu.

## Transfert et visibilité

`transfer(from, to, jd)` calcule le délai lumineux à 299 792 458 m/s et cherche si une sphère intercepte le segment entre les deux centres. Une occultation partielle du disque, un observateur à la surface ou des anneaux demanderaient un autre calcul.

Entre deux orbites de même parent, le modèle de Hohmann donne une durée, la somme des deux variations de vitesse en m/s et l’énergie mécanique spécifique de l’ellipse en J/kg. Il suppose des orbites circulaires coplanaires et un départ bien phasé. Terre–Mars donne environ 259 jours et 5,6 km/s. Le délai avant la fenêtre de départ, la sortie du puits de gravité local, l’atterrissage et la consommation du véhicule sont exclus. Entre parents différents, par exemple de la Terre à la Lune, ces trois résultats sont indisponibles.

## Vérification reproductible

Exécuter `node tests/spee-solar.test.mjs`. Les six tests vérifient les unités et les périodes, les dates, les sens de rotation, les courbes, les barycentres, une occultation pendant l’éclipse lunaire du 14 mars 2025 et les ordres de grandeur du transfert Terre–Mars.

Les trente vecteurs témoins proviennent d’une source indépendante, [JPL DE421, archive de données 2008.1](https://pypi.org/project/de421/2008.1/), SHA-256 `a66faf7be328573d0028e45632ba614dd573cee88e3b6f099059149acc024df8`. Les coefficients numériques ont été lus en mémoire. Pour chaque série de N blocs, calculer `u = N × (JD − 2414992,5) / (2524624,5 − 2414992,5)`, sélectionner le bloc de rang `floor(u)` en base zéro et évaluer les polynômes de Tchebychev à `2 × frac(u) − 1`. Reconstituer la Terre depuis le barycentre en retranchant le vecteur lunaire divisé par `1 + EMRAT`. Soustraire la position du Soleil pour obtenir les vecteurs héliocentriques, conserver la Lune géocentrique, puis tourner de −23,439291111° autour de X et arrondir en kilomètres. Les grands systèmes planétaires et Pluton sont référencés par leurs barycentres DE421.

Écart spatial maximal observé sur les trois dates JD 2 451 545, 2 461 041,5 et 2 466 154,5, soit 2000, 2026 et 2040.

| Astre | Écart arrondi en km | Astre | Écart arrondi en km |
| --- | ---: | --- | ---: |
| Mercure | 1 988 | Jupiter | 1 149 749 |
| Vénus | 8 112 | Saturne | 3 848 252 |
| Terre | 4 522 | Uranus | 1 162 120 |
| Mars | 38 754 | Neptune | 1 239 539 |
| Lune | 152 | Pluton | 1 356 757 |

Ces mesures portent sur trois dates et dix corps. Les autres petits corps et satellites ont des contrôles de cohérence physique, sans comparaison indépendante de leur position. Les éphémérides sont destinées à l’exploration dans le jeu. Leur précision est insuffisante pour le guidage spatial réel.

# SPEE 12 · Piloter entre les mondes

Depuis la carte initiale, prends les commandes du **vaisseau-mère**. Le pilote choisit le point de sortie, peut quitter la trajectoire et décide ensuite de rentrer au hangar, de poursuivre le voyage ou de sortir en navette. Le vol interplanétaire ne lance aucune mission.

## Premier essai vers la Lune

1. Vérifie que le sélecteur indique **Lune**. Appuie sur **J**. Garde le manche au centre pour cette première traversée. À la date initiale du jeu, le saut dure environ quatre secondes et consomme 25 points sur 100.
2. À **100 km** de la surface lunaire, donne une brève impulsion avec **B**. Freine avec **X**. Regarde la vitesse diminuer avant de relancer le moteur.
3. Choisis **Terre** dans le sélecteur. Appuie sur **J**. À **408 km** d’altitude, **E** ramène le pilote du vaisseau-mère au hangar.

Pour expérimenter une interruption, appuie de nouveau sur **J** à mi-parcours. Tu restes à l’endroit atteint avec la vitesse conventionnelle que tu avais avant le saut. La charge engagée est dépensée. **X** interrompt aussi le saut et freine. Une sauvegarde en cours de traversée conserve le temps écoulé, les axes du vaisseau, la vitesse d’avant-saut et l’énergie restante.

## Sortir de l’axe

**K** ouvre le vol dans le repère du Système solaire. Les flèches et le glissement de la souris orientent la proue. Les touches de ponctuation `,` et `.` commandent le roulis. En vol conventionnel, utilise **ZQSD** ou **WASD** pour la poussée. Déplace-toi avec **Espace** ou **C** sur l’axe vertical du vaisseau. Une rotation seule conserve ton élan.

En hypersaut, la proue s’aligne une fois au départ sur la position prévue du corps à l’arrivée. Toute correction de cap modifie la trajectoire restante. Les commandes de translation latérale et verticale servent alors à dévier la proue par petites corrections. Si tu rates la sortie, le vaisseau reste dans l’espace. Regarde la direction et l’angle vertical de la cible, puis reprends le vol ou engage un autre saut.

Si la Terre, une planète ou une lune se trouve sur la route, le départ est refusé avant débit. Oriente la proue vers un secteur dégagé et utilise **B** pour changer de point de départ. Le sélecteur se verrouille le temps du saut. En navette, **H** repère le monde du vaisseau-mère quand il est loin. Le saut vers son orbite et l’approche du sas restent deux manœuvres distinctes.

## Anticiper la dépense

Les valeurs ci-dessous concernent le mode interplanétaire. L’impulsion locale obéit aux limites de vitesse de l’orbite.

| Paramètre | Vaisseau-mère | Navette |
|---|---:|---:|
| Poussée conventionnelle | 38 m/s² | 76 m/s² |
| Poussée avec Maj | 342 m/s² | 684 m/s² |
| Plafond de l’impulsion loin des corps | 47 000 km/s | 58 000 km/s |
| Dépense d’impulsion par seconde | 3,9 points | 4,6 points |
| Recharge passive par seconde hors impulsion et saut | 2,5 points | 2 points |
| Départ Terre–Lune à la date initiale | 25 points | 34 points |

À proximité d’un corps, le moteur réduit la vitesse visée selon l’altitude. Garde une marge pour freiner. Le coût et la durée du saut croissent avec la distance, avec un plafond de 94 points et 21 secondes. Ces vitesses et ces dépenses sont des choix de jeu.

Le **20 mars 2026 à 13 h UTC**, depuis **43,7° N, 7,42° E** à 408 km d’altitude, le vaisseau-mère dépense **66 points** pour atteindre **Éris**. Compte environ **19,6 s** jusqu’à la sortie à 90 km. Il reste environ 34 points. Le retour immédiat exige davantage de charge. En mode interplanétaire, coupe l’impulsion et surveille la réserve. Vérifie à nouveau la ligne de départ avant le saut.

## Ce qui est simulé

Le [moteur de vol](../../app/game/spee/voyage.ts) utilise les positions du [catalogue solaire](../../app/game/spee/solar.ts) à la date du pilote, en mètres dans le repère écliptique héliocentrique J2000. Une unité astronomique vaut 149 597 870 700 m. Les passages entre les repères conservent le mouvement du corps, la rotation du sol et la vitesse locale est, nord et verticale. En repère orbital, le roulis est limité à ±1,28 radian.

En vol conventionnel, la gravité des 35 corps du catalogue est intégrée par la méthode de Verlet avec vitesse, par pas de 0,1 seconde au maximum. Le freinage s’effectue par rapport au corps proche en rotation, puis par rapport au Soleil loin des mondes. Le moteur d’impulsion et l’hypersaut imposent leur propre mouvement. La position des astres suit les éphémérides approchées du jeu.

La garde vérifie le segment parcouru à chaque pas en tenant compte du déplacement de chaque corps. La Terre a une enveloppe WGS84. Les autres corps sont sphériques. La garde interplanétaire ne modélise ni les montagnes ni les anneaux. Une sortie nominale vise l’altitude d’approche de chacun des **30 mondes solides**. Autour du Soleil et des quatre géantes, la sortie se fait à 22 % du rayon au-dessus de la surface de référence. Ces cinq destinations restent accessibles au survol spatial.

## Reproduire les contrôles

- `node --experimental-strip-types --test tests/spee-voyage.test.mjs` contrôle les repères, les 35 sorties depuis une origine commune dégagée, le pilotage, l’énergie, l’interruption, la reprise et la garde. Le test de Déimos traverse son diamètre théorique en une fraction du pas de simulation.
- `node scripts/qa-spee-navigation.mjs out/spee/SPEE.html` pilote le fichier autonome hors ligne dans Chromium. Le script utilise uniquement les commandes visibles et le clavier. Il attend les changements affichés par l’interface et enregistre huit captures dans `work/spee-navigation`. Les variables `SPEE_QA_CHROMIUM_PATH` et `SPEE_QA_CAPTURE` permettent de changer le navigateur et le dossier.

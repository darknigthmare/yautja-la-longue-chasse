# SPEE — Faune V9 : fiches techniques 081–100
Hypothèses non validées. Dimensions m, masse kg, vitesse maximale sol/air/eau m/s, PV/endurance unités gameplay (intégrité/batterie pour automates). Charge totale kg inclut cavalier, selle, équipement et fret; 0 = aucune charge prévue. Photographies pour faune, journal de maintenance pour automates. Aucun trophée destructif proposé.

| ID | Nom | Longueur × hauteur | Envergure | Masse | Rig | Vitesses | PV/endurance ou intégrité/batterie | Son | Équipement | Charge |
|---|---|---|---|---|---|---|---|---|---|---|
| FAUNA-ORIG-081 | Kaaldran | 4.1 × 2.1 | — | 920 | quadruped | 12/0/0 | 360/95 | whistle | light saddle | 190 |
| FAUNA-ORIG-082 | Dromavar | 6 × 2.9 | — | 2600 | heavy quadruped | 4/0/0 | 700/85 | bellow | cargo harness | 500 |
| FAUNA-ORIG-083 | Khevranth | 5.1 × 2 | — | 1450 | armored amphibian | 6/0/5 | 510/85 | croak | amphibious saddle | 230 |
| FAUNA-ORIG-084 | Syrdran | 4.5 × 2.2 | — | 1150 | insulated quadruped | 7/0/0 | 430/90 | grunt | cold saddle | 210 |
| FAUNA-ORIG-085 | Hessav | 1.3 × 0.4 | 3.2 | 9 | four-wing glider | 2/15/0 | 45/75 | trill | none | 0 |
| FAUNA-ORIG-086 | Aevrak | 6.2 × 1.8 | 14 | 520 | large glider | 3/20/0 | 390/90 | call | flight harness | 190 |
| FAUNA-ORIG-087 | Aurilin | 2.4 × 1.2 | — | 18 | gas buoyant | 0/4/0 | 65/75 | hum | none | 0 |
| FAUNA-ORIG-088 | Ruvaar | 0.9 × 0.55 | 2 | 5 | avian | 2/14/0 | 35/70 | trill | light harness | 0 |
| FAUNA-ORIG-089 | Skarin | 1.5 × 0.7 | 2.8 | 12 | avian | 3/16/0 | 55/80 | whistle | none | 0 |
| FAUNA-ORIG-090 | Myrwing | 0.28 × 0.12 | 0.65 | 0.18 | winged insectoid | 0.4/5/0 | 10/40 | buzz | none | 0 |
| FAUNA-ORIG-091 | Orygale | 1.8 × 0.7 | 3.8 | 16 | marine avian | 2/17/2 | 65/80 | call | none | 0 |
| FAUNA-ORIG-092 | Kalwing | 2.1 × 0.8 | 4.6 | 22 | thermal glider | 2/19/0 | 80/85 | rasp | none | 0 |
| FAUNA-ORIG-093 | Ekrivar | 3.1 × 0.6 | — | 65 | segmented burrower | 2/0/0 | 90/65 | rustle | none | 0 |
| FAUNA-ORIG-094 | Nyssvek | 0.8 × 0.35 | — | 6 | arachnid | 3/0/0 | 40/65 | clicks | none | 0 |
| FAUNA-ORIG-095 | Nexovar | 1.9 × 1.4 | — | 70 | tripod | 5/0/0 | 110/75 | clicks | none | 0 |
| FAUNA-ORIG-096 | Saelith | 2.2 × 1.2 | — | 115 | quadruped | 4/0/0 | 120/70 | hum | none | 0 |
| FAUNA-ORIG-097 | Vyrmeka | 1.7 × 0.85 | — | 68 | augmented quadruped | 7/0/0 | 120/75 | growl | prosthetic-compatible harness | 5 |
| FAUNA-ORIG-098 | Zelprobe | 0.9 × 0.5 | — | 24 | robot quadruped | 4/0/0 | 75/80 | servo | sensor module | 3 |
| FAUNA-ORIG-099 | Dhaelkin | 1.4 × 0.75 | — | 48 | robot quadruped | 6/0/0 | 110/85 | servo | utility module | 6 |
| FAUNA-ORIG-100 | Myrshell | 1.8 × 0.8 | — | 72 | symbiotic quadruped | 3/0/0 | 100/65 | grunt | none | 0 |

## Technique
Transitions sol/eau/air, IK multi-appuis et cavalier, sockets, collision, portance et flottabilité selon atmosphère/gravité; aucune compatibilité Yautja garantie. Aevrak : vérifier charge et décollage, pas de vol illimité. Vyrmeka : prothèses compatibles, soins, pas de transformation forcée. Zelprobe/Dhaelkin : DeviceId, intégrité, batterie, maintenance et recharge, pas de faim/reproduction; distincts des citoyens synthétiques. Tests proposés : charge, transitions, panne, rappel, identité, reprise, LOD, CPU/GPU. 100 profils proposés, zéro validé. Aucun runtime, test exécuté, merge ou deploy.

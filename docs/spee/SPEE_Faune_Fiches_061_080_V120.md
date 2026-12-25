# SPEE — Faune V8 : fiches techniques 061–080
Hypothèses non validées. Dimensions m, masse kg, vitesse maximale sol/air/eau m/s, PV/endurance unités gameplay. Charge totale proposée kg = cavalier + équipement + fret; 0 = aucune charge prévue. Aucun trophée destructif pour ce lot de compagnons; photographie. Charge à valider selon gravité, morphologie et bien-être.

| ID | Nom | Longueur × hauteur | Envergure | Masse | Rig | Vitesses | PV/endurance | Voix | Équipement | Charge totale |
|---|---|---|---|---|---|---|---|---|---|---|
| FAUNA-ORIG-061 | Serilin | 0.45 × 0.24 | — | 3.2 | quadruped | 3/0/0 | 22/55 | trill | light harness | 0 |
| FAUNA-ORIG-062 | Elavik | 0.75 × 0.3 | — | 5 | climber | 4/0/0 | 30/65 | chirp | light harness | 0 |
| FAUNA-ORIG-063 | Orymel | 0.42 × 0.18 | — | 2.1 | amphibian | 1.5/0/2 | 18/50 | croak | aquatic harness | 0 |
| FAUNA-ORIG-064 | Nyssora | 0.38 × 0.22 | — | 1.8 | quadruped | 3/0/0 | 18/55 | hum | light harness | 0 |
| FAUNA-ORIG-065 | Kalymin | 0.65 × 0.2 | — | 4.5 | reptile | 2/0/0 | 28/60 | hiss | light harness | 0 |
| FAUNA-ORIG-066 | Oskiri | 0.55 × 0.32 | — | 6 | quadruped | 3/0/0 | 30/60 | bleat | light harness | 0 |
| FAUNA-ORIG-067 | Brannil | 0.6 × 0.28 | — | 7 | burrower | 2/0/0 | 35/65 | grunt | light harness | 0 |
| FAUNA-ORIG-068 | Vaeliri | 0.32 × 0.22 | 0.65 | 0.65 | avian | 1/9/0 | 12/55 | whistle | none | 0 |
| FAUNA-ORIG-069 | Korhound | 2.2 × 1.05 | — | 95 | hexapod | 11/0/0 | 145/90 | bark | tracking harness | 8 |
| FAUNA-ORIG-070 | Tavhound | 1.9 × 0.95 | — | 78 | quadruped | 8/0/0 | 135/90 | howl | cold weather harness | 6 |
| FAUNA-ORIG-071 | Mekhound | 2.1 × 1.1 | — | 68 | quadruped runner | 14/0/0 | 115/95 | bark | desert harness | 5 |
| FAUNA-ORIG-072 | Ysshound | 2.3 × 0.85 | — | 105 | amphibian | 6/0/5 | 155/85 | croak | amphibious harness | 6 |
| FAUNA-ORIG-073 | Veshound | 1.6 × 0.65 | — | 42 | quadruped | 5/0/0 | 85/80 | clicks | cave beacon harness | 3 |
| FAUNA-ORIG-074 | Arkhound | 2.8 × 1.4 | — | 230 | armored quadruped | 7/0/0 | 260/80 | growl | guard armor | 15 |
| FAUNA-ORIG-075 | Ulvhound | 1.8 × 0.85 | — | 55 | quadruped | 10/0/0 | 105/85 | whine | night tracking harness | 4 |
| FAUNA-ORIG-076 | Azhhound | 1.7 × 0.8 | — | 48 | quadruped | 9/0/0 | 95/85 | chirp | acoustic sensor harness | 4 |
| FAUNA-ORIG-077 | Vorradan | 5.2 × 2.5 | — | 1400 | armored hexapod | 7/0/0 | 520/90 | bellow | heavy saddle | 240 |
| FAUNA-ORIG-078 | Ammorak | 6.4 × 2.8 | — | 2400 | heavy hexapod | 4/0/0 | 680/85 | rumble | cargo harness | 480 |
| FAUNA-ORIG-079 | Ignivar | 4.4 × 2.1 | — | 1050 | thermal quadruped | 8/0/0 | 410/85 | roar | thermal saddle | 190 |
| FAUNA-ORIG-080 | Torshek | 4.8 × 2.2 | — | 1300 | articulated shell quadruped | 5/0/0 | 490/80 | clacks | shell-compatible saddle | 220 |

## Technique compagnons et montures
Identité AnimalId persistante, lien de confiance, besoins, repos, rappel et refus contextuel. Hounds : recherche et alerte selon sens et habitat; préserver chiens officiels 1:1. Montures : masse totale cavalier+équipement+fret, contrôle avant montée, IK cavalier, sockets selle, collision, transitions, fatigue, descente sûre. Aucun cavalier autorisé si charge dépasse profil; charge proposée ne garantit pas compatibilité Yautja. Chenil/écurie, embarquement et retour sans duplication. Tests proposés : charge limite, rappel, repos, blessure, habitat, reprise après éviction, animation, CPU/GPU. Aucun test exécuté. 80 profils proposés sur 100, aucun validé. Aucun runtime, merge ou deploy.

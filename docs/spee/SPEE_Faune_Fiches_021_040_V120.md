# SPEE — Faune V6 : fiches techniques 021–040
Hypothèses de conception non validées. Dimensions m, masse kg, vitesse maximale sol/air/eau m/s, PV/endurance unités gameplay. 0 = mode non prévu; — = envergure non applicable. Masse et flottabilité à vérifier selon gravité et atmosphère. Trophées soumis à protection et juridiction.

| ID | Nom | Longueur × hauteur | Envergure | Masse | Rig | Vitesses | PV/endurance | Voix | Trophée/relevé | Équipement |
|---|---|---|---|---|---|---|---|---|---|---|
| FAUNA-ORIG-021 | Nyssil | 0.18 × 0.08 | 0.42 | 0.09 | winged insectoid | 0.3/4/0 | 6/40 | buzz | photo | none |
| FAUNA-ORIG-022 | Saelor | 1.9 × 1.1 | — | 85 | quadruped | 4/0/0 | 95/70 | hum | shed skin | none |
| FAUNA-ORIG-023 | Syrak | 0.95 × 0.4 | — | 18 | burrower | 3/0/0 | 50/65 | chirp | photo | none |
| FAUNA-ORIG-024 | Nexil | 0.45 × 0.2 | — | 1.6 | insectoid | 2/0/0 | 22/55 | clicks | shed shell | none |
| FAUNA-ORIG-025 | Aurav | 7 × 3 | — | 180 | gas buoyant | 0/5/0 | 200/90 | low resonance | photo | none |
| FAUNA-ORIG-026 | Hessik | 4.5 × 1.1 | 9 | 180 | glider | 3/18/0 | 190/85 | whistle | photo | flight harness |
| FAUNA-ORIG-027 | Drevik | 2.4 × 0.85 | — | 95 | quadruped reptile | 6/0/0 | 125/70 | hiss | shed scale | none |
| FAUNA-ORIG-028 | Torgal | 2.8 × 1.3 | — | 240 | armored quadruped | 4/0/0 | 180/75 | grunt | shed plate | cargo harness |
| FAUNA-ORIG-029 | Mekril | 2.6 × 1.5 | — | 185 | quadruped runner | 15/0/0 | 145/95 | bark | photo | light saddle |
| FAUNA-ORIG-030 | Kalyor | 1.8 × 0.8 | — | 48 | quadruped | 7/0/0 | 75/70 | rasp | photo | none |
| FAUNA-ORIG-031 | Korravex | 4.1 × 1.8 | — | 320 | hexapod climber | 11/0/0 | 420/95 | roar | authorized claw | none |
| FAUNA-ORIG-032 | Vorrath | 5.2 × 2.4 | — | 1100 | armored quadruped | 9/0/0 | 650/80 | bellow | authorized plate | none |
| FAUNA-ORIG-033 | Draamok | 3.8 × 2.1 | — | 270 | digitigrade | 16/0/0 | 360/90 | growl | authorized tooth | none |
| FAUNA-ORIG-034 | Myrgath | 3.2 × 1.4 | — | 190 | quadruped | 7/0/0 | 280/75 | rasp | authorized sample | none |
| FAUNA-ORIG-035 | Zenthrok | 3.5 × 2.2 | — | 290 | four-arm climber | 8/0/0 | 390/85 | territorial call | photo | none |
| FAUNA-ORIG-036 | Ysskran | 5.6 × 1.8 | — | 680 | amphibian | 7/0/8 | 560/85 | low roar | authorized tooth | none |
| FAUNA-ORIG-037 | Arkhum | 24 × 12 | — | 68000 | octopod colossus | 3/0/0 | 4800/100 | infrasound-like rumble | shed plate | none |
| FAUNA-ORIG-038 | Ignarok | 19 × 7 | — | 42000 | quadruped colossus | 4/0/0 | 5200/90 | deep roar | shed thermal plate | none |
| FAUNA-ORIG-039 | Kaalmora | 28 × 16 | — | 76000 | quadruped colossus | 3/0/0 | 4500/100 | long call | photo | none |
| FAUNA-ORIG-040 | Duunakar | 32 × 5 | — | 58000 | segmented burrower colossus | 2/0/0 | 5000/90 | ground rumble | shed segment | none |

## Technique colosses et atmosphère
Colosses : collision segmentée, appuis IK, proxy distant, HLOD, streaming anticipé, audio spatial, vibrations et empreintes temporaires, budget animation par visibilité. PV non preuve de difficulté; pas de combat obligatoire. Aurav : flottabilité dépendante densité, gravité et volume à définir; Hessik : charge et portance à valider avant monture. Tests proposés : continuité sol/air/eau, collisions, éviction/reprise, protection, migration, GPU/CPU, absence de duplication. Aucun test exécuté. 40 profils proposés sur 100, aucun validé. Aucun runtime, merge ou deploy.

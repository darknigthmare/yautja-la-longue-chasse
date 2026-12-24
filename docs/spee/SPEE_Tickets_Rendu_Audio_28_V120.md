# SPEE V12 — Tickets rendu, audio, interface et performances 28
Suite phases 23–27. 38 tickets proposés, non exécutés. LIGHT/MATERIAL/STREAM/VFX sous RENDER, SFX sous AUDIO, UI/PERF sous QA pour suivi. P1 sauf intégrité et accessibilité bloquante P0. Référence main e20fdbfb740b69dffa328ccc69da496baacad08c. Fichiers repères à vérifier.

| Ticket | Dépendance principale | Fichiers ou référence | Travail | Acceptation |
|---|---|---|---|---|
| RENDER-001 | CORE-001 | VisibilityPass.ts, FrustumBatch.ts | Culling conservatif | Comparer rendu sans culling; occultant mobile, rebase, contexte perdu |
| RENDER-002 | RENDER-001 | ExoView.ts; #483 | LOD/HLOD et géométrie haute densité | Silhouette et budgets mesurés; prototype meshlets sans promesse Nanite native |
| RENDER-003 | RENDER-001 | PlanetShader.ts | Stabilité temporelle | Comparer AA spatial/temporel, ghosting et mouvement |
| RENDER-004 | RENDER-003 | ExoView.ts | Résolution dynamique | Hystérésis, HUD indépendant, temps GPU |
| LIGHT-001 | RENDER-001 | PlanetView.ts, ExoView.ts | Ombres PCF et alternatives | Comparer cascades/atlas paginé, fuites et coût; VSM-like expérimental |
| LIGHT-002 | LIGHT-001 | clanLight.ts | Éclairage indirect | Comparer probes et GI dynamique; fallback sans GI |
| LIGHT-003 | LIGHT-002 | ExoView.ts | Réflexions | Comparer cubemaps/SSR, hors écran et surfaces humides |
| LIGHT-004 | CLIMATE-002 | PlanetClouds.ts, ExoAtmosphere.ts | Volumétrie | Budget raymarch, stabilité et qualité adaptative |
| MATERIAL-001 | HUNTER-002 | clanLight.ts; #483 | Matières existantes | Diff six matières, ne pas refaire |
| MATERIAL-002 | MATERIAL-001 | yautjaBody.ts, yautjaArmour.ts | PBR peau/armures | Références Base, colorimétrie, roughness et normal |
| MATERIAL-003 | MATERIAL-001 | ExoCombatView.ts, solarMaterials.ts | Armes, proies et coques | Étendre matières seulement après comparaison #483 |
| MATERIAL-004 | MATERIAL-002 | Base | Textures UHD officielles | Provenance, droits, mipmaps, revue humaine |
| STREAM-001 | TERRAIN-002 | solarMaterials.ts, PlanetMaps.ts | Propriété et durée de vie textures | 100 transitions, chargements tardifs, pas double dispose |
| STREAM-002 | STREAM-001 | solarMaterials.ts | Budget mémoire en octets | Mesurer pic et éviction; ne pas assimiler cache 5 à plafond |
| STREAM-003 | STREAM-002 | chargeurs à localiser | Compression et mipmaps | Comparer KTX2/Basis et fallback, qualité visuelle |
| STREAM-004 | STREAM-002 | PlanetTerrain.ts | Priorités et annulation streaming | Téléportation, réseau lent, files bornées |
| VFX-001 | COMBAT-004 | ExoCombatView.ts, ExoMonsterFx.ts | Pools et effets de contact | Synchronisation règles/rendu, budget et nettoyage |
| VFX-002 | VISION-002 | PR #478; ExoCombatView.ts | Voile et perturbations | Comparer réfraction existante, armes et eau |
| VFX-003 | CLIMATE-002 | ExoStormVeil.ts, ExoAtmosphere.ts | Effets environnementaux | Visibilité, flash réduit, particules bornées |
| VFX-004 | OCEAN-002 | planetOcean.ts | Caustiques et écume | Comparer rendu analytique/FFT, fallback |
| AUDIO-001 | QA-003 | AudioScene.ts, systems/sceneAudio.ts | Cycle de vie audio | Unlock, pause, reprise, dispose, navigateur sans audio |
| AUDIO-002 | AUDIO-001 | AudioScene.ts, exoMonsters.ts | HRTF et occlusion | Comparer stéréo/HRTF, obstacle et orientation |
| AUDIO-003 | AUDIO-002 | systems/sceneAudio.ts | Réverbération et propagation | Portails, cavernes, vide, fallback |
| AUDIO-004 | AUDIO-001 | AudioScene.ts | Voix et streaming | 32/128/512 sources, saturation et alertes |
| AUDIO-005 | AUDIO-004 | AudioScene.ts | Musique adaptative | Transitions sans coupure, musique originale/autorisée |
| SFX-001 | AUDIO-001 | Base; AudioScene.ts | Banque Yautja | ID, source, droits, variante; synthèse distincte |
| SFX-002 | SFX-001 | Base; exoMonsters.ts | Banque Alien et faune | Vocalisations par espèce et événement |
| SFX-003 | TROPHY-002 | AudioScene.ts | Foley et corde | Écoute réelle, synchronisation |
| SFX-004 | WEAPON-003 | AudioScene.ts | Armes et technologies | Charge/tir/impact, mimétisme, provenance |
| UI-001 | CORE-002 | inputs.ts | Commandes et transitions | Touches maintenues, neutralité manette, perte focus |
| UI-002 | UI-001 | FieldKitPanel.tsx, ExoHud.tsx | Accessibilité et validation | Focus modal, aria-disabled et refus métier |
| UI-003 | PERSIST-004 | PlanetHud.tsx | Reprise et confirmations | Annulation sans perte |
| UI-004 | VISION-003 | PlanetHud.tsx, SpaceHud.tsx | HUD et cockpit | Références Base, alternative lisible |
| UI-005 | DISCOVERY-001 | InstrumentPanel.tsx, SurveyPanel.tsx | Atlas, photo et codex | Recherche, IDs, export et accessibilité |
| PERF-001 | QA-003 | VisibilityPass.ts, FrustumBatch.ts | Protocole GPU réel | p50/p95/p99, résolution, appareil, draw calls |
| PERF-002 | PERF-001 | PlanetTerrain.ts, solarMaterials.ts | Mémoire et streaming | 100 transitions, pics CPU/GPU, contexte perdu |
| PERF-003 | PERF-001 | ExoLife.ts, starTraffic.ts | Charge simulation | 32/128/512 entités, coût hors écran |
| PERF-004 | PERF-001 | inputs.ts, InstrumentPanel.tsx | Mobile et longues sessions | Thermique, batterie, stabilité, aucune mesure inventée |

## Contrat commun
Lire audits 03,04,15,16,18 et norme fidélité AAA. WebGL2/Three.js existants à préserver; WebGPU et techniques Nanite/Lumen/Oceanology-like sont prototypes comparatifs, pas intégration native propriétaire. Aucun changement de moteur imposé. Mesurer avant budgets; fallback, feature flag, rollback et tests SHA. Contenu officiel : ID Base, source, variante, droits, revue humaine, aucun asset générique certifié. Préserver 2D/3D/PIT/RTS. Aucun merge/deploy. Total 175 tickets cumulés avec recouvrements; 1448 fiches et 135 fichiers inspectés inchangés.

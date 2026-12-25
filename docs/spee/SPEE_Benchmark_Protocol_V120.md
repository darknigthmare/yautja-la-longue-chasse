# SPEE V27 — Protocole AAA
Objectifs provisoires, aucun résultat mesuré. 214 tickets techniques et 1042 contenus associés à des exigences de preuve, non à des tests exécutés.

## Profils
- LOW: 1280x720, 30 FPS, p95 frame 33.33 ms, enveloppe RAM 1536 MiB, allocations GPU estimées 512 MiB.
- STANDARD: 1920x1080, 60 FPS, p95 frame 16.67 ms, enveloppe RAM 3072 MiB, allocations GPU estimées 1024 MiB.
- HIGH: 2560x1440, 60 FPS, p95 frame 16.67 ms, enveloppe RAM 4096 MiB, allocations GPU estimées 2048 MiB.
RAM: processus/onglet selon instrumentation, préciser périmètre; VRAM physique non déductible des allocations. Mesurer CPU/GPU séparément, ne pas additionner temps chevauchés. Matériel, navigateur, backend, résolution, DPR, seed, SHA, build, pilote, réglages, état cache. WebGPU si disponible et WebGL2 séparément; indisponible = non testé.
## Scènes
- SPACE: approche orbitale et transition sol.
- TERRAIN: frontières LOD et déplacement rapide.
- CITY: quartier vertical, 32/128/512 agents.
- LIFE: faune et flore dense.
- OCEAN: surface et immersion.
- CLIMATE: tempête et visibilité.
- COMBAT: combat et effets.
- BUILD: base et intérieurs.
- PERSIST: sauvegarde, reprise, transactions.
- REGRESSION: 2D, PIT, RTS et menu.
## Méthode
30 s chauffe, 120 s mesure, 3 répétitions; froid séparé. p50/p95/p99 frame, FPS, frames >50 ms, CPU/GPU si instrumentables, mémoire pic, draw calls, triangles, latence streaming, cellules résidentes, erreurs. Pour streaming: aucune chute à travers terrain, collision disponible avant entrée, aucune fissure bloquante; objectifs de latence à calibrer. Pour population: distinguer actifs, visibles, agrégés; 32/128/512 urbains, 1000 RTS en test distinct, jamais promesse. Comparer baseline même matériel et seed; régression p95 >10% déclenche revue, pas seuil universel. Tests fonctionnels et sauvegardes obligatoires; N/A justifié pour documentation. Réduction flashs/secousses. Aucun résultat inventé, aucun agent lancé, aucun merge/deploy.

# Matrice exhaustive des 183 sprites actifs — état candidate.9

Base immuable : `d9fb475eb9c7692170e0b2576cdb1cabb45a1491`. Audit des fichiers et du rendu source, réalisé sans modifier le checkout.

Le tableau distingue l’appel de rendu normal, le gros plan de détail, la cinématique, les effets déclenchés et les secours. **Un appel de rendu source ne constitue pas une preuve de pixels visibles dans le navigateur, ni une validation artistique 1:1.** Les rapports navigateur existants sont réutilisés ; aucun nouveau navigateur ni aucune suite de tests complète n’a été relancé pour cet inventaire.

**Résultat : 183 actifs ; 181 avec route normale ; 2 uniquement en secours ; 14 uniquement en détail.** Aucun actif exclusivement panorama, aucun doublon de SHA natif, aucun écart de SHA par rapport au manifeste.

Les captures de candidate.9 contiennent 83 actifs différents. L’union des rapports navigateur acceptés conservés dans le dépôt en contient 174. Les preuves plus anciennes ne sont pas présentées comme validation du code actuel.

## Tableau complet

| ID | Classe de rendu source | Chapitres / cinématiques | Navigateur C / historique | Priorité et constat |
|---|---|---|---|---|
| `anna-captured` | Monde / acteur | H06, H07, H08, P03, P05 | oui / oui | P3 · Route source normale identifiée |
| `anna-extraction-seated` | Monde / acteur | H16 | — / oui | P3 · Route source normale identifiée |
| `anna-gathered-vines` | Monde / acteur | H09 | oui / oui | P3 · Route source normale identifiée |
| `anna` | Monde / acteur | H09, H11, H12, H16, P06, P09 | oui / oui | P3 · Route source normale identifiée |
| `barrage-aftermath-background` | Monde / acteur | H08, P05 | oui / oui | P3 · Route source normale identifiée |
| `barrage-cut-palm` | Monde / acteur | H08, P05 | oui / oui | P3 · Route source normale identifiée |
| `barrage-smoke-haze` | Monde / acteur | H08, P05 | oui / oui | P3 · Route source normale identifiée |
| `barrage-smoke-puff` | Effet déclenché | H08, P05 | — / oui | P3 · Route source normale identifiée |
| `beach-coast` | Monde / acteur | A01, A02, H01 | — / oui | P3 · Route source normale identifiée |
| `bell206-jetranger` | Monde / acteur | A02, H01 | — / — | P3 · Route source normale identifiée |
| `billy-challenge` | Monde / acteur | H11, P08 | — / — | P3 · Route source normale identifiée |
| `billy-civilian` | Monde / acteur | A01, A02 | — / oui | P3 · Route source normale identifiée |
| `billy-combat` | Monde / acteur | H02, H03, H04 | oui / oui | P3 · Route source normale identifiée |
| `billy-hunt` | Monde / acteur | H05, H06, H07, H08, H09, H10, H11, P02 | oui / oui | P3 · Route source normale identifiée |
| `billy-insertion-seated` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `blain-civilian` | Monde / acteur | A01, A02 | — / oui | P3 · Route source normale identifiée |
| `blain-combat` | Monde / acteur | H02, H03, H04, H05, P02 | oui / oui | P3 · Route source normale identifiée |
| `blain-hunt` | Monde / acteur | H06, H07, H08, P04 | oui / — | P3 · Route source normale identifiée |
| `blain-insertion-seated` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `blast-aftermath-background` | Monde / acteur | H16 | — / oui | P3 · Route source normale identifiée |
| `blast-mushroom-background` | Cinématique seule | H15, P12 ; blast-panorama | — / oui | P3 · Route source normale identifiée |
| `boar` | Monde / acteur | H09 | oui / — | P3 · Route source normale identifiée |
| `briefing-bottles` | Détail seulement | H01 | oui / — | P1 · Détail seulement |
| `briefing-ceiling-fan` | Détail seulement | H01 | oui / — | P1 · Détail seulement |
| `briefing-green-lamp` | Détail seulement | H01 | oui / — | P1 · Détail seulement |
| `briefing-hanging-cable` | Monde / acteur | H01 | oui / oui | P3 · Route source normale identifiée |
| `briefing-interior-background` | Monde / acteur | H01 | oui / oui | P3 · Route source normale identifiée |
| `camp-earth-ground` | Monde / acteur | H05, P02 | oui / — | P3 · Route source normale identifiée |
| `camp-earthenware-jug` | Cinématique seule | H05 ; camp-rest-hut-insert | — / oui | P3 · Route source normale identifiée |
| `camp-fire-smoke` | Monde / acteur | H05, H06, P02 | oui / oui | P3 · Route source normale identifiée |
| `camp-footbridge` | Monde / acteur | H04, H05, P02 | oui / oui | P3 · Route source normale identifiée |
| `camp-helicopter-burned` | Monde / acteur | H05, H06, P02 | oui / — | P3 · Route source normale identifiée |
| `camp-metal-drum` | Monde / acteur | H05, P02 | — / oui | P3 · Route source normale identifiée |
| `camp-office-background` | Cinématique seule | H06 ; camp-office-insert | — / oui | P3 · Route source normale identifiée |
| `camp-palm-screen` | Monde / acteur | H05, P02 | — / oui | P3 · Route source normale identifiée |
| `camp-pump-outflow` | Monde / acteur | H05, P02 | oui / — | P3 · Route source normale identifiée |
| `camp-rest-hut-background` | Cinématique seule | H05 ; camp-rest-hut-insert | — / oui | P3 · Route source normale identifiée |
| `camp-satchel` | Monde / acteur | H05, P02 | oui / oui | P3 · Route source normale identifiée |
| `camp-storage-crates-stack` | Monde / acteur | H05, P02 | — / oui | P3 · Route source normale identifiée |
| `camp-supply-sacks` | Monde / acteur | H05, P02 | oui / oui | P3 · Route source normale identifiée |
| `camp-watchpost` | Monde / acteur | H04, H05, P02 | oui / oui | P3 · Route source normale identifiée |
| `camp-water-pump` | Monde / acteur | H05, P02 | oui / oui | P3 · Route source normale identifiée |
| `camp-wood-crate` | Détail seulement | H05 | — / oui | P1 · Détail / beat distinct |
| `camp-wood-debris` | Monde / acteur | H05, H06, P02 | oui / oui | P3 · Route source normale identifiée |
| `camp-woven-basket` | Monde / acteur | H05, P02 | oui / oui | P3 · Route source normale identifiée |
| `canvas-truck` | Monde / acteur | A02, H01 | — / oui | P3 · Route source normale identifiée |
| `civilian-adult` | Monde / acteur | A02 | — / oui | P3 · Route source normale identifiée |
| `civilian-young` | Monde / acteur | A02 | — / oui | P3 · Route source normale identifiée |
| `cloak-malfunction-arcs` | Monde / acteur | P10 | — / oui | P3 · Route source normale identifiée |
| `coastal-campfire` | Monde / acteur | A02 | — / oui | P3 · Route source normale identifiée |
| `coastal-firewood` | Monde / acteur | A02 | — / oui | P3 · Route source normale identifiée |
| `coastal-masonry-blocks` | Monde / acteur | A02 | — / oui | P3 · Route source normale identifiée |
| `coastal-rowboat` | Monde / acteur | A01 | — / oui | P3 · Route source normale identifiée |
| `command-chair` | Monde / acteur | H01 | oui / oui | P3 · Route source normale identifiée |
| `command-desk` | Monde / acteur | H01 | oui / oui | P3 · Route source normale identifiée |
| `commando-rappel` | Cinématique seule | H01 ; insertion-rappel | — / oui | P3 · Route source normale identifiée |
| `counterweight-log` | Monde / acteur | H14, H15, P12 | oui / oui | P3 · Route source normale identifiée |
| `crashed-helicopter` | Monde / acteur | H02 | — / oui | P3 · Route source normale identifiée |
| `dillon-civilian` | Monde / acteur | H01 | oui / oui | P3 · Route source normale identifiée |
| `dillon-combat` | Monde / acteur | H02, H03, H04, H05, H06, H07, H08, H09, P02 | oui / oui | P3 · Route source normale identifiée |
| `dillon-hunt` | Monde / acteur | P07 | — / — | P3 · Route source normale identifiée |
| `dillon-insertion-seated` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `dillon-wounded-r2` | Monde / acteur | P07 | — / — | P3 · Route source normale identifiée |
| `dog-tags-hopper` | Détail seulement | H03 | oui / — | P2 · Détail intentionnel |
| `duffel-bag` | Monde / acteur | A01 | — / oui | P3 · Route source normale identifiée |
| `dutch-bank-crawl` | Monde / acteur | H13 | — / oui | P3 · Route source normale identifiée |
| `dutch-binoculars` | Détail seulement | H04 | — / oui | P1 · Détail seulement |
| `dutch-civilian` | Monde / acteur | A01, A02, H01 | oui / oui | P3 · Route source normale identifiée |
| `dutch-combat-walk-sheet` | Monde / acteur | H02, H03, H04, H05 | — / oui | P3 · Route source normale identifiée |
| `dutch-combat` | Monde / acteur | H02, H03, H04, H05, P02 | oui / oui | P3 · Route source normale identifiée |
| `dutch-duel-strike-sheet` | Monde / acteur | H15 | — / oui | P3 · Route source normale identifiée |
| `dutch-duel-wet` | Monde / acteur | H15, P12 | — / oui | P3 · Route source normale identifiée |
| `dutch-explosive-arrow` | Monde / acteur | H14, H15, P12 | oui / oui | P3 · Route source normale identifiée |
| `dutch-extraction-seated` | Monde / acteur | H16 | — / oui | P3 · Route source normale identifiée |
| `dutch-extraction` | Monde / acteur | H15, H16 | — / oui | P3 · Route source normale identifiée |
| `dutch-final-run` | Monde / acteur | H15 | — / oui | P3 · Route source normale identifiée |
| `dutch-hunt-late` | Monde / acteur | H12, P09 | — / oui | P3 · Route source normale identifiée |
| `dutch-hunt` | Monde / acteur | H06, H07, H08, H09, P05, P06 | oui / oui | P3 · Route source normale identifiée |
| `dutch-improvised-spear` | Monde / acteur | H14, H15, P12 | oui / oui | P3 · Route source normale identifiée |
| `dutch-insertion-seated` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `dutch-mud-vest` | Monde / acteur | H13, P10 | — / oui | P3 · Route source normale identifiée |
| `dutch-mud` | Monde / acteur | H14, H15, P12 | oui / oui | P3 · Route source normale identifiée |
| `dutch-river-swim-sheet` | Monde / acteur | H13 | — / oui | P3 · Route source normale identifiée |
| `dutch-river` | Secours seulement | — | — / oui | P2 · Secours explicite |
| `dutch-root-crawl` | Monde / acteur | H15 | — / oui | P3 · Route source normale identifiée |
| `dutch-supporting-poncho-duo` | Monde / acteur | H11, H12, P09 | — / oui | P3 · Route source normale identifiée |
| `dutch-torch` | Monde / acteur | H14, H15, P12 | — / oui | P3 · Route source normale identifiée |
| `dutch-waterfall-fall` | Cinématique seule | H12 ; waterfall-descent | — / oui | P3 · Route source normale identifiée |
| `extraction-cockpit-overlay` | Cinématique seule | H15, P12 ; blast-panorama | — / oui | P3 · Route source normale identifiée |
| `extraction-pilot` | Monde / acteur | H16 | — / oui | P3 · Route source normale identifiée |
| `fern-cluster` | Monde / acteur | H02, H03, H04, H06, H07, H08, H10, H11, H12, P01, P03, P04, P05, P07, P08, P09, P11 | oui / oui | P3 · Route source normale identifiée |
| `final-rock-shelter` | Monde / acteur | H14, H15, P12 | oui / oui | P3 · Route source normale identifiée |
| `forest-hit-splinters` | Effet déclenché | H08, P05 | — / oui | P3 · Route source normale identifiée |
| `green-blood-leaf` | Détail seulement | H08 | — / oui | P1 · Détail seulement |
| `guerrilla-airborne` | Effet déclenché | H05 | oui / — | P3 · Route source normale identifiée |
| `guerrilla-camp-camo` | Monde / acteur | H05 | oui / — | P3 · Route source normale identifiée |
| `guerrilla-hut-burned` | Monde / acteur | H05, H06, P02 | oui / oui | P3 · Route source normale identifiée |
| `guerrilla-hut` | Monde / acteur | H05, P02 | oui / oui | P3 · Route source normale identifiée |
| `guerrilla-machine-gunner` | Monde / acteur | H05, P02 | oui / — | P3 · Route source normale identifiée |
| `guerrilla-olive-beret` | Monde / acteur | H05, P02 | oui / — | P3 · Route source normale identifiée |
| `guerrilla-pickup-on-blocks` | Monde / acteur | H05, P02 | oui / — | P2 · Attache partiellement lisible |
| `guerrilla-pickup` | Secours seulement | — | — / oui | P1 · Remplacé en runtime |
| `guerrilla-rifle` | Monde / acteur | H05 | oui / oui | P1 · Reconnaissance partielle |
| `guerrilla-straw-hat` | Monde / acteur | H05 | oui / — | P1 · Beat de reconnaissance absent |
| `hanging-vines` | Monde / acteur | H02, H04, H06, H07, H08, H10, H11, H12, P01, P03, P04, P05, P07, P08, P09, P11 | oui / oui | P2 · Beat final absent |
| `hawkins-civilian` | Monde / acteur | A01, A02 | — / oui | P3 · Route source normale identifiée |
| `hawkins-combat` | Monde / acteur | H02, H03, H04, H05, H06, H07, P02, P03 | oui / oui | P3 · Route source normale identifiée |
| `hawkins-insertion-seated` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `helicopter-bench-seat` | Monde / acteur | H16 | — / oui | P3 · Route source normale identifiée |
| `helicopter-cabin-background` | Monde / acteur | H16 | — / oui | P3 · Route source normale identifiée |
| `helicopter-insertion-background` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `heliport-ground` | Monde / acteur | A02, H01 | — / — | P3 · Route source normale identifiée |
| `huey-bell212` | Monde / acteur | A01, H01, H16 ; insertion-rappel | — / oui | P3 · Route source normale identifiée |
| `hunter-biomask-existing-v62` | Monde / acteur | H15, P12 | — / oui | P3 · Route source normale identifiée |
| `hunter-healing-apply` | Cinématique seule | P05 ; hunter-treatment | — / oui | P3 · Route source normale identifiée |
| `hunter-healing-prep` | Cinématique seule | P05 ; hunter-treatment | — / oui | P3 · Route source normale identifiée |
| `hunter-trophy-skulls` | Monde / acteur | P11 | — / — | P3 · Route source normale identifiée |
| `hunter-wristbomb-open-r2` | Détail seulement | H15, P12 | — / oui | P1 · Détail seulement |
| `impact-sparks` | Effet déclenché | H15, P12 | — / oui | P3 · Route source normale identifiée |
| `insertion-canopy-background` | Cinématique seule | H01 ; insertion-rappel | — / oui | P3 · Route source normale identifiée |
| `insertion-cassette-player` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `insertion-cockpit-background` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `insertion-door-background` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `insertion-door-gunner` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `insertion-pilot-back` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `jungle-background` | Monde / acteur | H02, H03, H04, H05, H06, H07, H08, H09, H10, H11, H12, P01, P02, P03, P04, P05, P06, P07, P08, P09, P11 ; hunter-treatment | oui / oui | P3 · Route source normale identifiée |
| `jungle-canopy` | Monde / acteur | H02, H03, H04, H06, H07, H08, H10, H11, H12, P01, P03, P04, P05, P07, P08, P09, P11 | oui / — | P3 · Route source normale identifiée |
| `jungle-fallen-branches` | Monde / acteur | H10, H14, H15, P07, P12 | oui / — | P3 · Route source normale identifiée |
| `jungle-ground-leaflitter` | Monde / acteur | H02, H03, H04, H06, H07, H08, H10, H12, P01, P03, P04, P05, P07, P09, P11 | oui / — | P3 · Route source normale identifiée |
| `jungle-hanging-moss-curtain` | Monde / acteur | H03 | oui / — | P3 · Route source normale identifiée |
| `jungle-heart-leaf` | Monde / acteur | H09, H10, P06, P07 | oui / — | P3 · Route source normale identifiée |
| `jungle-hunter-duel-strike-sheet` | Monde / acteur | P12 | — / oui | P3 · Route source normale identifiée |
| `jungle-hunter-fallen` | Monde / acteur | H15, P12 | — / oui | P3 · Route source normale identifiée |
| `jungle-hunter-unmasked` | Monde / acteur | H15, P12 | — / oui | P3 · Route source normale identifiée |
| `jungle-hunter` | Monde / acteur | H15, P01, P02, P03, P04, P05, P06, P07, P08, P09, P10, P11, P12 | oui / oui | P3 · Route source normale identifiée |
| `jungle-moss-trunk` | Monde / acteur | H03, H06, H07, P03 | oui / — | P2 · Coupe volontaire hors champ |
| `jungle-orb-web` | Monde / acteur | H15, P12 | oui / — | P3 · Route source normale identifiée |
| `log-bridge` | Monde / acteur | H04, H06, H07, H08, H09, H10, H11, H12, H15, P01, P03, P04, P05, P06, P07, P08, P09, P12 | — / oui | P2 · Réemploi / texture |
| `mac-civilian` | Monde / acteur | A01, A02 | — / oui | P3 · Route source normale identifiée |
| `mac-combat` | Monde / acteur | H02, H03, H04, H05, H06, H07, H08, P02 | oui / oui | P3 · Route source normale identifiée |
| `mac-hunt` | Monde / acteur | H09, P07 | oui / oui | P3 · Route source normale identifiée |
| `mac-insertion-seated` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `mac-minigun` | Monde / acteur | H08, P05 | — / oui | P3 · Route source normale identifiée |
| `mac-razor` | Détail seulement | H09 | — / oui | P1 · Détail / association à vérifier |
| `medical-kit-open` | Monde / acteur | P05 | oui / oui | P3 · Route source normale identifiée |
| `medical-oval-instrument-large` | Détail seulement | P05 ; hunter-treatment | oui / — | P1 · Détail seulement |
| `medical-oval-instrument-small` | Détail seulement | P05 ; hunter-treatment | oui / — | P1 · Détail seulement |
| `medical-surgical-clamp` | Détail seulement | P05 ; hunter-treatment | oui / — | P1 · Détail seulement |
| `medical-tree-perch` | Monde / acteur | P05 | oui / — | P2 · Coupe volontaire hors champ |
| `medical-veterinary-injector` | Détail seulement | P05 ; hunter-treatment | oui / — | P1 · Détail seulement |
| `military-ground-crew` | Monde / acteur | A01 | — / oui | P3 · Route source normale identifiée |
| `military-jeep` | Monde / acteur | A01, A02, H01 | — / oui | P3 · Route source normale identifiée |
| `mud-bank` | Monde / acteur | H13, H14, P10 | — / oui | P3 · Route source normale identifiée |
| `night-impact-fire` | Effet déclenché | H15 | — / — | P3 · Route source normale identifiée |
| `night-jungle-background` | Monde / acteur | H09, H14, H15, P12 | oui / oui | P3 · Route source normale identifiée |
| `orbital-earth-background` | Cinématique seule | A01 ; orbital-prologue | — / oui | P3 · Route source normale identifiée |
| `orbital-hunter-ship` | Cinématique seule | A01 ; orbital-prologue | — / oui | P3 · Route source normale identifiée |
| `palapa-command-post` | Monde / acteur | A02, H01 | — / oui | P3 · Route source normale identifiée |
| `palm-tree` | Monde / acteur | A01, A02, H01 | — / oui | P3 · Route source normale identifiée |
| `phillips` | Monde / acteur | H01, H16 | oui / oui | P3 · Route source normale identifiée |
| `poncho-carried-trio` | Monde / acteur | H10 | — / oui | P3 · Route source normale identifiée |
| `poncho-civilian` | Monde / acteur | A01, A02 | — / oui | P3 · Route source normale identifiée |
| `poncho-combat` | Monde / acteur | H02, H03, H04, H05, H06, H07, H08, P02 | oui / oui | P3 · Route source normale identifiée |
| `poncho-hunt` | Monde / acteur | H09 | oui / oui | P3 · Route source normale identifiée |
| `poncho-insertion-seated` | Monde / acteur | H01 | — / oui | P3 · Route source normale identifiée |
| `poncho-wounded` | Monde / acteur | H09 | — / — | P3 · Route source normale identifiée |
| `previous-team-hanging-shadow` | Monde / acteur | H03 | oui / — | P2 · Adaptation déclarée |
| `previous-team-support-branch` | Monde / acteur | H03 | oui / — | P3 · Route source normale identifiée |
| `recon-photographs` | Monde / acteur | H01 | oui / oui | P3 · Route source normale identifiée |
| `river-background` | Monde / acteur | H13, P10 | — / oui | P3 · Route source normale identifiée |
| `rotor-dust` | Monde / acteur | A01 | — / oui | P3 · Route source normale identifiée |
| `sandbag-barricade` | Monde / acteur | H05, P02 | — / oui | P3 · Route source normale identifiée |
| `scorpion-yellow` | Détail seulement | H06 | oui / — | P1 · Détail seulement |
| `spike-trap` | Monde / acteur | H14, H15, P12 | oui / oui | P3 · Route source normale identifiée |
| `trap-leaf-cover` | Monde / acteur | H09, P06 | oui / — | P3 · Route source normale identifiée |
| `trap-net-occupied` | Monde / acteur | H09, P06 | — / oui | P3 · Route source normale identifiée |
| `trap-net-torn` | Monde / acteur | H09, P06 | — / oui | P3 · Route source normale identifiée |
| `trap-net` | Monde / acteur | H09, P06 | oui / oui | P3 · Route source normale identifiée |
| `vulture-flight` | Monde / acteur | H03 | oui / — | P3 · Route source normale identifiée |
| `vulture-perched` | Monde / acteur | H03 | oui / — | P3 · Route source normale identifiée |
| `waterfall-background` | Monde / acteur | H12, H13 ; waterfall-descent | — / oui | P3 · Route source normale identifiée |
| `waterfall-spray` | Cinématique seule | H12 ; waterfall-descent | — / — | P3 · Route source normale identifiée |
| `wet-jungle-ground` | Monde / acteur | H09, H13, H14, H15, P06, P10, P12 | oui / — | P3 · Route source normale identifiée |

## Trois entrées inactives, hors des 183

- `camp-fuel-jerrycan-red` : `enabled:false`, `runtimeUsage:gallery-only`.
- `dillon-wounded` : `enabled:false`, `runtimeUsage:gallery-only`.
- `hunter-wristbomb-open` : `enabled:false`, `runtimeUsage:gallery-only`.

Deux de ces absences dans les tableaux drawnAssets disposent néanmoins de captures historiques inspectées : waterfall-spray (11-waterfall-surface-spray.png) et night-impact-fire (13-night-impact-fire-sparks.png), dans continuation-20261206B/browser-scene-expansion-01. Elles montrent bien leurs effets. La matrice conserve séparément cette preuve visuelle ancienne et les IDs enregistrés dans les instantanés ; elle ne les transforme pas en validation du moteur actuel.

## Preuves et reproductibilité

- [Matrice JSON complète](active-183-integration-matrix.json) : SHA, dimensions, bornes alpha déclarées, usages, chapitre/étape, preuves navigateur par fichier et emplacement JSON.
- [Matrice CSV](active-183-integration-matrix.csv).
- [Appels du rendu source, états et coordonnées](active-183-source-audit.json).
- [Sources figées et SHA](source-snapshot.json).
- [Inspecteur reproductible](../source/inspect-all-active.mjs) ; [commandes et limites de reproduction](../source/README.md).

Les images natives n’ont été ni modifiées, ni rééchantillonnées. Les anciennes preuves navigateur sont datées par leur dossier. Les refus du générateur restent hors du compte des fichiers actifs : quatre historiques et la tentative distincte Billy, sans aucun nouvel essai.

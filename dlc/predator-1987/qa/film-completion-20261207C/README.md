# Recette du lot de sprites film — candidate 9

La recette du 7 décembre 2026 porte sur **32 nouveaux PNG, dont 31 actifs et une étude exclue**, dans un DLC de **186 images indexées et 183 actives**. Les quatre séquences dessinées antérieures conservent leurs 20 cellules. Les contrôles techniques, les comparaisons de références et les captures de jeu sont conservés séparément ci-dessous.

## Résultats sur le build livré

| Contrôle | Résultat et preuve |
| --- | --- |
| Tests moteur, sauvegardes et packaging | **144 réussis, 0 échec, 0 ignoré** — [journal TAP](tests-candidate9.tap) |
| Décodage depuis un dossier local | Images WebP et lecteur installé vérifiés avec Chromium, y compris les URL `file://`, dans les tests de packaging |
| Parcours navigateur | **11 contrôles réussis, 15 captures, 0 exception JavaScript, 0 requête en échec** — [rapport](browser-final/film-completion-report.json) |
| Présence des nouveaux actifs | **31 sur 31 observés dans les captures de scènes jouables** ; le bidon non attesté est exclu |
| Stabilité du code pendant le parcours | Empreintes avant/après identiques pour les 12 fichiers suivis ; `sourceStable: true` |
| Intégrité native | **32 SHA conformes aux sorties originales**, vraie transparence RGBA — [audit natif](native/README.md) |
| Livraison des images | WebP sans perte, contrôle de chaque pixel visible et de chaque valeur alpha à la construction — [manifeste du build inspecté](browser-final/asset-build.source.json) |
| Routage et historique | 98 étapes conservées ; les nouvelles routes et les limites sont dans le [rapport de couverture C](../../v0.4.0/docs/FILM_COMPLETION_COVERAGE_20261207C.md) |

Le navigateur utilisé est **Chromium 158.0.8127.0**. SHA-256 du HTML autonome vérifié :

```text
eb218193024ef6dd096a95d30195dd1c6859b48bc76f609d908f536a23675d6c
```

Le [reçu de validation](validation-receipt.json) relie les empreintes des sources, du journal de tests, du script de parcours et des 15 captures. Les résultats locaux ne sont pas présentés comme des résultats de GitHub Actions.

## Scènes observées

| Captures | Résultat contrôlé |
| --- | --- |
| [01 — Briefing](browser-final/01-briefing-modular-details.png) | Ventilateur, lanterne, bouteille/verre et photographies ; proportions du bureau corrigées |
| [02 — Vautours au sol](browser-final/02-hopper-perched-vultures.png), [03 — Départ](browser-final/03-vulture-flight-paused.png) | Départ déclenché par l'approche ; horloge figée en pause ; les oiseaux ne réapparaissent pas en revenant en arrière |
| [04 — Découverte de Hopper](browser-final/04-hopper-canopy-support-and-shadows.png) | Tronc, support, mousse, canopée et trois silhouettes ; panneau de détail dégagé |
| [05 — Camp](browser-final/05-camp-variants-pickup-pump.png) | Cinq apparences stables pour les gardes ; pickup, deux brins de courroie, pompe et eau raccordés |
| [06 — Projection](browser-final/06-camp-airborne-stunt-pose.png) | Pose native émise par une mort réelle à la grenade ; rendue au-dessus des effets d'impact ; pause, reprise et expiration contrôlées |
| [07 — Hélicoptère brûlé](browser-final/07-camp-burned-helicopter.png), [08 — Scorpion](browser-final/08-scorpion-departure.png) | Épave après l'assaut et scorpion dans l'insert de départ |
| [09 — Cochon existant](browser-final/09-existing-boar-night.png), [10 — Piège de jour](browser-final/10-day-trap-leaf-cover.png), [11 — Grande feuille](browser-final/11-heart-leaf-jungle-layer.png) | Apparition nocturne conservée ; couverture de feuilles et fil bas dans les états de préparation correspondants |
| [12 — Médicomp et support](browser-final/12-medical-kit-perch-and-instruments.png), [13 — Soin](browser-final/13-medical-treatment-instrument-details.png) | Kit porté par la fourche ; quatre instruments lisibles dans les détails de scène et de cinématique |
| [14 — Refuge et toile](browser-final/14-final-hunt-wet-ground-web.png), [15 — Branches mortes](browser-final/15-final-hunt-fallen-branches.png) | Sol humide, toile de 140 px et bois mort ; progression du combat inchangée |

Les cales du pickup sont en partie masquées par les acteurs dans la capture du camp. Leur présence et leur forme sont contrôlées sur le PNG natif, sans revendiquer une inspection complète de ces cales dans cette vue de jeu.

## Rejouer les contrôles

Depuis la racine du dépôt, avec les dépendances verrouillées du projet installées et Chromium disponible :

```sh
node dlc/predator-1987/v0.4.0/scripts/build.mjs
node --test --test-concurrency=1 dlc/predator-1987/v0.4.0/tests/*.test.mjs tests/predator-1987-folder-packaging.test.mjs
node dlc/predator-1987/v0.4.0/scripts/report-film-coverage-20261207c.mjs
node dlc/predator-1987/qa/film-completion-20261207C/verify-film-completion.mjs /chemin/vers/un/nouveau-dossier-qa
```

Définir `PREDATOR_CHROMIUM_PATH` si le navigateur n'est pas à son emplacement Playwright habituel. Le script refuse de remplacer un reçu existant. Il utilise des clics et des touches réels, la lecture publique de l'état du jeu et l'API de pause du lecteur installé ; il ne modifie pas directement la simulation pour fabriquer les scènes.

## Portée et limites

Cette recette ne constitue ni une partie intégrale des campagnes, ni un essai sur téléphone physique, ni une validation artistique humaine. Les vues précédentes de la candidate 8 restent des reçus historiques rattachés à leurs propres sources.

Les nouveaux PNG sont des poses ou des décors fixes. L'envol des vautours et la projection du corps utilisent des trajectoires calculées ; ils n'ajoutent pas de poses dessinées. Les silhouettes suspendues restent une adaptation sombre et le bidon rouge reste une étude désactivée. Les comparaisons et reconstructions décrites dans les [notes natives](native/VISUAL_QA.md) ne certifient pas une reproduction 1:1 de tous les éléments du film.

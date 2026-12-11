# Réserve V7 — preuves de la continuation du 10 décembre 2026

## Portée

Le [lot V7](../../gameplay/RESERVE_CONTINUATION_V7_2026-12-10.md) complète le geste du filet sur le chasseur modulaire, les attaques et réactions des six faunes originales et les portraits des accompagnants. Il comprend onze PNG sélectionnés, soit 102 dessins : 72 poses d'action et trente poses de marche/contention/stase révisées.

Les contrôles locaux partent du parent V6 `b78edcca2fbc0340989215ac3007b51df3c0c2f2`. Le SHA du parent indiqué par une recette n'est pas présenté comme celui des modifications V7 : les empreintes des sources et des images identifient les octets réellement vérifiés dans le working tree.

## Contrôles locaux terminés

| Contrôle | Résultat | Preuve et portée |
|---|---:|---|
| Tests Node | **139/139** | Treize fichiers de régression et d'intégration, sans test ignoré ou annulé. [Résultat](local/node-result.json), [journal](local/node-tests.log). |
| TypeScript strict ciblé | **26/26, aucun diagnostic** | 1 648 fichiers résolus, options réelles du dépôt, empreintes inchangées pendant la passe. [Rapport](local/types.json). Les dépendances résolues ne sont pas toutes des cibles diagnostiquées. |
| ESLint | **43 fichiers, aucune erreur ni avertissement** | Empreintes avant/après identiques. [Résultat](local/eslint-result.json), [diagnostics](local/eslint.json). |
| Chasseur Endgame en navigateur | **160/160, 22 captures** | 951 sources et 287 ressources inchangées ; aucune exception, ressource manquante ou interruption. [Rapport](hunter/report.json), [méthode](hunter/README.md). |
| Six faunes en navigateur | **1 604/1 604, 6 captures** | 767 sources et 18 images inchangées, 1 440 commandes réelles. [Résumé](fauna/summary.json), [rapport brut et moteur exécuté](fauna/raw-proof.zip). |
| Workflow | **YAML valide** | Recettes V7 raccordées, ressources ciblées ajoutées, contrôles globaux et admission existants conservés. [Relevé](local/workflow.json). Ce contrôle de syntaxe n'est pas une exécution GitHub Actions. |

La passe finale reprend les tests historiques du chasseur, de la captivité, du renderer de terrain, des poses V5/V6 et de la culture Endgame. Elle ajoute les transitions du filet, les douze dessins d'action, les états réels du moteur, la tenue des acolytes et les portraits de soutien.

Le cas d'identifiant partagé entre un chien et une monture a reproduit une erreur réelle : le bilan de Stoneback pouvait afficher Brèche. Le test effectue les vrais départs et retours, puis rend le véritable débrief. La sélection par type et identifiant corrige ce cas sans changer la sauvegarde. Le test de cadrage V5 a été adapté au renderer commun désormais employé par les six originaux ; les assertions SVG des sources historiques non remplacées sont maintenues.

## Recettes navigateur

Les deux recettes totalisent **1 764 contrôles réussis et 28 captures**. La recette du chasseur a terminé en 6 min 08,741 s, dont 4 min 32,864 s pour la galerie ; celle des faunes en 69,181 secondes. Les délais CI existants de huit et cinq minutes sont conservés.

Le [contrôle final des empreintes](local/final-source-alignment.json) confirme le même runtime pour les tests Node, le typage strict et les deux recettes. Seul le script autonome de comparaison faune a évolué après le lint global pour traiter la phase d'échantillonnage décrite ci-dessous. Ce script final a ensuite passé son [propre lint sans diagnostic](fauna/eslint-final.json) et les 1 604 contrôles du navigateur. Les reçus précédents sont conservés sans réécriture.

### Ce que joue la recette du chasseur

Elle monte le véritable `EndgamePanelV213`, le réducteur de rencontre et les images du personnage. Les prérequis de campagne sont déclarés dans la fixture. La rencontre est conservée en mémoire ; ce n'est pas un parcours complet de GameClient depuis une sauvegarde personnelle.

Les actions acceptées, le refus simulé de confirmation, la nouvelle tentative, les commandes regroupées par React, le remontage, la pause et la reprise sont contrôlés. L'attache du filet est mesurée par rapport aux pixels décodés des mains et à leurs matrices réelles. La cible utilise le renderer commun de la Réserve. Les cas indépendants de la galerie des corps ouvrent des navigateurs successifs afin de libérer leurs textures ; la rencontre principale garde sa continuité dans le même panneau.

![Filet suspendu pendant la vraie présentation du lancer](hunter/desktop-net-flight-paused.png)

![Décision de capture vivante sur la cible originale](hunter/desktop-live-net-decision.png)

### Ce que joue la recette des faunes

Six rencontres sont préparées avant le lancement. Chacune reçoit 240 commandes réelles, soit 1 440 commandes au total. Après cette préparation, aucune injection de santé, de statut, d'âge d'action ou de résultat de capture n'est utilisée pour produire les échantillons.

Le moteur exécute les commandes dans un processus Node séparé, puis le navigateur reçoit les états exacts obtenus. L'égalité complète de cette trace est contrôlée. Les renderers DOM et Canvas de production affichent ces états. Cette séparation réduit la mémoire retenue dans Chromium ; elle ne remplace pas le moteur par des résultats fabriqués.

L'analyse alpha des douze planches actives — onze V7 et la marche Dune V6 conservée — se termine également avant le démarrage du navigateur. Les empreintes des PNG analysés sont comparées à celles des octets servis. La rangée inutilisée `y=1023` des planches d'action est contrôlée explicitement à alpha 8.

Les comparaisons couvrent les douze poses d'action, la marche, la contention, la stase, le cadavre déjà présent à la reprise, le chargement retardé ou indisponible, la pause et le mouvement réduit. Les ressources volontairement indisponibles sont distinguées des erreurs imprévues.

Les **72 comparaisons natives** atteignent un accord minimal de 99,7673 % et un écart moyen maximal de 7,12965. Les **126 comparaisons aux tailles de jeu** atteignent, après la phase bornée lorsqu'elle est nécessaire, un accord minimal de 94,9154 % et un écart moyen maximal de 11,88978. Les six captures finales ont été inspectées ; les corps sont entiers et les poses vivantes restent distinctes des chutes et morts.

![Attaque observée des six espèces dans les deux renderers de production](fauna/desktop-frame-2.png)

### Calibration du rendu aux petites tailles

Le Porteur de spores a révélé une différence d'échantillonnage entre un fond CSS réduit et Canvas : sur l'attaque 1, l'écart moyen brut était de 14,1756 niveaux par canal, avec 94,202 % des pixels à ±48. La source, la découpe, le pivot et l'échelle étaient identiques. Les essais de filtrage Canvas n'ont pas supprimé cet écart ; une analyse des images a mesuré un décalage d'échantillonnage d'environ 0,4 pixel horizontal et 0,3 pixel vertical.

Un second cas, Dune impact 5, avait un accord brut de 93,818 % et un écart moyen de 12,6099 ; la même pose à taille native était strictement identique entre les deux moteurs. Sur les mêmes captures et le même masque alpha 8, une translation analytique de −0,40/−0,15 pixel ramène l'accord à 98,243 % et l'écart moyen à 8,9537.

La recette vérifie les **72 poses à l'échelle native 1:1 sans aucun alignement**. Aux tailles réduites, les mesures brutes restent enregistrées. Si elles dépassent les seuils, une recherche de phase limitée à **±0,5 pixel**, par translation seule, mesure le résiduel. Ce résiduel doit respecter **l'écart moyen ≤12 et au moins 94 % des pixels à ±48**. Source, découpe, pivot et géométrie restent vérifiés séparément ; aucune rotation, remise à l'échelle ou exception par espèce n'est autorisée. Les décalages et valeurs résiduelles sont consignés pour chaque comparaison. Les PNG du runtime ne sont pas modifiés par cette analyse.

Cinq comparaisons sur les 126 aux tailles de jeu ont nécessité une phase non nulle, toujours inférieure ou égale à 0,4 pixel par axe : Spore 1, 9 et 10 ; Dune 5 ; Canopy 5. Les valeurs complètes figurent dans le [résumé](fauna/summary.json). Les premières passes refusées, les images de diagnostic et les 441 mesures du cas Dune sont conservées dans [diagnostics.zip](fauna/diagnostics.zip), avec leurs [empreintes](fauna/diagnostics-manifest.json).

## Revue artistique distincte

La [revue indépendante](art/independent-review.json), les [mesures alpha](art/measurements.json) et les [comparaisons de silhouette](art/continuity.json) portent sur les onze planches retenues et leurs 102 fenêtres. Aucun pixel solide à alpha 32 ne touche leurs bords de cellule. Le dernier Dune corrige aussi le fond peu opaque détecté lors de la recette à alpha 8.

Les prompts complets, les sources et les candidats rejetés sont identifiés dans la [provenance](../../art/reserve-original-fauna-v7-provenance.json). Les PNG publiés sont des copies exactes des sorties sélectionnées du générateur. Le candidat de marche Dune qui augmentait l'écart de silhouette n'est pas intégré ; les six poses V6 demeurent actives pour cette marche et ses états captifs.

Les écarts résiduels d'anatomie, de petites plaques, de griffes et de silhouette sont consignés. Le statut reste **human-review-pending** : les vérifications techniques ne constituent ni une approbation humaine des images ni une certification de reproduction canonique 1:1.

## CI du parent V6, séparée des résultats V7

Le [relevé V6 à 14:35 UTC](parent-v6-ci/summary-view.json) identifie le SHA exact du parent. Cette vue JSON est formatée pour la lecture ; le résumé original et les 37 autres reçus et journaux sont conservés sans modification dans [raw-receipts.zip](parent-v6-ci/raw-receipts.zip), avec leurs [empreintes individuelles](parent-v6-ci/raw-receipts-manifest.json). Les espaces terminaux des journaux restent préservés dans l'archive.

Le [complément à 15:00 UTC](parent-v6-ci/1500/summary-1500.json) est également archivé, avec sa [vérification octet par octet](parent-v6-ci/1500/receipt-byte-verification.json). Il constate le vrai build Next de production réussi dans le job équipement V6, puis ses contrôles HTTP et ses parcours GameClient bornés. Le candidat d'inventaire V6 a été généré et reproduit, mais demeure **non admis**. Cet instantané n'est pas présenté comme un résultat V7.

Le défaut de portabilité de la recette chasseur V6 est corrigé : elle imposait `/tmp/chromium`, chemin absent du runner GitHub. Les scripts maintenus V6 et V7 respectent désormais `RESERVE_QA_CHROMIUM` lorsqu'il est fourni, et laissent sinon Playwright sélectionner son navigateur installé.

Les échecs hérités de l'inventaire V113 sont distingués de cette erreur de recette. Leurs empreintes engagées, les règles d'admission et les scripts de gate ne sont pas modifiés dans V7. Aucun résultat du parent V6 n'est utilisé pour annoncer un succès de build ou de déploiement V7.

## Reproduction

Les dépendances verrouillées du dépôt ont été utilisées avec Node 22.24.0, TypeScript 5.9.3 et le Chromium 158 local. La CI installe le Chromium associé à sa version verrouillée de Playwright.

```bash
node --max-old-space-size=3072 scripts/check-reserve-continuation-v7-types.mjs
node scripts/qa-reserve-endgame-hunter-browser-v7.mjs
node scripts/qa-reserve-original-fauna-browser-v7.mjs
```

Les variables `RESERVE_ENDGAME_HUNTER_QA_OUTPUT` et `RESERVE_ORIGINAL_FAUNA_QA_OUTPUT` permettent de choisir de nouveaux dossiers de preuve. Un rapport interrompu, un statut `running` ou un ancien rapport situé dans un dossier portant le nom « final » ne constitue pas un succès.

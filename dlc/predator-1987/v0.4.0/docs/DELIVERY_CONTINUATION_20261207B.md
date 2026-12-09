# Livraison du 7 décembre 2026 — Predator (1987), candidate.8

Ce second lot reprend la candidate.7 récupérée et ajoute **quatre PNG natifs**, leurs conversions WebP sans perte, les actions de frappe des deux protagonistes et les corrections du combat final. Les 95 fichiers du lot précédent ont été publiés dans [la PR 263](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/263), au commit `eab87512cfec6c2d961857d8149e6901f617e46b`. Leur arbre correspond exactement au commit local récupéré `e40985266e6da1eda215b7575a5d566a54305fde`.

La continuation conserve la correction concurrente du test PHG présente dans le parent distant `59a2801fe1ddefed35feb263ac62d6fdc61b1b70`. Elle reste destinée à la branche d’intégration `codex/bible-consolidation-20261203` via la même PR. Ce dossier constitue une livraison candidate, sans fusion ni déploiement en production.

## Images ajoutées et intégration

| Ressource | Format natif | Utilisation réelle | Limites |
|---|---|---|---|
| `dutch-duel-strike-sheet` | PNG RGBA 1254 × 1254, quatre cellules de 627 × 627 | Garde, préparation, extension et retour d’une frappe de Dutch en H15:2–3 | Chorégraphie de jeu reconstruite ; davantage de boue que sur le torse visible dans la capture 610 |
| `jungle-hunter-duel-strike-sheet` | PNG RGBA 1254 × 1254, quatre cellules de 627 × 627 | Frappe du Hunter démasqué en P12:3–4 | Appuis et membres reconstitués ; aucun masque, canon d’épaule ou jeu de lames sorties dans ces poses |
| `jungle-hunter-fallen` | PNG RGBA 1536 × 1024 | Hunter affaissé et immobile en H15:4 et P12:5 ; tronc séparé au premier plan | Le photogramme 623 masque une grande partie du corps ; la pose complète est reconstruite. Les dépôts de sang vert sont peints dans ce personnage |
| `forest-hit-splinters` | PNG RGBA 1254 × 1254, un dessin | Éclats de bois et de végétation émis par les tirs du barrage H08/P05 | Le déplacement et le fondu sont procéduraux ; pas de cycle dessiné des fragments ni de destruction physique du terrain |

Les quatre PNG représentent **5 086 876 octets natifs**. Ils conservent exactement les octets reçus du générateur. Chaque provenance dans `art-source/` indique le prompt, les références, les empreintes, les mesures des cellules et les limites. Aucun recadrage, redimensionnement ou nettoyage de pixels n’a été appliqué aux originaux. Les références photographiques externes restent hors du DLC ; leurs URLs et SHA-256 sont conservés.

Le [registre de références de ce lot](VISUAL_REFERENCE_CONTINUATION_20261207B.md) distingue les observations des reconstructions. Il comprend l’examen de 44 captures complémentaires du final, avec les vues utilisées pour les poses et les effets. Les captures n’établissent pas un lancer de lance complet, des tubes abandonnés au sol, un flash initial ou un anneau de choc distinct. Ces éléments ne sont pas déclarés livrés.

## Comportements du combat final

### Frappes et contact

Chaque frappe dure **0,6 seconde**. Les poses commencent aux phases 0, 0,2, 0,4 et 0,7 de l’action, soit 0, 0,12, 0,24 et 0,42 seconde. Le contact ne peut être résolu qu’une fois, à **0,24 seconde**, et seulement pour une cible encore valide, à portée et sur le même plan. La fin de l’action ramène le personnage à sa pose fixe ; la série ne boucle pas automatiquement.

La pause du lecteur intégré arrête l’action et le déplacement. Redessiner plusieurs fois le même état n’ajoute ni dégâts, ni contact, ni progression. Quitter une scène ou ouvrir le menu annule l’action en cours. Les frappes n’utilisent pas de munitions. Les coups de Dutch ne permettent pas de contourner les objectifs du contrepoids ou d’obtenir les impacts de la chasse initiale. La frappe du Hunter ne valide que l’objectif de corps-à-corps correspondant et conserve Dutch vivant.

La première recette navigateur a révélé un défaut de composition : le poing du Hunter passait au-dessus de Dutch. Le réglage final augmente uniquement la taille de Dutch cible pendant P12:2–4, garde ses pieds au sol et place l’effet de contact au visage. La portée du Hunter est réduite de 120 à **100 unités de jeu** pour éviter un contact logique au-delà du poing visible. Le joueur doit se rapprocher normalement ; aucune téléportation de combat n’a été ajoutée. La seconde recette vérifie cette correction dans les pixels du jeu.

### Flèche, désarmement et contrepoids

H15:0 réemploie le PNG de flèche explosive déjà présent comme projectile visible, avec une action de 0,75 seconde et un impact à 0,5 seconde. Les trois touches requises par la progression existante restent une règle de gameplay. Une cible absente ou trop éloignée ne consomme pas la réserve. **Le sprite d’arc et son geste complet restent manquants** ; le projectile seul ne les remplace pas.

Les entrées de fusil et de grenade sont neutralisées dans les phases de préparation, de retraite et de fuite où Dutch est désarmé. Le Hunter rejoint une distance de combat rapproché pendant le duel. Son mouvement dépend du temps de simulation et s’arrête avec la pause.

La revue indépendante a aussi identifié une régression de maîtrise : initialiser H13/H14/H16 avec une réserve nulle empêchait d’obtenir leur insigne historique « munitions ≥ 50 % ». L’initialisation antérieure est conservée pour cette comptabilité, tandis que le HUD affiche « — » et que les armes restent indisponibles. Un test exécute les vraies fonctions de chargement et de fin de ces trois chapitres, puis vérifie la maîtrise enregistrée ; le navigateur vérifie leurs entrées J/K et leur affichage.

Après le contrepoids, le Hunter prend sa pose affaissée à la position du tronc. La tête et le bras restent visibles, le bois couvre les jambes, et la cible ne suit plus Dutch pendant sa fuite. Dans la campagne Predator, le personnage reste immobilisé au sol ; **E active son bracelet à cet endroit**, sans déplacement vers l’ancien repère. La simulation et l’interaction normalisent aussi une ancienne position incompatible. Les identifiants de chapitres, d’objectifs et de sauvegarde sont conservés.

### Barrage

Les éclats sont émis par le même événement que le panache du tir, sur les trois plans du joueur en H08 et pendant les salves de présentation déterministes de P05. Leur image dérive, grandit puis s’efface pendant **0,42 seconde**. Ces effets ne changent pas les dégâts ni la progression et restent immobiles pendant la pause.

## Comptes et couverture

| Mesure | Candidate.7 | Candidate.8 |
|---|---:|---:|
| PNG indexés | 150 | **154** |
| PNG actifs | 148 | **152** |
| PNG sélectionnés par les sources jouables inspectées | 147 | **151** |
| Atlas dessinés | 2 | **4** |
| Cellules natives de ces atlas | 12 | **20** |
| Concepts sans ressource spécifique | 29 | **27** |

Les 151 ressources sélectionnées comprennent 149 ressources hors variantes de frappe et les deux nouvelles feuilles déclenchées par l’action. Deux PNG restent réservés à la galerie ; `dutch-river` reste un repli. Les six études archivées hors manifeste sont conservées.

La couverture exécute les branches de sélection sur **30 chapitres, 98 étapes, 191 variantes d’état et 24 échantillons de cinématiques**. Elle atteint les 20 cellules natives des quatre séries, avec une horloge d’action pour les frappes et une distance pour la marche/nage. Cette inspection de sources utilise des états synthétiques ; elle est distincte des parcours effectués dans le navigateur.

Deux concepts supplémentaires sont représentés : `forest_hit_splinters` possède un PNG propre ; `green_blood_wound` est un **composant peint** du Hunter vaincu. Aucun effet indépendant de sang projeté n’est livré. Le raccord H15:4/P12:5 appartient à la fin du duel et au début du compte à rebours, avec déduplication des ressources.

Le [rapport de couverture](SCENE_COVERAGE_CONTINUATION_20261207B.md) et son [registre JSON](SCENE_COVERAGE_CONTINUATION_20261207B.json) détaillent les **27 manques sur 246 concepts**. Les autres concepts peuvent être partiels, composites ou procéduraux. Ce décompte ne mesure pas un pourcentage d’achèvement artistique.

## Vérification de la livraison

- **129 tests moteur et packaging réussis**, zéro échec et zéro test ignoré sur le build final. Ils couvrent notamment les impacts uniques, la pause, les actions hors phase, le maintien en vie des protagonistes, le contrepoids, les maîtrises des chapitres désarmés, les replis d’image et l’exécution du sélecteur d’action dans le HTML livré.
- **Quatre contrôles d’assets réussis**, avec dimensions et transparence vérifiées. Les cellules de frappe et leurs points d’appui sont mesurés dans les PNG natifs.
- **Neuf scénarios navigateur réussis** dans le dossier autonome et le lecteur réellement préparé par `buildArchiveDlcFiles`, avec 18 captures plein écran et huit prélèvements de pixels du canvas. Ils vérifient les trois flèches, les quatre poses des deux frappes, la pause avant impact, le Hunter sous le tronc, l’activation du bracelet, les éclats, l’affichage à 390 pixels et les trois chapitres désarmés.
- **Un complément H15:3 réussi** montre les quatre poses de Dutch face au Hunter démasqué. Son rapport comporte trois contrôles, dont deux préparations reprises, six captures et quatre prélèvements de pixels. Il ne représente pas trois nouveaux scénarios indépendants.
- **154 WebP sans perte** sont livrés sans changement de dimensions. Le build compare les pixels visibles et tout le canal alpha aux PNG natifs. Le lecteur installé contient **162 fichiers**, dont ces 154 WebP.

Les sources sont restées stables pendant les deux recettes finales. Aucune exception JavaScript ni requête d’image en échec n’a été relevée. Les 14 rapports historiques contrôlés restent inchangés. Les premiers passages sont conservés avec leur ancien hash et leur défaut visuel identifié ; ils ne sont pas réattribués au build corrigé.

Le HTML final mesure **305 801 octets** ; ses images runtime occupent **146 913 330 octets**. SHA-256 du HTML :

```text
acab1fa9c7005914ad8626ae2e8229163c5754403fc5f651b0bd57b49131d48d
```

Les [reçus QA et commandes](../../qa/continuation-20261207B/README.md) indiquent les environnements exacts. La [synthèse machine](../../qa/continuation-20261207B/verification-summary.json) contient les empreintes des quatre nouveaux PNG/WebP et les comptes de livraison. Les captures finales sont dans `browser-duel-03` et `browser-human-unmasked-03`. Les passages 02 démontrent la correction du contact ; les passages 03 ajoutent la préservation des maîtrises sur le dernier HTML. Les tests locaux utilisent Node 24.22.3, Chromium 158.0.8127.0, Sharp 0.35.5 et Playwright Core 1.62.1 ; les contrôles GitHub sur le commit publié sont une preuve séparée.

## Limites et suite de production

**La validation artistique humaine et la fidélité canonique 1:1 restent à `false`.** Les formes hors champ, les appuis, les distances de jeu et la courte chorégraphie de frappe sont reconstruits. La pose vaincue est une image fixe, pas une animation de chute. Les effets de contact et les mouvements de fragments ne sont pas des poses dessinées supplémentaires.

L’arc improvisé et son geste, les mouvements restants des personnages, plusieurs accessoires de scènes et les 27 concepts listés dans la couverture restent à produire ou à mieux documenter. Les tubes détachés, le flash initial et l’onde de choc restent ouverts. Les anciens refus de génération n’ont pas été relancés dans ce lot.

Les vérifications portent sur des parcours ciblés, pas sur un parcours intégral des 28 chapitres de campagne. La vue mobile est inspectée dans un viewport de 390 pixels avec commandes clavier, sans essai sur appareil physique ni validation tactile. Aucun build local de production de l’application Next principale n’est revendiqué.

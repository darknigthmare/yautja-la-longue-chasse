# Inventaire courant admis — vocalisations et PHG V278

10 décembre 2026. L’inventaire courant reproduit exactement le candidat du
générateur officiel sur `648a12082152edb9309630912ac0dfdde391e50b`, arbre
`194970d69621a43be1657eae22d6634e564cdb39`. Deux revues indépendantes ont
contrôlé ses octets, ses sources et son ascendance avant cette admission.

## Production officielle et portée

- [Run 48503918465](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48503918465), tentative 1 ; job producteur `149004836012`.
- Artefact `16384680268`, conservé dans `official-artifact-648a1208.zip` : 1 310 730 octets ; SHA-256 `d0936c1e477b37c0699770585245be25e07142b897842187138b2aa7e59816a6`.
- Inventaire : **6 686 entrées**, 2 760 853 924 octets inventoriés ; JSON de 1 296 281 octets, SHA-256 `bcff72b31e1635e2fc471cc42f436b3e31f6e6c318f2d301a7ed08c09682cf88`.
- Différence depuis la précédente admission : **9 modifications**, aucun ajout ni retrait ; les 6 677 autres lignes conservent leurs objets Git.
- Empreinte indépendante des sources : **6 319 fichiers**, 202 390 450 octets, SHA-256 `7b5422f075f57b9807af7f7fd399d398797c08bc047e297643d571e4806ce48b`, identique au journal officiel.

Le producteur a réussi la génération, la reproduction, le contrôle des sources,
les régressions préalables et la publication de l’artefact. Sa dernière étape
échoue sur l’inventaire précédent encore commité : cette conclusion demeure
`failure` dans les preuves brutes. Elle ne constitue pas un succès du job entier.

Le reçu du générateur reste exactement `CANDIDATE_GENERATED_NOT_ADMITTED` et
`pending-independent-review`. La décision ultérieure, après les deux revues,
est portée uniquement par [admission.json](admission.json).

## Modifications vérifiées

Les quatre modules applicatifs sont `HuntCanvas`, `mimicryAudioV275`,
`sceneAudio` et `yautjaVocalAudio`. Les cinq autres lignes déclarées sont le
workflow Modular, le lanceur PHG, le test audio V275 et les deux documents
de suivi V275/V277. Chaque version modifiée a été recalculée directement
depuis ses octets et reliée à son objet Git.

Les deux nouveaux tests V278 sont inclus dans l’empreinte complète des sources
et exécutés par le lanceur PHG. Ils ne sont pas déclarés individuellement dans
V113 ; les revues conservent explicitement cette distinction.

## Conservation de l’historique

Les **40 fichiers** de la précédente admission `daca980d` sont archivés
octet pour octet dans `history/daca980d/`, avec leurs tailles, SHA-256 et objets
Git dans `previous-admission-archive.json`. Les archives antérieures, les
preuves cliniques, `post-admission-v274/` et l’inventaire du 3 novembre restent
inchangés. Les 37 têtes de PR de l’admission précédente restent conservées
par ascendance à travers son producteur, la consolidation #311 et cette source.

## Qualification PHG distincte

Le [complément de qualification](phg-v278-qualification/qualification.json)
conserve les résultats sur la même source applicative : **227/227 tests locaux**,
**16/16 contrôles navigateur natifs**, calibration Web Audio avec une seule
lecture et 36 contrôles de pixels dans quatre visions. Le ZIP navigateur brut,
les rapports et les empreintes des sources sont conservés dans ce sous-dossier.

Le premier timeout local de 100 secondes et les deux essais navigateur locaux
interrompus restent dans le lot initial V278. Le passage complet de 163,51
secondes et la réussite du navigateur GitHub sont de nouvelles preuves datées,
sans réécriture des tentatives précédentes.

Le [workflow Modular complet](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48503918686)
a terminé ses quatre jobs avec succès sur cette source : **672/672 tests**
(231 + 199 + 227 + 15), typage des graphes de combat et d’interface d’arsenal,
lint sans avertissement, parcours PHG et réceptions The Isles. Ses métadonnées
et son journal brut sont conservés dans `phg-v278-qualification/modular-ci/`.

Ces recettes montent le vrai HuntCanvas et le callback de sauvegarde du
GameClient dans des rencontres contrôlées. Elles ne constituent pas une
traversée complète de campagne ni une validation de manette physique. Les
cinq images V275 restent `generated-unvalidated` et `not-certified-1-to-1`.

Le commit d’admission doit encore passer les contrôles de PR avec cette
référence. L’inventaire ne vaut ni fusion, ni déploiement, ni validation 1:1.
Les 11 exclusions V17 précédentes restent énumérées dans `admission.json`.

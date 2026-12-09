# Réserves : continuité médicale V1

## Périmètre du 8 décembre 2026

Ce complément relie les nouvelles sorties des Réserves au dossier médical
`prostheticsV1` déjà utilisé par l’infirmerie et la Maison des soins. Le bureau
de préparation engage explicitement `medicalRules: 'recovery-v1'` avec ses
règles de terrain existantes. Les anciennes commandes et sorties conservent
leur contrat de départ, sans blessure ni ralentissement ajoutés rétroactivement.

Il s’agit d’une règle originale de la campagne. Ce document n’affirme aucune
interdiction universelle yautja des prothèses ou des augmentations.

## Règles jouées

- Le départ fige le propriétaire, la révision du dossier, le mode de récupération,
  l’instant de départ et le facteur de marche. Un dossier étranger, invalide ou
  d’une version future refuse le départ avant toute dépense.
- Une mise hors combat réellement produite par la simulation, avec zéro point
  de vie, ajoute un traumatisme sérieux du tronc. Aucune localisation de coup
  n’étant établie par ces combats, ils ne produisent aucune amputation.
- L’événement utilise l’identité de la sortie et son temps simulé. Réessayer la
  dernière écriture ou recharger ne crée pas une deuxième blessure.
- Le bilan de chasse, les compagnons, les captures et le dossier médical sont
  écrits ensemble. Un bilan amputé de son dossier, une blessure inventée ou une
  modification des paramètres de départ est refusé par le writer qui rejoue
  les commandes de simulation. Une écriture échouée garde l’état précédent.
- La marche suit les limites médicales existantes : au plus 6 % de gêne,
  ramenés à 3 % après stabilisation, et aucune gêne en récupération assistée.
  Le facteur est appliqué à la vitesse de base de chaque trame. Les montures,
  esquives, sauts et traversées en canopée gardent leur portée.
- Le dossier ne peut pas être modifié pendant une nouvelle sortie active.
  Après le retour, le bilan indique le traumatisme et les lieux de soins.
  L’archivage permet de reprendre le parcours vers l’infirmerie ou la Maison
  des soins. Les soins essentiels existants restent gratuits.
- Ce complément ne retire ni honneur, ni rang, ni estime traditionnelle et
  n’ajoute aucun coût médical au bilan. Les règles de chasse et les sanctions
  pour actes de chasse déjà présents restent celles du système existant.

## Fichiers et contrats

| Fichier | Responsabilité |
| --- | --- |
| `app/game/systems/reserveHuntMedicalV1.ts` | Vue médicale, instantané versionné, validation, événement de retour déterministe. |
| `app/game/systems/reserveHuntV1.ts` | Commande explicite de départ, bilan atomique, verrou pendant la sortie, comparaison du dossier dans le successeur de sauvegarde. |
| `app/game/systems/reserveHuntSimulationV1.ts` | Instantané optionnel et vitesse de marche dans l’ancien terrain. |
| `app/game/systems/reserveHuntSimulationV2.ts` | Vitesse de marche dans le terrain hybride, traversées essentielles préservées. |
| `app/game/ReserveHuntCommandV1.tsx` | Information avant le départ et au bilan, activation du contrat sur les nouveaux départs. |
| `tests/reserve-hunt-medical-v1.test.mjs` | Simulation réelle, writer, import/rechargement et soins existants. |

## Vérification réalisée

Les tests utilisent les modules de production. Les états médicaux préexistants
sont des données de départ déclarées ; les nouvelles mises hors combat,
extractions, commandes et écritures sont obtenues par les systèmes réels.

```sh
node --experimental-strip-types --test --test-reporter=spec tests/reserve-hunt-medical-v1.test.mjs
node --experimental-strip-types --test --test-reporter=spec tests/reserve-hunt-campaign-v2.test.mjs
node --experimental-strip-types --test --test-reporter=spec --test-concurrency=1 tests/reserve-hunt-v1.test.mjs tests/reserve-hunt-canopy-campaign-v1.test.mjs
node_modules/.bin/eslint app/game/ReserveHuntCommandV1.tsx app/game/systems/reserveHuntMedicalV1.ts app/game/systems/reserveHuntV1.ts app/game/systems/reserveHuntSimulationV1.ts app/game/systems/reserveHuntSimulationV2.ts tests/reserve-hunt-medical-v1.test.mjs
git diff --check
```

Résultats : **8 nouveaux tests et 24 tests existants réussis**, ESLint ciblé et
contrôle du diff réussis. Les deux terrains sont couverts pour la mise hors
combat, l’échec d’écriture, la reprise, l’unicité du traumatisme et le soin
gratuit. Les départs hybrides avec canopée conservent l’instantané médical.
Les anciennes sorties restent compatibles. La suite nouvelle est inscrite dans
le workflow de régression Réserves.

Ces contrôles établissent le comportement des systèmes et de la sauvegarde.
Ils ne constituent pas une preuve de clics dans GameClient, une validation
artistique, une mesure de performance ou un build de production. Le parcours
visuel complet vers le poste médical reste à vérifier sur la branche intégrée.
Le contrôle global `tsc --noEmit --incremental false` a été tenté dans le
worktree, puis interrompu par le système avec le code 137 sans diagnostic ;
aucun succès de typecheck global n’est donc revendiqué ici.

## Complément du 9 décembre 2026 — ouvrir le diagnostic sur la blessure

Le panneau ouvrait toujours le bras gauche, y compris au retour d’une Réserve
avec un traumatisme du tronc. Le joueur rencontrait alors d’abord une zone saine
et sa proposition de remplacement volontaire. À chaque ouverture, le diagnostic
sélectionne désormais une zone qui nécessite effectivement un soin. Une blessure
non stabilisée passe avant une blessure stabilisée ; à état équivalent, une perte
de membre encore sans reconstruction est prioritaire. Après traitement et
réouverture, le diagnostic suit la prochaine zone à soigner. Les choix manuels
restent conservés tant que le panneau reste ouvert.

`playerProstheticsCareSlotV1` ne fait qu’examiner le dossier validé. Ouvrir le
panneau ne dépense aucune marque, ne change pas l’historique et ne modifie pas
les facteurs de déplacement V1. Cette séparation conserve le contrat déjà figé
par une sortie des Réserves en cours. Un dossier étranger, invalide ou d’une
version future ne fournit aucune blessure déduite.

### Référence culturelle vérifiée

La rubrique **Bionic DLC Pack** du [site officiel d’IllFonic](https://predator.illfonic.com/),
consultée le **9 décembre 2026**, décrit des chasseurs survivant à leurs blessures
et nécessitant des prothèses cybernétiques. Ce précédent de *Predator: Hunting
Grounds* appuie la reconstruction après blessure. Il n’établit pas une interdiction
universelle des augmentations volontaires. La défiance traditionaliste locale,
son exemption Bad Blood et son absence d’effet sur le rang restent des règles
originales de ce clan dans le jeu.

### Vérification du complément

- **31 tests de comportement réussis** : dossier médical, accès situés,
  transactions, persistance et continuité médicale des deux terrains des Réserves.
- **13 contrôles dans Chromium 158 réussis** avec le panneau React réel, les
  vrais résolveurs de proximité et le writer de campagne : zone blessée à
  l’ouverture, zone restante après réouverture, choix manuel, refus hors poste,
  soin gratuit, pose élective au clan, paiement, honneur/rang et rechargement.
- ESLint ciblé et contrôle du diff réussis. La capture du résultat a été examinée.

Les positions et les blessures de la recette du panneau sont des données de
départ déclarées. Ces résultats ne remplacent ni un trajet complet du GameClient,
ni la qualification de la compilation de production, ni l’examen artistique
des sprites de prothèses encore `reference-only`.

Preuves : [vérification et empreintes](evidence/prosthetics-triage-20261209/verification.json),
[rapport navigateur](evidence/prosthetics-triage-20261209/report.json),
[journal des 31 tests](evidence/prosthetics-triage-20261209/tests.log),
[capture du résultat](evidence/prosthetics-triage-20261209/clan-panel-result.png).

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/player-prosthetics-v1.test.mjs tests/player-prosthetics-campaign-v1.test.mjs tests/reserve-hunt-medical-v1.test.mjs
node scripts/qa-player-prosthetics-panel-v1.mjs
node_modules/.bin/eslint app/game/ProstheticsWorkshopPanelV1.tsx app/game/systems/playerProstheticsV1.ts tests/player-prosthetics-v1.test.mjs scripts/qa-player-prosthetics-panel-v1.mjs
```

La recette navigateur accepte `CHROMIUM_EXECUTABLE` et
`YAUTJA_QA_CHROMIUM_PACKAGE` pour utiliser le runtime provisionné ; la seconde
variable pointe vers son module d’entrée JavaScript lorsque le paquet utilise
uniquement des exports ESM.

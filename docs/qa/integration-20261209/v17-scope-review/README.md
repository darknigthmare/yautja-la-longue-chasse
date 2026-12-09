# Périmètre du candidat V113 et preuve distincte d’abordage V17

## État de cette revue

Revue du **9 décembre 2026**, portant sur le commit publié
`4be0fc43143527d56f9b1b6400baa9640f840259`, arbre
`5b142f0c6db76ef75bd6cf500ad639f64e0b0a5a`. Les lectures et comparaisons utilisent
ses objets Git exacts. Le [rapport détaillé](review.json) conserve les tailles,
SHA-256 et identifiants de blobs des sources examinées.

Le [run officiel 48281112313](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48281112313)
a échoué pendant la génération : `lstat` ne trouve pas
`art-source/predator-badlands/screen-20261209/generation.json` dans le checkout
du runner. Le [journal brut](failed-generator-4be0fc.log) est conservé sans
réécriture. Cette erreur de matérialisation ne prouve pas l’absence du fichier
dans Git et n’est pas une erreur V17.

L’[artefact 16272062690](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48281112313/artifacts/16272062690)
a été inspecté localement : ZIP de **715 509 octets**, SHA-256
`86866a1863b91366aa540264d7a8cf22f84fe1cb7e8ba2f620c819a1dce38e8f`,
CRC intègres pour ses cinq entrées. Le digest correspond aux métadonnées
officielles transmises par le coordinateur ; cette revue n’a pas interrogé
elle-même l’API GitHub. Le ZIP contient le journal d’échec et les pièces de
matérialisation, **aucun candidat d’inventaire et aucun reçu du générateur**.
Aucune admission n’est donc possible sur ce run.

## Contrat et frontière V17

L’admission précédente définit son périmètre comme les entrées V113 déclarées,
sans qualification du dépôt entier, du gameplay, du navigateur, du build ni
de l’art. Le README d’admission et le protocole de production V113 conservent
la même limite. `snapshotRuntimeV112` énumère tous les fichiers actuels de
`app/` ; `snapshotRuntimeV113` ajoute les ressources et qualifications déclarées,
ainsi que les vrais imports relatifs des recettes retenues.

Les **2 402 `sourceInputs`** ne contiennent aucun chemin d’abordage. Les
déclarations publiques V113 n’en contiennent pas non plus. Le précédent
inventaire comptait 43 chemins d’abordage, tous dans `app/` : ses PNG et ses
recettes propres n’étaient déjà pas dans le gel déclaré.

| Élément V17 | Couverture attendue par le générateur et les déclarations de `4be0fc4` |
| --- | --- |
| Catalogue et modules dans `app/` | Inclus par l’énumération de toutes les sources applicatives. |
| Cinq PNG de `public/game/ships/boarding-v17/` | Hors inventaire déclaré. |
| Recette `scripts/qa-ship-boarding-v17.mjs` et fixture correspondante | Hors inventaire déclaré. |
| Trois suites atmosphère, reprise des dangers et protection V17 | Hors inventaire déclaré. |
| Manifeste artistique et provenance V17 dans `production/` | Conservés dans leur dossier propre, hors inventaire déclaré. |
| `tests/hunt-physical-signatures-integration-v1.test.mjs` | Source explicitement déclarée, pour son contrôle ciblé des dessins. |

Cette frontière ne contredit pas le contrat restreint existant. Elle doit
cependant rester explicite dans une future admission : le candidat ne pourra
pas être présenté comme un gel complet du lot V17. Une telle extension exige
de déclarer les sources et ressources supplémentaires et de produire un
nouveau candidat officiel. Les rapports et captures de qualification restent
des résultats distincts, pas une preuve automatiquement apportée par le gel.

La table décrit le résultat **attendu** du générateur relu ; elle ne prétend
pas inspecter un inventaire produit par ce run, puisqu’il a échoué.

## Ressources et portée de la preuve V17 historique

Les cinq PNG du commit examiné correspondent exactement aux tailles et
empreintes du manifeste `production/ship-boarding-v2-20261207/art-v17/manifest.json` :
**7 309 484 octets** au total. Il s’agit d’une conservation des fichiers,
sans nouvelle inspection visuelle ni approbation artistique. Leur statut reste
`pending-human-review`.

La preuve `production/ship-boarding-v2-20261207/qa-v17/validation.json` référence
51 empreintes de sources. À `4be0fc4`, **38 restent identiques et 13 ont changé** :

- le workflow d’abordage, `HuntCanvas.tsx`, `ShipBoardingV1.module.css` et
  `shipBoardingArtV17.ts` ;
- les systèmes `shipBoardingNativeResumeV13`, `shipBoardingNativeResumeV14` et
  `shipBoardingNativeSessionV13` ;
- les tests de mission au gantelet, de sauvegarde d’exploration, d’aide au saut,
  de propriétaire de campagne d’abordage, de règlement de cette campagne et
  de passage du voyage spatial à l’abordage.

Le détail des 51 comparaisons est dans le JSON. Le champ historique
`currentSourcesMatch: true` décrit les sources lors de cette ancienne recette ;
il ne qualifie pas la tête consolidée. Ses images et résultats restent une
preuve de cette version antérieure, sans réétiquetage.

La [preuve des signatures physiques](../../../gameplay/physical-signatures-integration-v1.md)
porte sur les vrais dessins du sac Feral et des poses captives, avec un raster
contrôlé et la restauration du contexte. Elle ne remplace ni la recette
navigateur V17 complète ni une validation artistique.

## Doctrine médicale et derniers manques

La relecture du code confirme les huit points suivants ; elle n’ajoute aucune
nouvelle recette ni qualification :

1. Les soins essentiels sont gratuits à l’infirmerie du vaisseau et au poste réel de la Maison des soins, avec proximité réévaluée à chaque intervention.
2. La pose volontaire est limitée à l’atelier du clan, avec consentement explicite et coût annoncé ; les soins ne perdent ni honneur ni rang.
3. La première pose élective par zone retire 4 points de relation traditionaliste locale, sauf statut Bad Blood déjà établi ; ce choix ne crée pas ce statut.
4. Cette sanction est une coutume originale du clan : le précédent officiel Bionic appuie la reconstruction, pas une interdiction universelle yautja des implants volontaires.
5. Blessures et interventions persistent ; les blessures fraîches passent en premier, les actions essentielles restent disponibles et la gêne de marche est bornée à 6 %, puis 3 % après stabilisation, ou nulle en mode assisté.
6. La perte du bras droit est déjà reliée à l’attaque anatomique annoncée du Gardien en mode sévère ; les dégâts génériques et la défaite en Réserve n’inventent aucune amputation.
7. Il reste à jouer le trajet GameClient complet : vraie blessure, retour, déplacement au poste, soin sans fonds, rechargement et reprise de chasse, puis l’électif consenti et son exemption Bad Blood.
8. Il reste à produire et intégrer un premier membre prothétique modulaire visible, actuellement `reference-only`, puis à étendre les blessures localisées seulement avec des attaques anatomiques réellement décrites.

Les références culturelles, les règles de récupération et les limites des
31 tests et 13 contrôles du panneau sont conservées dans la
[continuité médicale V1](../../../gameplay/reserve-hunt-medical-v1.md).
Le présent document ne modifie aucun reçu historique ni aucune admission.

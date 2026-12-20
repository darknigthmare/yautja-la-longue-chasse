# SPEE V1.1 — Audit technique ciblé
17 décembre 2026. Lecture seule, aucun test exécuté.

## Révisions observées
- Yautja_Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f
- La Longue Chasse : d9d23e0ecc69d9c695de9da8afa4c85cd1298189

## Matrice de réutilisation
| Fichier consulté | Blob SHA | Constat | Décision proposée |
|---|---|---|---|
| Base/docs/INTEGRATION.md | 9cbfda641283a8ffb80b566b8ad290f1d11c04b2 | snapshot-v1, resolveLocal, export hors ligne | adaptateur documentaire, aucun écrasement des saves |
| app/game/systems/planetaryOrbitV1.ts | e85b7fc4fd96470e286f1d7c72e2c083e2aabaeb | projection absolue, phases solaires, parents, validation | réutiliser horloge et phases, séparer coordonnées physiques |
| app/game/systems/planetaryDestinationsV1.ts | 49df0e7c3c2c35499eb43b2a098dfc16fa71fa00 | bodyId, systemId, access, missionId, surface | extension par composition, ne pas renommer |
| package.json | 5d235029e05e58648c973ded74e7a4bf3d7201eb | Node 24, vinext, Vite desktop, audits | conserver chaînes de build et tests |

## Contrats à préserver
- PlanetaryAccessV1 : campaign-hunt, survey-expedition, orbital-only. Un profil de surface null ne doit pas déclencher une descente automatique.
- PlanetaryDestinationV1 : bodyId, systemId, name, bodyType, biome, origin, access, missionId, surface, accessReason. Les destinations du module sont project-original.
- Les commentaires mentionnent 44 identités historiques et 40 profils de reconnaissance récupérés ; ne pas assimiler ces nombres au total actuel.
- Exemples de liaisons existantes : planet-oseris-iv / jungle-vey ; planet-nivalis-k / ice-cryostalker ; planet-cinder-12 / volcano-bad-blood ; planet-pelagos-m / ocean-leviathan. giant-boreal et station-pilgrim-relay ont missionId null dans les identités historiques.
- PlanetaryOrbitalMotionV1 : periodGameMs, direction, parentBodyId, satelliteRadius, dayLengthGameMs, dayPhaseDegrees, seasonPhaseDegrees, axialTiltDegrees. Les rayons de carte sont normalisés ; ne jamais les interpréter comme mètres. La validation actuelle limite l'inclinaison axiale à 45 degrés : ne pas modifier silencieusement ce contrat pour les mondes SPEE extrêmes.
- projectPlanetarySystemV1 est une projection absolue depuis le temps actif sauvegardé, sans mutation ni horloge murale ; rejette doublons, cycles et parents absents. Préserver ces invariants.
- Base : resolveLocal peut renvoyer plusieurs correspondances. Ne pas choisir arbitrairement la première. Épingler commit et dataset_sha256. L'export documentaire ne certifie pas les assets. Les créations propres aux projets et fan sont exclues par défaut selon la documentation ; vérifier les options réelles avant import.

## Plan de vérification avant développement
| ID | Action | Critère |
|---|---|---|
| AUD-01 | Inventaire Git complet des deux arbres et branches utiles | chemins, SHA, taille, statut |
| AUD-02 | Retrouver ébauche Terre et Excel | fichier identifié, version, provenance |
| AUD-03 | Recenser tous bodyId et missionId | zéro collision, accès conservés |
| AUD-04 | Lire horloge et sauvegardes | unités et migrations documentées |
| AUD-05 | Examiner PR350 et The Isles | points d'entrée et tests identifiés |
| AUD-06 | Examiner manifests vaisseaux et sprites | correspondances asset/local/base |
| AUD-07 | Baseline Node 24 | lint, typecheck, build et tests enregistrés |
| AUD-08 | Export Base hors ligne | hash et résolution des inconnus vérifiés |
| AUD-09 | Comparer Bible et Excel | écarts classés, aucune suppression automatique |
| AUD-10 | Captures ingame de référence | 16:9, version, scène, caméra, preuve |

Commandes candidates existantes : npm run lint ; npm run typecheck ; npm run build ; npm run ships:audit ; npm run ship-interior:audit ; npm run ship-interior:v22:audit ; npm run sprites:qa ; npm run test. Ne pas prétendre qu'elles passent avant exécution. Le script test lance aussi le build ; prévoir ressources et durée. Pour le référentiel : npm run check puis node scripts/export.mjs --consumer yautja-la-longue-chasse --out /tmp/yautja-base.snapshot.json.

## Blocages et limites
Lecture ciblée, pas de clone intégral ni de tests. Excel et ébauche Terre non inspectés ; PR350 non lue en détail. Pas de preuve d'installation runtime de Base. Pas de captures ingame. Les décisions de composition et séparation des coordonnées sont des propositions. V1.2 : définir contrats physiques et adaptateurs versionnés sans modifier les registres existants.

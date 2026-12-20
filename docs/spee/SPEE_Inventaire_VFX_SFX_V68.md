# SPEE V6.8 — Inventaire VFX/SFX

Statut : spécification, 18 décembre 2026. Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Source native : tests/audio-manifest.test.mjs. Tests lus, non exécutés. Excel et fichiers audio réels non inspectés.

## Registre natif
59 slots SFX déclarés, 11 ambiances, 9 musiques. Les slots sont optionnels et ne prouvent pas la présence d'un fichier.

- UI : ui, select, objective, victory, defeat.
- Locomotion : jump, footstep, canopy-grab, canopy-release.
- Combat : slash, plasma, hit, netgun, snare, enemy-alert, weapon-switch.
- Équipement : scan, cloak-on, cloak-off, mask-on, mask-off, mask-flash, medicomp, armor-repair.
- Capsule : pod-arm, pod-cancel, pod-detonate.
- Rites et terrain : ceremony-rack, ceremony-cohort-response, trophy, field-work, field-secure.
- Vide : vacuum-step, vacuum-impact, vacuum-energy, vacuum-field-warning, vacuum-field-active, vacuum-field-clear.
- Voix : yautja-click, yautja-growl, yautja-roar, yautja-pain, yautja-breath ; trois prises 01/02/03 pour chacune.
- Mimicry : mimicry-congo-releve, mimicry-congo-pirogue, mimicry-congo-guetteur.

Le test prévoit exclusion des fichiers vides, priorité au fichier réel sur missing.txt, ordre OGG/MP3/WAV dans la fixture, empreintes de contenu, publication atomique, conservation du manifeste précédent si échec de renommage. Ne pas assimiler les octets de fixture à un enregistrement valide.

## Matrice de production proposée
| Famille | VFX | SFX | Priorité |
|---|---|---|---|
| Biomask | transition vision, buée, fissures | connexion, fuite d’air | P0 |
| Camouflage | distorsion, perturbation eau | activation, désactivation | P0 |
| Plasma | charge, projectile, impact | charge, tir, impact | P0 |
| Locomotion | poussière, feuilles, éclaboussures | pas par matériau | P0 |
| Vaisseau | propulsion, rentrée, train | moteur, sas, vibrations | P0 |
| Medicomp | interface et soin | douleur, mécanisme | P1 |
| Faune | traces, souffle, eau | cris, déplacements | P1 |
| Xénomorphes | résine, acide | vocalisations, impacts | P1 |
| Atmosphère | nuages, pluie, foudre | vent, orage | P1 |
| Architecture | panne, étincelles, fumée | machines, portes | P1 |
| Civilisations rares | selon preuves | selon preuves | P2 |

## Contrat candidat
EffectDefinition : id stable, continuity, sourceRefs, representation, eventId, material, duration, attachmentSocket, assetHash, rightsStatus, fidelityStatus. EffectInstance : instanceId, eventId, tick, worldKey, pose, medium, seed. Événement logique unique ; rendu et son indépendants. Les événements ponctuels ne sont pas rejoués après chargement ; les boucles persistantes reprennent leur état. En vide aucun son aérien externe ; transmission structurelle, radio ou son d'interface explicitement distingués. Réutiliser les slots natifs via adaptateur, ne pas renommer les IDs. Les effets non attestés sont originaux. Les variantes cosmétiques ne dupliquent pas les événements.

## Critères ouverts

- FXINV-01 — Identité et provenance : ouvert.
- FXINV-02 — Droits de redistribution : ouvert.
- FXINV-03 — Inventaire physique et hash : ouvert.
- FXINV-04 — Décodage audio réel : ouvert.
- FXINV-05 — Correspondance événement/slot : ouvert.
- FXINV-06 — Synchronisation avec ticks : ouvert.
- FXINV-07 — Aucun doublon au rechargement : ouvert.
- FXINV-08 — Boucles persistantes : ouvert.
- FXINV-09 — Spatialisation et milieu : ouvert.
- FXINV-10 — Camouflage et eau : ouvert.
- FXINV-11 — Transitions biomask : ouvert.
- FXINV-12 — Comparaison multivue : ouvert.
- FXINV-13 — Accessibilité flash et volume : ouvert.
- FXINV-14 — Budget GPU/audio mesuré : ouvert.
- FXINV-15 — Non-régression des modes natifs : ouvert.

Prototype proposé : Jungle Hunter, Verdant, vaisseau natif. Aucun asset produit ni test exécuté.

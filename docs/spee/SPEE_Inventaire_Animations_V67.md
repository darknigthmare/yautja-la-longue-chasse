# SPEE V6.7 — Inventaire des animations

## Sources et état
- Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f.
- Jeu : d9d23e0ecc69d9c695de9da8afa4c85cd1298189.
- Source inspectée : [hunterSpriteMotion.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/app/game/hunterSpriteMotion.ts).
- Adaptateur pur sans mutation gameplay ni interpolation. Postures stand/crouch/air, phases locomotion/hold/startup/active/recovery/hitstun/blockstun/capture/knockdown/ko. Horloges action-phase, cloak-phase, throw-phase, observed-entry. Projections TH_F V109 et TH_B V112, clips victimes indépendants. Effets simultanés ne remplacent pas une attaque. Le curseur de présentation n'est pas sauvegardé dans PIT. Le commentaire exclut l'invention de clips de réception, course et backstep discret. Timing historique projection 7/2/21, ne pas appliquer à toutes les recettes.
- Disponibilité des fichiers et réussite des tests non vérifiées. Excel non lu. Aucun changement GitHub.

## Matrice de production candidate
Toutes les lignes ci-dessous sont des besoins à rapprocher des fichiers existants, pas des absences confirmées.

| Famille | Actions | Priorité | État physique |
|---|---|---|---|
| Locomotion | idle, marche, course, sprint, recul, strafe, accroupi | P0 | À vérifier |
| Predkour | saisie branche, montée, traversée, descente, réception | P0 | À vérifier |
| Combat | anticipation, contact, récupération, garde, esquive, réaction | P0 | À vérifier |
| Biomask | déverrouillage, retrait, pose, chute, récupération | P0 | À vérifier |
| Plasmacaster | déploiement, orientation, recul, rangement | P0 | À vérifier |
| Vaisseau | rampe, siège, commandes, sortie, EVA | P0 | À vérifier |
| Aquatique | entrée, nage, plongée, remontée | P1 | À vérifier |
| Medicomp | sortie, application, réaction, rangement | P1 | À vérifier |
| Mandibules | repos, clic, cri, respiration | P1 | À vérifier |
| Dreadlocks | inertie, collisions, repos | P1 | À vérifier |
| Trophées | prise, transport, présentation | P1 | À vérifier |
| Prothèses | articulation, pose, réparation | P2 | À vérifier |
| Compagnons | repos, marche, course, suivi, attaque, rappel | P1 | À vérifier |
| Montures | montée, déplacement, descente | P2 | À vérifier |
| Faune | locomotion par anatomie, fuite, alimentation, repos | P1 | À vérifier |
| Humains | locomotion, interactions, travail, réactions | P1 | À vérifier |
| Architecture | portes, ascenseurs, fenêtres, machines | P1 | À vérifier |
| Véhicules | roues, suspension, ailes, train, sas | P1 | À vérifier |

## Contrat candidat
AnimationKey = identité + continuité + morphologie + action + posture + perspective + orientation + variante fonctionnelle. Séparer clip, événement logique, rig, source et instance. Enregistrer durée, fréquence, contacts, sockets, root motion, hash, droits, provenance, preuve de rendu. Les animations 2D restent indépendantes; ne pas fabriquer les vues manquantes par étirement ou miroir non validé. En 3D, retarget uniquement si squelette et limites compatibles. FPS : bras et équipement dédiés si nécessaire, même événement logique que TPS. Les animations PIT restent sur leur horloge native; aucun changement de frame data pour adapter un clip. Les mouvements d'exploration utilisent leur propre horloge et leurs collisions.

## Contrôles ouverts
- ANINV-01 — Identité et continuité stables : ouvert.
- ANINV-02 — Inventaire physique par chemin et hash : ouvert.
- ANINV-03 — Références multiples et droits : ouvert.
- ANINV-04 — Postures et orientations indépendantes : ouvert.
- ANINV-05 — Timing PIT inchangé : ouvert.
- ANINV-06 — Contacts pieds et mains : ouvert.
- ANINV-07 — Synchronisation FPS/TPS : ouvert.
- ANINV-08 — Morphologies incompatibles dédiées : ouvert.
- ANINV-09 — Équipements et sockets synchronisés : ouvert.
- ANINV-10 — Transitions biomask et camouflage : ouvert.
- ANINV-11 — Projection et victime synchronisées : ouvert.
- ANINV-12 — Monture et cavalier synchronisés : ouvert.
- ANINV-13 — Animation hors écran sans mutation logique : ouvert.
- ANINV-14 — Sauvegarde et reprise sans duplication : ouvert.
- ANINV-15 — Captures reproductibles et validation humaine : ouvert.

## Suite
V6.8 : inventaire VFX/SFX, événements, provenance et raccordements.

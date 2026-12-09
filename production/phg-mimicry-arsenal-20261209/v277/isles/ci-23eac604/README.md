# The Isles V277 — deuxième qualification isolée

Source : `23eac60471f9ecd7cf9cbea5b546ed083bd89162`, [run 48417844893](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48417844893).

- Receveur : 13/13, [artefact 16341397870](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48417844893/artifacts/16341397870).
- Multiclient : 6/21, [artefact 16339273963](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48417844893/artifacts/16339273963).

Les fichiers `*-verification.json.gz` contiennent les octets exacts des rapports originaux, compressés sans perte. `reports.json` conserve les empreintes des ZIP officiels, des rapports décompressés et des fichiers compressés. Les deux ZIP correspondent aux métadonnées GitHub vérifiées. Les captures et journaux complets restent dans les artefacts officiels.

Le calcul initial d'intersection de 267,4487 ms est **rejeté** : la position audio distante comprend un offset de rattrapage qui n'a pas été joué sur ce client. Les rendus montrent chaque paire locale/distante active, mais ne permettent pas cette conclusion sur les quatre canaux. L'instant exact des readbacks de l'ancienne assertion est inconnu. Le résultat original reste 6/21.

Le correctif QA arme un témoin borné avant la première entrée vocale et exige un rendu terminé, les canaux et visages attendus, la même identité de paquet de l'émetteur au récepteur et une intersection positive calculée depuis des débuts de lecture réellement observés. Les bridges après émission/réception doivent attester les reçus actifs ; un démarrage asynchrone nécessite deux images actives distinctes. Dix contrôles d'intégrité passent, dont le faux recouvrement par offset et le cas asynchrone, avec une relecture indépendante. La recette navigateur corrigée devra être exécutée sur sa propre tête.

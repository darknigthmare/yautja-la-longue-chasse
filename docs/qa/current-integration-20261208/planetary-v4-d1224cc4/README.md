# Preuves officielles — rencontres V4, source d1224cc4

Source `d1224cc4a2b20de44df9972c663fe23a199b0552` ; run `48798757627` ; tentative `1` ;
job `150030798613` ; artefact `16530656146`.

`official-artifact.zip` conserve les octets exacts vérifiés contre les métadonnées
GitHub et leur CRC. `artifact-extraction.json` fixe les membres et leurs empreintes.
`official-api-evidence.json` et `official-job.log.gz` conservent la provenance et
le journal intégral, avec son reçu. Le reçu brut est un membre officiel du ZIP, préservé exactement.

Les trois revues et leurs scripts sont conservés sans réécriture après exécution.
`review-input-map.json` indique les emplacements des entrées publiées ; reproduire
une revue nécessite un espace de travail distinct, les objets source exacts et les
preuves brutes. Aucun script de revue ne lance le générateur d'inventaire.
Les scripts gardent leurs chemins et conditions d'origine : notamment le programme
racine exige un checkout propre sur d122 et emploie les chemins absolus de l'espace
de revue. Leur portabilité n'a pas été qualifiée. Une reproduction nécessite des copies
isolées et une adaptation explicite des chemins, sans modifier les sources historiques
conservées ici ; les lectures API indépendantes restent des pièces séparées. La carte
indique aussi l'extraction exacte du candidat d002 et l'argument `--d002-inventory`
attendus par la revue secondaire.

`source-ci-summary.json` décrit chaque contrôle et le commit réellement exécuté.
`source-proof-manifest.json` fixe les octets des archives officielles, rapports,
JUnit et journaux retenus. Les archives conservent aussi leurs captures brutes ;
aucune réécriture ou duplication de chaque capture n'est nécessaire pour établir
la traçabilité. Les copies de code de diagnostic éventuelles sont archivées en gzip
pour rester hors compilation TypeScript, sans modifier tsconfig ni une garde.
`ci-source/second-producer-corroboration.json` et son journal intégral compressé
conservent le second producteur intérieur : il écrit le même candidat, puis refuse
l'ancien inventaire engagé. Son ZIP n'a pas été téléchargé ; aucune égalité de ses
octets ZIP n'est revendiquée. Le candidat admis reste exclusivement rattaché au
premier producteur raccords identifié ci-dessus.

`historical-d002/` conserve séparément les quatre archives officielles de la première
source : trois archives planétaires et le candidat qui n'a jamais été admis pour
l'application corrigée. Leurs échecs et réussites gardent cette portée historique.
Le nouveau contrôle d'inventaire après admission reste en attente au gel documentaire.

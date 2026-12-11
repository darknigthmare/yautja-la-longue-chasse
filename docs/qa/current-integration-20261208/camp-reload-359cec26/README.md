# Preuves officielles — source 359cec26

Source : `359cec2608c572e363d158f4eb7e42177fb87166`. Producteur : run `48769284754`, tentative `1`,
job `149928950765`, artefact `16519706915`.

`official-artifact.zip` conserve les octets téléchargés et vérifiés contre l'empreinte GitHub.
`artifact-extraction.json` indique les membres exacts, leurs empreintes et le contrôle CRC.
`official-api-evidence.json` conserve les métadonnées consultées.
`official-job.log.gz` conserve le journal intégral ; `official-job-log-receipt.json` en fixe l'empreinte.
L'inventaire extrait est copié sans réécriture à la racine du dossier d'admission.
L'archive ne contient aucun reçu brut. Le reçu conservé est explicitement dérivé du journal et du ZIP officiels, avec la fonction bornée inchangée.

`review-candidate.py` relit ces preuves et les objets Git. Il ne lance pas le générateur.
Son premier argument permet d'indiquer le dépôt local. La revue secondaire a été effectuée
indépendamment ; le dossier contient ses octets exacts et la revue principale séparée.
`secondary-review-candidate.py`, sa première tentative et `root-review-candidate.py`
conservent leurs sources exactes, avec les instantanés API propres à chaque relecteur.
Les rapports et scripts gardent les noms de leur espace de revue d'origine ;
`review-input-map.json` associe ces entrées aux octets publiés. Une reproduction de revue
doit utiliser des copies de travail séparées et l'objet source exact, sans générer
d'inventaire ni réécrire les rapports historiques conservés ici.

`source-ci-summary.json` et `ci-source/` qualifient uniquement le commit indiqué par leurs preuves.
`ci-source/direct-next-final-evidence.json` et le journal brut compressé associé établissent
le succès Next/TypeScript direct sur `359cec26`, distinct du passage Vinext sur le merge technique.
`ci-source/second-producer-corroboration.json` et `ci-source/second-producer-job.log.gz`
conservent le contrôle croisé du second producteur : son reçu officiel annonce le même
SHA256 `779c42cba2c86d9c86953841108795ae075d47d725ede61b4ba756c879b4166c` et le même objet Git, et sa reproduction autonome
du candidat réussit. Son contrôle de l'ancien inventaire engagé échoue ensuite.
Les métadonnées de son ZIP sont conservées ; ce second ZIP n'a pas été téléchargé,
et aucune égalité de ses octets ZIP n'est revendiquée. Le candidat admis et son reçu dérivé
restent exclusivement rattachés au premier producteur, identifié en tête de ce document.
`parent-b281/` conserve le passage capsules du parent documentaire : dix contrôles navigateur,
huit captures référencées, aucune erreur JavaScript/console ou ressource manquante.
L'archive vidéo parent de 46 Mo a été téléchargée et vérifiée ; ses rapports, son journal,
ses métadonnées et son empreinte sont préservés ici, sans dupliquer la vidéo dans ce commit.

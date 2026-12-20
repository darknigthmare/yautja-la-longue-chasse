# SPEE V6.9 — Matrice de décision et preuves
18 décembre 2026. Base `32018b8d4240b2ec550cffc3c40d43a3d111c01f` ; jeu `d9d23e0ecc69d9c695de9da8afa4c85cd1298189`. Commits revérifiés. Aucun audit physique exhaustif ni Excel lu.

## Matrice initiale
| Objet | Preuve disponible | Décision proposée | Priorité |
|---|---|---|---|
| Jungle Hunter | identité Base, adaptateur PIT | inspecter atlas et modèles, conserver identité | P0 |
| Biomask et plasmacaster | catalogue et audits hunter-kit | contrôler pièces, pivots, morphologie | P0 |
| Clan ship V21/V22 | scripts export/audit natifs | réutiliser plan et modules après contrôle | P0 |
| Verdant | zones et stamps natifs | convertir sans déplacer les ancres | P0 |
| Morse | registre pointe vers buffle | corriger association après recherche du modèle | P1 |
| Dauphin | registre pointe vers requin | corriger association et locomotion | P1 |
| Anaconda et python | registre pointe vers crocodile | rig serpentin dédié si nécessaire | P1 |
| Rhinocéros | registre pointe vers buffle | géométrie dédiée si nécessaire | P1 |
| Zèbre et cheval sauvage | registre pointe vers cerf | vérifier modèle équidé et rig | P1 |
| Compagnons V56 | 11 entrées, poses déclarées | rechercher animations ailleurs avant création | P1 |
| River Ghost | fiche à vérifier | références primaires puis modèle | P2 |
| Audio | slots déclarés, tests de manifeste | vérifier fichiers décodables et droits | P0 |
| Arcturiens et Drukathi | pistes documentaires | bloquer certification visuelle sans preuve | P2 |

## Contrat de suivi proposé
Une ligne par identité + continuité + variante fonctionnelle + représentation + morphologie + composant. Champs : ID Base, ID natif, commit, chemin, SHA256, format, dimensions, rig, source, droits, état fichier, état intégration, état fidélité, preuve runtime, décision, priorité, dépendances. Les valeurs inconnues restent nulles. Ne jamais fusionner deux identités sur la seule similarité du nom ou du hash. Un hash identique autorise une mutualisation physique après contrôle des droits et des dépendances, pas une fusion sémantique.

États indépendants : documentation (confirmée/partielle/à vérifier), fichier (non inspecté/présent/absent après recherche), compatibilité (inconnue/compatible/adaptation/incompatible), intégration (non testée/raccordée/testée), fidélité (non évaluée/provisoire/validée sur périmètre), droits (inconnus/autorisés/restreints). Décisions : réutiliser, adapter, compléter, créer, vérifier, bloquer. Aucune absence globale déduite d'un registre incomplet.

## Pipeline de rapprochement
1. Épingler les commits et inventorier branches pertinentes, Git LFS, archives et manifests. 2. Lire Excel et Bible ; conserver IDs, alias et sources. 3. Scanner chemins et empreintes ; vérifier fichiers réellement décodables, dimensions, transparence, rigs et clips. 4. Rapprocher par ID exact, alias validé, puis candidat manuel. 5. Détecter substitutions et dépendances. 6. Produire une file de tâches uniquement pour les manques prouvés ou adaptations nécessaires. 7. Capturer preuves runtime, valider et publier via PR avec rollback. Aucun effacement automatique.

## Critères ouverts
- MAT-01 — Commits et provenance épinglés : ouvert.
- MAT-02 — Excel et Bible rapprochés : ouvert.
- MAT-03 — Inventaire physique incluant LFS et archives : ouvert.
- MAT-04 — Identités et alias sans collision : ouvert.
- MAT-05 — Empreintes et formats vérifiés : ouvert.
- MAT-06 — Variantes cosmétiques séparées : ouvert.
- MAT-07 — Morphologies et pivots contrôlés : ouvert.
- MAT-08 — Substitutions faune corrigées sans changer stats : ouvert.
- MAT-09 — Plans et ancres préservés : ouvert.
- MAT-10 — Clips et horloges natives préservés : ouvert.
- MAT-11 — Audio décodable et droits vérifiés : ouvert.
- MAT-12 — Références primaires et multivues : ouvert.
- MAT-13 — Aucun manque déclaré sans preuve : ouvert.
- MAT-14 — Tests runtime et captures reproductibles : ouvert.
- MAT-15 — PR réversible et registre actualisé : ouvert.

Suite V7.0 : dossier maître de production et lots de travail.

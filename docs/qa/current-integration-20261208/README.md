# Inventaire courant admis — PHG V277

Source officielle : `c27889b431a0376da9ab78cd122c22ac49ad5066`, après intégration de `0165053d205959a1992e29d0fce58ea30dd5cf54`. Le [run 48422038724](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48422038724), tentative 1, produit l'[artefact 16345058982](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48422038724/artifacts/16345058982).

## Admission des entrées

`runtime-inputs.json` contient les octets exacts du candidat officiel, généré puis reproduit sur le runner. Son SHA-256 est `9258d17ffd436bfcfd72eea9f7f3f4ece5bc2ffd2ade14a524b60df27e672b7e` : **6 578 entrées**, représentant **2 756 531 131 octets**. Le ZIP officiel vérifié porte le SHA-256 `1845adf862d8f03481c319d124df4a9b5d097e432c60a18e988f1f33ac05317d`.

Deux revues indépendantes concordent : **6 563 lignes et objets Git inchangés**, **13 modifications**, **2 ajouts**, aucune suppression. Les **3 016 entrées natives et de provenance** restent identiques. Les **6 266 sources courantes**, soit 201 638 848 octets, produisent l'empreinte `5603251f585db018564e5e8d6cfe7520bc0d8ed6b0cfe077badf7e38d0874b80`. La revue racine recalcule toutes ces sources ; la seconde vérifie indépendamment le candidat, les deltas, les déclarations et la fermeture des imports.

Les ascendances sont vérifiées à travers les objets commit, y compris dans le clone shallow : `c27889b4 → 23eac604 → 8e239752 → 0165053`, puis `0165053 → 75fed5e1 → 1f8dbb14 → f33a2902`. Les 32 contributions déjà enregistrées dans l'admission précédente sont ainsi conservées.

La décision figure dans [admission.json](admission.json). Le reçu brut du générateur conserve **`CANDIDATE_GENERATED_NOT_ADMITTED`** et **`pending-independent-review`**, qui décrivent son instant de production. La décision ultérieure ne réécrit pas ce reçu.

## Preuves et historique

- [Revue racine](root-review.json) et [revue indépendante](candidate-review.json).
- [Dossier V277](v277-c27889b4/), contenant le ZIP exact, les scripts de revue, les sources compressées, la preuve du parseur TypeScript 5.9.3 et les rapports applicatifs.
- [Archive précédente](previous-admission-archive.json) : les **34 fichiers de premier niveau** de l'admission issue de `f33a2902` sont préservés octet pour octet dans `history/f33a2902-before-v277/`.

Les historiques antérieurs, le registre du 3 novembre et `post-admission-v274/` restent inchangés. Les anciens ZIP nommés, les fichiers `recovery-*`, `source-check-recovery.log` et `ancestry-f10d72cb-addendum.json` conservés au premier niveau décrivent leurs sources historiques ; ils ne qualifient pas V277.

## Qualification applicative distincte

La [qualification V277](v277-c27889b4/qualification.json) indique l'état des recettes, avec leur commit et leur job exacts. Sur H2, la compilation Next, la livraison HTTP, les 12 contrôles des deux sorties dans le vrai GameClient et les suites de campagne ont réussi. L'UI H2 réussit **16/16**, avec **241 ressources** et aucun manque ; les effets d'armes passent **36/36**. Les suites armes réussissent séparément **231/231**, **199/199**, **189/189** et **7/7**. Les rapports et journaux exacts figurent dans [native-ui-and-weapons](v277-c27889b4/native-ui-and-weapons/).

The Isles réussit ses **16 sondes** sur chaque job et le receveur ses **13/13 contrôles**. Le multiclient reste **FAIL, 16/21 contrôles réussis** : son témoin positif des quatre voix observe 219,199951 ms de chevauchement réel, puis le contrôle de voix WS échoue sur une nouvelle scène dont la recette n'a pas activé l'audio après montage. Les cinq derniers contrôles restent non qualifiés. Les [rapports Isles](v277-c27889b4/isles/) gardent ce résultat ; cette admission d'entrées ne le transforme pas en réussite applicative.

Le commit d'admission ne modifie que `docs/qa/current-integration-20261208/**`, exclu des entrées V113 et du périmètre des sources. L'identité des fichiers fonctionnels avec H2 doit être vérifiée avant publication. Un contrôle `--current` exécuté sur le commit d'admission mentionnera son propre SHA : le journal conservé ici continue de décrire H2.

La qualification applicative requise doit être terminée avant fusion. L'admission n'accorde aucune validation artistique 1:1, mesure de FPS sur matériel joueur, fusion ou mise en production.

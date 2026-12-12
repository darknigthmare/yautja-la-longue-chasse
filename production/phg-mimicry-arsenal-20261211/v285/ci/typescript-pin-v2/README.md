# Succession exacte du pin TypeScript — V285

11 décembre 2026. La source publiée S est
`1c23e1f21ea03f189f118fa2b54896fb91181e95`. Le workflow
[The Predator 2018 candidate sprite integrity, run 48768115963](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48768115963)
a échoué sur `Runtime input size mismatch: tsconfig.json`. Son contrôle
précédent avait validé les 63 fichiers historiques et les 51 membres v0.5.
Le diagnostic et le journal distant bruts sont conservés dans
`docs/qa/current-integration-20261208/v285-review/ci-followup/`.

## Cause et portée

Le pin du 9 décembre lie exactement les 985 octets du `tsconfig.json`
publié dans `421688b0a9f614d7d25589a84ac86c98ffd0bbea`. S contient 1117 octets :
le seul ajout sémantique est l’exclusion de
`production/phg-mimicry-arsenal-20261210/v284/isles/compile-diagnostic-01/harness-source/tests/browser/isles-phg-v284.fixture.tsx`.
Les options du compilateur, les motifs `include` et toutes les exclusions
antérieures sont identiques. Le fichier diagnostique archivé reste conservé.

Le nouveau pin daté `integration-20261211/typescript-config-pin.json` suit
le précédent de succession du 9 décembre. Il lie le fichier courant au
blob publié de S `24b6abb5496be96f11cfcbada7a7fa1a2950c0b3`, SHA-256
`0c16101da3a93cfd0d9b442dcc5b01eb7598050bdcfc08b3c3480ca100912849`.
Il lie aussi l’admission v1 entière au blob publié dans S
`dbaaa276a8cea35b5d52fbbb2e60ba866f2f749c`.

Le vérificateur conserve le contrôle du blob TypeScript v1 depuis sa source
Git originale et de son ancien delta d’exclusion. Il vérifie ensuite
l’admission v1 montée octet pour octet, la source v2 exacte, les octets du
fichier courant et la nouvelle différence sémantique strictement limitée à
l’unique diagnostic V284. La branche de rapport `typescript` porte
explicitement le rôle `preserved-v1-admission` ; `currentTypescript` porte
`current-v2-admission`. Aucun fichier alternatif n’est accepté en secours.

## Vérification ciblée

- `before-verifier.log` reproduit localement l’échec réel de S avant correction.
- `after-verifier.log` contient la réussite du vérificateur courant et ses
  deux branches distinctes de provenance.
- `assertions-preservation.json` compare les neuf corps de tests précédents
  à S : ils sont identiques octet pour octet. Les versions initiales des deux
  outils sont conservées sous `before/`.
- `tests-after.log` conserve le premier passage des 18 tests. Lors de la
  relecture, le nouveau cas de retour à v1 a été renforcé pour monter les
  véritables 985 octets de son objet Git, et non une sérialisation JSON.
  `tests-final.log` conserve le passage final : **18/18**, aucun saut,
  2,066 secondes. Le vérificateur et le pin n’ont pas changé entre ces passes.
- Les neuf nouveaux tests contrôlent le pin v2 exact, les métadonnées v1
  réécrites, leur repinning conjoint, une source substituée, une exclusion
  élargie, une troncature, le vrai fichier v1 présenté comme courant, un lien
  symbolique et quatre mutations conjointes de fichier/pin : exclusion
  applicative, option de compilation, motif `include`, espace supplémentaire.

Les trois anciens pins, `tsconfig.json`, `.vercelignore`, les sources de jeu,
les images et les workflows ne sont pas modifiés par ce lot. Les fichiers
absents du checkout partiel nécessaires aux tests ont été matérialisés depuis
leurs objets Git exacts, listés dans `source-before.json`.

La revue indépendante a identifié un raccord de collecte nécessaire : le
collecteur V113 ne suit pas les lectures Python. La racine a donc ajouté
uniquement le chemin exact du nouveau pin v2 à
`scripts/runtime-v113-inputs.json`, qui contient désormais **3082 sources**.
Ce quatrième fichier déclaré complète le nouveau pin et les deux outils
Python. Le retrait de cette seule entrée reproduit exactement la liste de S ;
tous les autres champs du manifeste restent identiques. Son empreinte finale
figure avec les trois autres dans `verification.json`.

La qualification est limitée au vérificateur de configuration et à ses tests.
Elle ne vaut ni admission de l’inventaire courant, ni réussite du workflow
distant entier, ni validation artistique. Un checkpoint source S2 doit
contenir ce vérificateur et ses tests ; l’admission de l’inventaire attend le
candidat officiel généré sur S2. Le pin TypeScript peut rester lié à S,
puisque ses octets de configuration y sont déjà publiés et demeurent inchangés.

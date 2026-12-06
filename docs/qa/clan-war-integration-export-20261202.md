# Suivi sprites et guerre de clans — export du 2 décembre 2026

Les outils produisent un avenant distinct. Aucun classeur historique n'est écrasé.

## Commandes

Depuis le commit exact qui a été testé, avec les fichiers natifs montés :

```sh
node scripts/export-clan-war-integration-20261202.mjs --source-commit FULL_TESTED_SHA --evidence outputs/clan-war-evidence-manifest.json --require-mounted
python -m pip install --disable-pip-version-check openpyxl==3.1.5
python scripts/build-clan-war-workbook-20261202.py --input production/CLAN_WAR_SPRITES_20261202.json
node scripts/export-clan-war-integration-20261202.mjs --source-commit FULL_TESTED_SHA --evidence outputs/clan-war-evidence-manifest.json --require-mounted --check
python scripts/build-clan-war-workbook-20261202.py --input production/CLAN_WAR_SPRITES_20261202.json --check
```

Sans `--evidence`, les contrôles techniques restent PENDING. Sans
`--require-mounted`, les sources absentes sont déclarées NOT_MOUNTED ; une
ressource présente avec des octets différents provoque un échec.
`--pit-audit` peut fournir un autre chemin au même audit. S'il est absent,
aucune liste de 99 images n'est inventée.

## Manifeste de preuves

```json
{
  "schema": "yautja.clan-war-integration-evidence.v1",
  "sourceCommit": "FULL_TESTED_SHA",
  "reports": [
    {
      "id": "combined",
      "kind": "combined-browser-v1",
      "path": "outputs/qa-clan-war-integration-20261202/report.json",
      "sha256": "SHA256_OF_THE_ACTUAL_REPORT"
    },
    {
      "id": "native-entry",
      "kind": "hero-browser-v116",
      "path": "outputs/qa-clan-war-hero-v116/report.json",
      "sha256": "SHA256_OF_THE_ACTUAL_REPORT"
    },
    {
      "id": "mobility",
      "kind": "mobility-browser-20261202",
      "path": "outputs/qa-mobility-source-art-20261202/report.json",
      "sha256": "SHA256_OF_THE_ACTUAL_REPORT"
    },
    {
      "id": "ci",
      "kind": "qualification-v1",
      "path": "outputs/clan-war-qualification.json",
      "sha256": "SHA256_OF_THE_ACTUAL_REPORT"
    }
  ],
  "links": [
    {
      "label": "Exécution de qualification",
      "url": "https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/ACTUAL_RUN_ID"
    }
  ]
}
```

Les valeurs symboliques ci-dessus sont un schéma d'usage, pas des preuves.
Le reçu CI doit être écrit seulement après l'exécution réussie des commandes.
Son schéma est `yautja.clan-war-integration-qualification.v1`, avec
`sourceCommit`, `status`, `checks:[{name,status,command}]` et `errors:[]`.
L'exporteur ne lance pas ces commandes et ne fabrique pas leur réussite.

Chaque rapport est relu, haché et attaché au commit exact. L'arbre app courant
et les octets Git des trois registres doivent correspondre à ce commit ; les
changements app non commités (indexés ou non), ainsi que les sources non suivies,
sont refusés. Les trois formats
navigateur ont des adaptateurs distincts. Un rapport inconnu, altéré ou d'un autre
commit est refusé. Les captures PNG et leurs SHA256 sont relus, avec les chemins relatifs résolus
depuis le dossier de leur rapport. Les anciens chemins absolus ne sont admis que
dans le dépôt courant. Un contrôle PASS
déjà exécuté dans un rapport global FAIL reste une observation ; il ne qualifie
pas toute la tranche.

Le combiné nécessite les checks appropriés sur desktop, touch-390 et touch-320.
L'entrée native nécessite les cinq parcours annoncés sur desktop et touch-390.
`nativeCompletionQualified:false` reste obligatoire : une entrée/reprise native
n'est pas une mission achevée. Un reçu Node citant explicitement
`tests/clan-war-hero-action-v116.test.mjs` peut qualifier l'adaptateur de règlement
synthétique, dans une ligne séparée. Le garage doit conserver les scénarios
desktop/touch-390 de chaque modèle et leur identité/source exacte.

## Contenu des sept feuilles

- **Résumé** : compteurs de fiches, identités, sources physiques et limites, avec trois formules de décompte.
- **Sprites** : 60 poses de 30 unités, 12 objets/états et 18 fiches de structure. Les sources physiques sont dédupliquées : 10 atlas d'unités et 15 images de terrain.
- **Mobilité** : 40 modèles, dont 28 copies publiques, 10 images déjà publiques et deux corrections de source exclues (01/06). Les 38 aperçus ne créent aucun achat ou pilotage.
- **Gameplay** : qualification de chaque nouvelle tranche ; absence de victoire native complète explicitée.
- **QA** : observations exactes des rapports et contrôles manuels toujours ouverts.
- **Suivi bible** : les sept exigences historiques demandées restent PARTIEL ; l'avenant ne réécrit pas les anciens statuts.
- **Réserve PIT** : les 99 chemins de 16 identités sur leur branche source distincte. Aucune copie ni admission au combat.

Les 18 fiches illustrent aussi les contrats de structures existants ; le lot
ne crée pas 18 nouvelles constructions. Les 12 structures jouables préexistantes
illustrées sont comptées séparément.

## Contrôles de distribution

Le JSON et le CSV sont déterministes ; le CSV UTF-8 est relu par Node puis par
Python. Les cellules textuelles ne deviennent pas des formules exécutables.
Le vrai XLSX est rouvert avec openpyxl 3.1.5 : sept feuilles ordonnées, toutes les
valeurs comparées au JSON, décomptes exacts, filtres, trois formules autorisées et
recalcul demandé à l'ouverture. Les dates internes du ZIP sont fixées pour éviter
un changement binaire dû à la seule heure de génération.

La présence de code, d'images, de tests ou de captures ne crée aucune validation
artistique humaine, certification canonique 1:1, homologation manette, preuve
multijoueur distant ou publication Vercel. La guerre conserve sa session dédiée.

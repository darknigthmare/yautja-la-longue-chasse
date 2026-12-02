# Reprise de publication des PNJ V115

## État constaté le 2 décembre 2026

- PR240 fusionnée : `ed008113e1481c7e45c87ec81ea2bd8b251b0280`.
- Main observé ensuite : `0a56eb56ed0a59a531c86ce228523ef9488e6b88`. Ce dernier merge ajoute seulement les archives de sources ; l'arbre `app` reste `1a7006aabc4b832260c43441a642837bbd8bab0e`.
- Qualification du code PNJ : [315 tests, lint, Next/TypeScript et classeur](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46879912218), succès.
- Le déploiement automatique `dpl_5rZVbAa9Q2gWersbe4iUV9NB9fZe` a compilé Next, puis a été refusé par la garde V89 : `External Git object stores refused`.
- La création manuelle suivante a été refusée par Vercel avec HTTP402, `api-deployments-free-per-day`, plus de 100 déploiements/jour ; délai indiqué : 86400 secondes. Aucun nouveau déploiement n'a été créé.
- Le dernier déploiement public READY observé reste `dpl_HEviCaaAXPdzkJd5EpiFcKEqegDy`, source `c7f5bb93f132325073cc771bf6d041d8f686b5b3`. La présence du code sur main ne prouve pas sa mise en ligne.

## Livraison distincte préparée

Branche : `codex/npc-production-native-20261202`.
Commit : `40084b0adfc1fd87ff3c3d1be53b16db8664b8ea`.

Cette livraison utilise une histoire légère indépendante, avec le parent documenté `d86e9e3cb0443d98c01d964f3f718c9b3963025e`. Son code applicatif, ses fichiers de configuration et les scripts d'origine gardent leurs identifiants Git exacts. Les différences de livraison sont explicites dans `delivery-native-v115.json` :

- manifeste `scripts/native-asset-origin-v1.json` et préparation du clone ;
- exclusions dans la seule copie de `.vercelignore` ;
- omission des archives `docs`, `art-source`, `production`, `archives`, `.external-sources` et de leur configuration de sous-modules ;
- conservation de l'audio, des autres fichiers publics et des **601 fichiers non PNG/WebP/JPG** de `public/game` ;
- service des **9402 PNG/WebP/JPG** absents par la réécriture existante, depuis le commit source immuable `0a56eb56ed0a59a531c86ce228523ef9488e6b88`.

Les originaux du dépôt principal ne sont pas modifiés. Les JPEG, GLB et MP4 restent locaux. Aucun redimensionnement, réencodage ou remplacement d'image. La preuve du manifeste reconstruit les objets commit signé et arbres Git, puis vérifie leurs SHA ; son arbre conservé est `dc9f38a73c70cd5b442d14d1583fc11f5cc925d9`.

Le helper `prepare-native-git-v115.mjs` conserve la garde V89 inchangée. À la racine Vercel canonique seulement, il refuse les environnements Git détournés, les worktrees/modules, les clones partiels/promisor et les liens dans les objets. S'il existe un fichier alternates, il copie d'abord les objets nécessaires par repack, le met temporairement à l'écart, puis vérifie réellement le clone sans ce store. HEAD, arbres, refs et octets du manifeste doivent rester identiques ; un échec restaure alternates et arrête l'installation. Hors Vercel, le CLI ne mute rien ; les tests emploient des fixtures privées.

## Validation de la représentation légère

[Run de qualification demandé](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46888523716) : en attente de runner au moment de ce relevé, pas déclaré réussi.

Le workflow vérifie les 601 sources/sorties conservées, les preuves Git natives, un vrai clone partagé privé, la restauration après échec, le refus d'un lien externe, les régressions V89/V87/V94 et un nouveau build Next depuis cette représentation. Les tests de la PR sur le dépôt complet et les tests de livraison ont des portées distinctes.

## Reprendre quand le quota permet une publication

Attendre le succès de la qualification de livraison. Utiliser le projet et l'équipe existants, sans modifier la facturation, les protections ou la configuration persistante :

```json
{
  "teamId": "team_VrIjq2UWV6VaHZr7DdQFwvfu",
  "requestBody": {
    "name": "yautja-la-longue-chasse",
    "project": "prj_BIXQYu9PfyNrwR53zzG1938KUgpP",
    "target": "production",
    "gitSource": {
      "type": "github",
      "repoId": 1305104232,
      "ref": "40084b0adfc1fd87ff3c3d1be53b16db8664b8ea"
    },
    "projectSettings": {
      "buildCommand": "node scripts/build-production-v94.mjs",
      "installCommand": "node prepare-native-git-v115.mjs && ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci --ignore-scripts --no-audit --no-fund"
    }
  }
}
```

Le badge doit afficher le vrai SHA de livraison. Après READY, vérifier sur l'origine publiée le menu, la version, les données locales, un PNG, un WebP et un JPG, un chemin contenant un espace, et le décodage d'un atlas Canvas/WebGL. Une fixture de routes ne constitue pas cette vérification HTTP réelle.

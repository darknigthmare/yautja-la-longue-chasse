# Souffle et mêlée du biomask — preuves HuntCanvas V5

Base : `37ffd25699eb3b4a29ef3971822e6f19f207a86b`.

[Rapport structuré](verification.json) ·
[Contrat de jeu](../../../docs/gameplay/biomask-ground-attacks-v5.md)

| Suite finale | Résultat | Journal |
| --- | ---: | --- |
| `tests/biomask-ground-attacks-v5.test.mjs` | **19/19** | [Attaques V5](attacks-v5-final.log) |
| `tests/biomask-ground-hunt-v4.test.mjs` | **13/13** | [Priorités V4 conservées](projectile-v4-regression.log) |
| Total distinct de ce lot | **32/32** | Aucun cas ignoré ou annulé |

Le fichier V4 doit être dédupliqué s’il apparaît dans un autre lot de
régression. Les anciens essais et les réexécutions n’ajoutent aucun cas.

Chaque fichier a été exécuté séparément, depuis la racine, avec :

```sh
NODE_DISABLE_COMPILE_CACHE=1 GOMAXPROCS=1 GOMEMLIMIT=128MiB \
node --max-old-space-size=512 --experimental-strip-types \
  --test --test-isolation=none --test-concurrency=1 tests/<fichier>
```

Le test lit le véritable PNG Jungle, puis les fonctions de production
effectuent les contacts, les attaques et la reprise. La façade Canvas
fournit les pixels décodés, sans remplacer le calcul de collision.

Deux essais initiaux restent en échec dans les archives :

- [0/15, lecture d’asset mal placée](initial-source-failure.log), corrigée
  en remettant la lecture dans le peintre possédant la banque d’images.
- [14/15, attente de fixture sur le budget aérien](initial-fixture-failure.log),
  corrigée en testant les deux cibles réellement autorisées avant la coque.

Les quatre cas supplémentaires du fichier final couvrent l’exclusion des
neurospores, les deux priorités du télégraphe PNJ et la purge terminale.
Le diff-check est passé. Les contrôles TypeScript, lint et navigateur sont
rapportés séparément par le parent ; ce sous-dossier ne revendique pas un
build Next ou un résultat visuel global. Les 19 empreintes de sources sont
prises après les runs et ne prétendent pas couvrir toutes les dépendances.

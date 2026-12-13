# Reprise explicite du biomask en capture de réserve — preuves V4

Base : `8a535b4829800832c3a04e0e927c7f541200b87d`.

Le rapport [verification.json](verification.json) contient les commandes,
résultats, limites et empreintes de ce lot. La description fonctionnelle et
le contrat sont dans
[la documentation de reprise](../../../docs/gameplay/biomask-reserve-reconciliation-v4.md).

## Résultats finaux

| Fichier sous `tests/` | Réussites | Journal |
| --- | ---: | --- |
| `biomask-reserve-reconciliation-v4.test.mjs` | 16 | [Nouveau parcours](new-suite-3-final.log) |
| `biomask-specialized-hosts-v3.test.mjs` | 19 | [Hôtes spécialisés](regression-biomask-specialized-hosts-v3.test.log) |
| `game-client-reserve-capture-v2.test.mjs` | 15 | [Callbacks GameClient](regression-game-client-reserve-capture-v2.test.log) |
| `reserve-capture-expedition-v2.test.mjs` | 11 | [Capture](regression-reserve-capture-expedition-v2.test.log) |
| `biomask-capture-checkpoint-v1.test.mjs` | 1 | [Codec](regression-biomask-capture-checkpoint-v1.test.log) |
| `biomask-campaign-save-v2.test.mjs` | 7 | [Writer campagne](regression-biomask-campaign-save-v2.test.log) |
| **Total distinct dans ce lot** | **69** | **Aucun échec final** |

Le fichier du codec peut aussi être présent dans le lot runtime du rapport
global. Son cas doit être compté une seule fois dans un total agrégé.

Chaque fichier a été exécuté séparément et séquentiellement depuis la racine :

```sh
NODE_DISABLE_COMPILE_CACHE=1 GOMAXPROCS=1 GOMEMLIMIT=128MiB \
node --max-old-space-size=512 --experimental-strip-types \
  --test --test-isolation=none --test-concurrency=1 tests/<fichier>
```

Le harness extrait les vrais callbacks et le wrapper depuis l’AST TypeScript.
Les reducers, le writer, le codec et le runtime de restauration sont ceux du
jeu. Cette preuve Node ne constitue pas une recette visuelle du panneau.

## Essais initiaux conservés

- [Premier essai : 8 réussites, 8 échecs](new-suite-1-failure.log). Le candidat
  devait retourner la représentation normalisée attendue par la comparaison
  stricte du writer. Le validateur n’a pas été assoupli.
- [Deuxième essai : 14 réussites, 2 échecs](new-suite-2-failure.log). Le seed
  cassé a été normalisé et la fixture a été corrigée pour respecter la pause
  réelle de restauration, puis envoyer la véritable commande de reprise.
- [Troisième essai : 16 réussites](new-suite-3-final.log). Il est le seul de
  ces trois essais inclus dans le total final.

## Périmètre statique

Le diff-check de ce lot est passé. Lint et TypeScript sont réalisés dans les
gates séparées du parent et ne sont pas déclarés réussis par ce rapport.
Le parent a remplacé l’interface de la commande par un alias fermé après
les tests runtime pour corriger le narrowing TypeScript. Cette modification
de type, sans effet à l’exécution, figure dans les empreintes finales.

Les 25 empreintes sont prises après les runs. Elles couvrent les fichiers
choisis, pas l’ensemble des dépendances transitives et pas un état enregistré au
début de chaque test. Les preuves navigateur antérieures à l’adoption ne
sont pas réattribuées à ce panneau. Aucun build global n’est annoncé.

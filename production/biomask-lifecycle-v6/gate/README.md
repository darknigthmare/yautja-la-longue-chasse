# Reprise du contrôle V142 du gantelet

Le 11 décembre 2026, reprise sur la V5 biomask `93edb532…`.

## Cause du blocage

Le test de reprise extrait les vraies fonctions `huntConfiguration`,
`normalizeHuntConfiguration` et `mountArrivalHunt` depuis `GameClient.tsx`.
Leur évolution biomask a ajouté un appel à la tenue de campagne et à la
validation du contrat de sortie du masque. Le contexte VM du test n'avait
pas reçu ces dépendances. Il échouait donc avant d'exécuter la récupération
du gantelet, avec `campaignAppearanceV146 is not defined`.

Le même défaut figurait dans les journaux distants
[V4](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48691148760/job/149666565850)
et [V5](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48823205200/job/150117353181).

## Correction

Seul `tests/gauntlet-mission-resume-v142.test.mjs` est modifié. La fonction
locale `campaignAppearanceV146` est extraite du vrai hôte, et les véritables
helpers de tenue, de normalisation, d'identité du biomask et de validation
de sortie sont chargés par le résolveur TypeScript existant.

Aucune fonction produit ni résultat de validation n'est remplacé par un
stub. Les sept scénarios et toutes leurs assertions initiales sont conservés.

## Vérification

| Contrôle | Résultat |
| --- | --- |
| Reproduction avant correction | 6/7, même `ReferenceError` |
| Scénarios de l'étape V142, loader `tsx` du workflow | **7/7** |
| ESLint du test corrigé | Aucun diagnostic |
| Espaces du diff du test | Aucun diagnostic |

Les commandes, durées, empreintes et journaux sont conservés dans
[verification.json](verification.json), [before.log](before.log),
[v142-after.log](v142-after.log) et [lint.log](lint.log).

Cette exécution locale utilise Node 24 avec un tas de 550 Mio ; le workflow
GitHub emploie Node 22. Le loader et les scénarios sont les mêmes. Cette
preuve ne certifie pas les autres étapes du workflow V131, le navigateur,
le typage global ni un build de production. La validation de la V6 intégrée
reste distincte de ce correctif ciblé du harnais.

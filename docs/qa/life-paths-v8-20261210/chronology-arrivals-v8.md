# V8 — le calendrier suit les arrivées réelles

## Défaut corrigé

`galacticChronologyFromRoutesV1` utilisait le plus grand identifiant `voyage-v159-N` reçu comme position dans le calendrier. Or `actSpaceRoutesV159` incrémente `N` à chaque engagement, y compris si le joueur annule avant de bouger ou revient à l'origine. Une seule arrivée après de nombreuses annulations pouvait donc franchir plusieurs époques et déclencher à tort des départs historiques.

La prédiction de `GameClient.tsx` utilisait également le numéro du prochain trajet. La correction distingue désormais **l'identité du voyage**, conservée pour les incidents et les consentements, et **le nombre d'arrivées réellement confirmées depuis la migration**. Les seuils de calendrier proposés dans la campagne ne changent pas.

## Contrat de données

Une extension facultative est ajoutée au journal V159 :

```ts
arrivalClockV8: {
  version: 1;
  ownerCreatedAt: string;
  legacy: {
    tripSequence: number;
    completedSequence: number;
    pendingTripId: string | null;
  };
  arrivalsSinceMigration: number;
  lastArrivalTripId: string | null;
}
```

`legacy` est l'ancre immuable de migration. `completedSequence` conserve exactement la position de calendrier atteinte par l'ancienne partie ; ce nombre historique ne prétend pas reconstituer le nombre exact d'arrivées d'archives incomplètes. `tripSequence` mémorise la limite des départs au moment de la migration. `pendingTripId` permet à un voyage déjà engagé dans l'ancienne partie de se terminer ensuite et de compter une seule fois.

`arrivalsSinceMigration` augmente uniquement dans le branchement natif qui ajoute un reçu d'arrivée et déplace effectivement le vaisseau dans le système de destination. L'engagement, les étapes intermédiaires, le choix d'un incident, l'annulation, le repli piloté et le retour à l'origine ne l'augmentent pas.

La position publique `completedVoyageSequence` reste compatible avec ses lecteurs existants, mais vaut maintenant `legacy.completedSequence + arrivalsSinceMigration` lorsque l'extension existe. Le numéro `tripId` reste inchangé dans le manifeste : le consentement au voyage 17 ne devient jamais un consentement au voyage 4 simplement parce qu'il constitue la quatrième arrivée.

## Migration et sauvegardes

- Une lecture, normalisation ou import d'un ancien journal conserve l'absence de l'extension. Son année déjà atteinte ne recule pas ; aucune disparition nouvelle n'est déduite d'une migration de format.
- La première commande de route acceptée installe l'extension dans la copie préparée par le réducteur. Un refus ne modifie pas le journal. Tant que l'hôte ne réussit pas son écriture, ce résultat n'est pas durable.
- Les archives n'ont qu'une fenêtre de **64** reçus détaillés dans la branche actuelle. L'ancien commentaire indiquant 32 a été corrigé. Le compteur demeure durable au-delà de cette fenêtre ; il n'est jamais recalculé depuis sa longueur.
- Un ancien trajet en cours peut être achevé, annulé ou ramené à l'origine. Seul son achèvement à destination ajoute une arrivée. L'ancre conserve toujours l'année précédemment atteinte.
- Une version future, un propriétaire différent, un compteur incohérent ou un dernier reçu fictif protège le journal au lieu de le réinitialiser.

## Validation et écriture

Le lecteur exige les clés exactes, la version connue, le propriétaire, une ancre cohérente et un compteur entier borné par les départs possibles depuis cette ancre. Les replis connus et le trajet encore actif réduisent ce nombre possible. La fenêtre détaillée doit contenir exactement les arrivées postérieures à la migration encore retenues, jusqu'à 64.

`lastArrivalTripId` correspond au reçu réel le plus récent, par son numéro de voyage. Il ne peut désigner ni un trajet actif ni un repli. Aucun choix d'incident ni reçu de reddition n'est assimilé à une arrivée.

Le garde `chronologyArrivalClockSuccessorV8(previous, requested, owner)` compare deux journaux d'une même vie. Il refuse la suppression de l'extension, le retour à un compteur antérieur, une nouvelle ancre, un reçu réécrit ou une hausse sans trajet durable antérieur effectivement terminable. Une nouvelle arrivée exige le même identifiant de trajet, la destination attendue et l'ajout du reçu correspondant dans la fenêtre conservée. Les remplacements explicites de campagne suivent leur contrat de stockage distinct ; ce garde n'est pas un refus général d'importer une autre partie.

`nextArrivalSequenceV8(routes, owner)` prédit une seule arrivée supplémentaire. Le raccord de campagne s'en sert avant le départ, puis contrôle de nouveau les pertes et le consentement à l'arrivée. Les échéances V13 continuent de lire le même calendrier public. Un ancien consentement surestimant l'année n'autorise pas silencieusement une autre transition : les comparaisons exactes déjà présentes dans le callback restent actives.

## Fichiers du lot horloge

| Fichier | Responsabilité |
| --- | --- |
| `app/game/systems/chronologyArrivalClockV8.ts` | Schéma, validation, migration paresseuse, compteur, prédiction et garde de succession du journal. |
| `app/game/systems/spaceRoutesV159.ts` | Conservation de l'extension et incrément uniquement lors de l'arrivée native. |
| `app/game/systems/galacticChronologyV1.ts` | Lecture du calendrier compatible avec les archives anciennes et le compteur V8. |
| `tests/chronology-arrivals-v8.test.mjs` | Recette de domaine dédiée aux arrivées, annulations, replis, migrations et protections. |
| `tests/space-routes-v159.test.mjs` | Recette W3-S18 adaptée à l'écriture durable de chaque commande réelle. |

`save.ts`, `GameClient.tsx` et la recette de leurs callbacks ont été raccordés dans le lot d'intégration parallèle. Ils ne sont pas inclus dans les cinq empreintes propres au présent lot.

## Résultats observés

| Scénario | Résultat |
| --- | --- |
| 24 annulations, puis première arrivée | Voyage identifié 25, compteur d'arrivées 1, année 1986. |
| Quatre cycles annulation → repli piloté → arrivée | 12 départs, 8 replis ou annulations, 4 arrivées ; année 1987 seulement à la quatrième arrivée. |
| 70 arrivées alternées avec 70 annulations, rechargement JSON à chaque cycle | 140 départs, 64 reçus conservés, compteur 70, année 2025 et 8 arrivées avant le seuil suivant. |
| Ancienne position 19, déjà 120 départs | Annulation supplémentaire : position 19 et année 2003 conservées ; vraie arrivée suivante : position 20 et année 2004. |
| Ancienne position 220 avec seulement 64 reçus conservés | Année 2400 conservée ; la prochaine arrivée porte la position à 221. |
| Ancien trajet 74 déjà en cours, position 19 | Une seule arrivée nouvelle : position 20 et année 2004. |
| Rejeu d'une arrivée, extension supprimée, ancre réécrite, compteur abaissé ou reçu de repli utilisé | Refus sans réécriture du journal d'entrée. |
| Alerte V12 à la quatrième arrivée réelle, départ identifié 17 | Année prédite 1987 ; le consentement reste lié à `voyage-v159-17`. |

### Vérifications exécutées

| Recette | Résultat | Preuve |
| --- | --- | --- |
| Nouveau domaine V8 + chronologie historique V1 | **17/17**, dont 11 cas V8 et 6 historiques | `chronology-arrivals-tests.log` |
| Routes V159, dont W3-S18 | **10/10** | `space-routes-tests.log` |
| Repli spatial SYS02 | **9/9** | `space-route-return-tests.log` |
| Alertes et consentements temporels existants | **15/15** | `temporal-departure-tests.log` |
| ESLint sur les cinq fichiers du lot | Code de sortie **0** | `chronology-arrivals-lint.log` |

**Total de ces recettes : 51 tests réussis.** Les tests du callback réel, du stockage de campagne et de l'interface mémoire sont comptés dans leurs propres recettes, pas ajoutés à ce total.

Commandes de recette :

```sh
node --max-old-space-size=650 --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/chronology-arrivals-v8.test.mjs tests/galactic-chronology-v1.test.mjs
node --max-old-space-size=650 --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/space-routes-v159.test.mjs
node --max-old-space-size=900 --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/space-route-return-sys02.test.mjs
node --max-old-space-size=900 --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/temporal-departure-warning-v1.test.mjs
./node_modules/.bin/eslint app/game/systems/chronologyArrivalClockV8.ts app/game/systems/spaceRoutesV159.ts app/game/systems/galacticChronologyV1.ts tests/chronology-arrivals-v8.test.mjs tests/space-routes-v159.test.mjs
```

Les empreintes des trois modules et des deux fichiers de tests sont enregistrées dans `chronology-arrivals-source-sha256.txt`. Le diagnostic du premier échec de recette W3-S18 et des interruptions d'exécution reste dans `chronology-initial-diagnostics.md` ; le TAP `SIGKILL` est conservé séparément. Il n'est pas présenté comme un test réussi.

## Portée de la preuve

Les nouvelles recettes exécutent le réducteur de route de production avec un contexte de coque possédée admis à son entrée ; elles ne rejouent pas la quête d'acquisition du vaisseau. Les états historiques clairsemés et les trajets antérieurs à V8 sont des frontières d'archives explicitement construites pour tester leur compatibilité. Les départs, étapes, incidents, annulations et replis des scénarios nouveaux utilisent les commandes réelles, sans ajouter manuellement de reçu d'arrivée.

Ce rapport établit le contrat de calendrier et ses régressions ciblées. Il ne constitue pas une mesure de performance, une recette navigateur ou une nouvelle simulation de vieillissement biologique. La fin Bad Blood BB-E2 reste absente ; son manque jouable et les contrats à résoudre sont consignés dans `bad-blood-e2-scope.md`.

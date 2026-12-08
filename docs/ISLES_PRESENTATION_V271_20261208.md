# The Isles — continuité des poses et des voix V271

Date : 8 décembre 2026. Correctif du récepteur partagé et du relais WebSocket local, sans changement du format réseau V269/V270.

## Défaut reproduit

Après une interruption de réception, plusieurs poses valides peuvent arriver dans un même lot. Les anciennes barrières de 25 ms du store et de 40 ms du room pouvaient conserver la première pose, déjà ancienne, puis rejeter la dernière pose fraîche. L'admission vocale consultait alors une horloge périmée. Le replay du room calculait aussi l'âge depuis la réception serveur, ce qui pouvait rajeunir artificiellement une pose ancienne.

Le cas déterministe utilise une première pose `t=10` reçue à `1 s`, puis `t=10,1` à `2 s` et `t=10,9` à `2,001 s`. Avec le décalage établi de −9 s, la dernière pose correspond à `1,9 s` : son âge à `2,002 s` est **102 ms**, même si elle vient d'arriver.

## Store : admission distincte de la cadence

Dans [`app/game/isles/islesHunterPresentationV269.ts`](../app/game/isles/islesHunterPresentationV269.ts), un reducer commun expose :

```ts
receivePresentation(id, raw, now): { accepted: boolean; publishable: boolean }
```

| Résultat | Signification |
| --- | --- |
| `accepted: true` | La dernière pose validée et son horloge ont été actualisées immédiatement. |
| `publishable: true` | La réception respecte aussi la cadence de 25 ms du store. |
| `accepted: true, publishable: false` | Pose retenue dans un lot rapproché ; aucun nouveau cue admis par cette réception. |
| Deux valeurs `false` | Paquet invalide, identité/révision incorrecte, séquence ou temps réordonnés ; état conservé. |

Le wrapper `presentation(...)` conserve son retour booléen `publishable`. Un retour `false` ne signifie donc plus nécessairement que la pose a été rejetée. Le room utilise explicitement `accepted`.

La cadence de **25 ms** reste applicable aux nouveaux cues. Leurs identifiants sont consommés même lorsqu'un cue est retenu par cette cadence, ancien ou reçu comme baseline : une pose ultérieure ne doit pas lui attribuer un nouvel instant. `clock(id)` reflète la nouvelle pose avant tout appel à `view()`, ce qui permet au store vocal de consulter immédiatement la bonne horloge. Les règles de session, révision, séquence et temps source restent actives.

## Room et service : dernière pose, puis voix

[`app/game/isles/islesRoomV1.ts`](../app/game/isles/islesRoomV1.ts) conserve chaque dernière pose acceptée et sépare sa diffusion, limitée à **40 ms**. Un seul snapshot en attente par joueur est remplacé par les suivants puis diffusé au tick normal de **15 Hz**. Le replay utilise l'âge de l'horloge source mappée, avec la borne `ageMs` existante, au lieu du temps écoulé depuis la réception serveur.

Un start vocal admis dont la pose requise n'a pas encore été diffusée attend dans un seul emplacement par joueur. Le tick émet les poses avant les starts. Il revalide séquence, session, révision, fraîcheur de pose (**750 ms**), âge du start (**250 ms**) et durée réelle. L'horodatage source est conservé ; le quota est dépensé à l'admission, jamais une seconde fois au flush.

Un stop accepté est immédiat et annule l'attente. Un nouveau start remplace le précédent ; un nouvel événement consommé mais refusé qui invalide la voix annule aussi son attente. Expiration, révision et départ empêchent toute reprise de l'ancien start.

L'audience d'un start différé est figée aux sièges présents lors de sa réception, puis filtrée des départs. Un nouvel arrivant reçoit les baselines de poses et d'apparences, sans ancien cri. [`scripts/serve-isles-room-v1.mjs`](../scripts/serve-isles-room-v1.mjs) traite les messages ordonnés du tick périodique **et** du tick déclenché par un join. Cette audience est une métadonnée interne ; les enveloppes réseau restent inchangées.

## Vérification et limites

- [`tests/isles-presentation-burst-v271.test.mjs`](../tests/isles-presentation-burst-v271.test.mjs) : **5 tests**, admission immédiate de la pose/horloge, âge source, déduplication des cues et rejets conservant l'état.
- [`tests/isles-room-coalescing-v271.test.mjs`](../tests/isles-room-coalescing-v271.test.mjs) : **13 tests**, dont deux avec le véritable service WebSocket ; rafales, cadence, ordre pose→voix, stop, expiration, révision/départ, audience, quota et baseline.
- Contrôle central final : **798/798 tests Node PASS et contrôle TypeScript strict ciblé PASS**, dans [`production/continuity-20261208-v271/checks/verification.json`](../production/continuity-20261208-v271/checks/verification.json).

Ces tests établissent le comportement des modules et du service local. Ils ne constituent pas une recette navigateur à deux scènes complètes, un essai Internet ou une validation artistique 1:1. Les parcours navigateur et leurs tentatives restent documentés séparément dans [ISLES_DUAL_SCENE_V271_20261208.md](ISLES_DUAL_SCENE_V271_20261208.md).

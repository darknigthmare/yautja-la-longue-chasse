# V10 — Domaine de la recherche du prototype dans Saal

**10 décembre 2026.** Cette tranche prolonge le rapport OR-7 par une sortie orbitale : pilotage, fausse piste, récupération d’une balise de mémoire, recoupement d’une source mobile, approche tenue, retour physique et rapport. Son résultat est un **dernier contact attesté**. L’abordage, l’identité du pilote, la possession du prototype et les finales Bad Blood restent à produire.

## Origine et gestes

La ceinture `belt-saal` existe dans `galaxyRegistry.ts`, au sein de `system-oseris`. La nouvelle émission OR-7, sa réflexion minérale, la balise et la trajectoire du contact sont des créations de **La Longue Chasse**. Elles ne sont pas attribuées aux biographies NECA. La représentation de la cible reste un contact capteur ; aucune coque graphique n’est certifiée comme le prototype de la franchise.

L’intention **conseil** partage la piste avec ce canal de service et demande deux mesures propres, avec son appui de comparaison. L’intention **indépendante** garde la piste et exige trois mesures propres. Ce choix n’accorde ni mandat Enforcer, ni affiliation Bad Blood, ni immunité. L’accès au canal du conseil dépend du contexte de campagne fourni par l’intégration : la nomination historique ne suffit pas lorsque les droits de service sont suspendus. Un journal actif du conseil exige encore ces droits ; son rapport historique reste consultable et l’acquittement exact d’un ordre déjà confirmé ne le rejoue pas.

| Geste | Condition physique ou information nécessaire |
| --- | --- |
| Examiner l’écho | Distance maximale 5 unités ; vitesse maximale 2 unités/s. |
| Ramener la balise | Écho examiné ; distance maximale 4 ; vitesse maximale 1,5. |
| Mesurer la source mobile | Balise récupérée ; distance maximale 7 ; vitesse maximale 3. |
| Recouper une mesure | Au moins deux secondes de vol simulé et deux unités entre les points d’observation. |
| Tenir l’approche | Identité capteur recoupée ; distance maximale 4 ; vitesse relative maximale 2 pendant deux secondes continues. Une rupture remet le maintien partiel à zéro. |
| Déposer le rapport | Retour engagé, distance maximale 3 au point d’entrée et vitesse maximale 1. |

Les unités appartiennent à un théâtre tactique local. Elles ne valent ni kilomètres, ni coordonnées interstellaires, ni années de campagne. Le domaine emploie `stepGalaxyFlight` avec un pas fixe de 250 ms ; aucune horloge murale n’y avance la scène. La position, la vitesse et le cap sont conservés. Tracer une approche engage l’autopilote, puis les commandes de vol parcourent réellement la distance. Le frein annule l’autopilote et dissipe l’inertie pendant un pas natif.

## Contrat de sauvegarde

`app/game/systems/warpPrototypeSearchV10.ts` exporte `WarpPrototypeSearchRecordV10`, `WarpPrototypeSearchCommandV10` et `WarpPrototypeSearchContextV10`. Le journal optionnel est raccordé sous `warpEpochsV165.prototypeSearchV10`.

Le contexte apporte le propriétaire, la coque, le journal OR-7 V9, le système réellement rejoint, la disponibilité du vaisseau, l’accès au canal du conseil et un éventuel motif de blocage. L’entrée exige un rapport V9 complet de la même campagne et de la même coque, puis la présence réelle dans Oseris. La sélection d’un système dans une carte ne fournit pas cette présence.

Le journal conserve une histoire de commandes et son état calculé. L’inspection rejoue cette histoire et compare chaque champ, y compris les observations et la dernière commande. L’ordre des clés JSON est indifférent ; les champs inconnus, les valeurs absentes et les données incompatibles restent refusés. La liaison V9 utilise sa révision et une empreinte FNV-1a du dossier normalisé, destinée à vérifier sa cohérence, sans prétention de signature cryptographique.

| API | Usage |
| --- | --- |
| `inspectWarpPrototypeSearchV10(raw, owner)` | Lecture sans écriture : `absent`, `valid`, `future-version` ou `invalid-save`, avec `state`. |
| `actWarpPrototypeSearchV10(raw, context, command)` | Une commande acceptée, ou un refus sans mutation. |
| `isWarpPrototypeSearchSuccessorV10(before, after, context)` | Validation d’une seule transition et de sa source. |
| `warpPrototypeSearchSourceMatchesV10(raw, context)` | Liaison OR-7 propriétaire/coque/révision/empreinte, y compris pour un rapport historique après un voyage. |
| `warpPrototypeSearchActiveV10(raw, owner)` | Activité engagée pendant `searching` ou `returning`. |
| `warpPrototypeSearchAccessV10(context, record)` | Motif d’admission refusée, sans simuler une commande. |
| `warpPrototypeSearchViewV10(record)` | Vue du vol, cibles révélées, observations et conditions d’interaction. |

Chaque commande comporte `expectedRevision`. Les commandes sont `start`, `plot`, `fly`, `brake`, `inspect-echo`, `recover-beacon`, `sample-source`, `hold-approach`, `return` et `report`. Un paquet `fly` ne contient que les deux axes bornés et un à quatre pas fixes ; aucune position libre n’est acceptée. `hold-approach` arme le maintien ; les pas de vol suivants doivent effectivement en respecter les conditions.

La pause est une absence de commandes. Le réessai exact d’une dernière commande déjà inscrite confirme son acquittement sans la rejouer. Une révision périmée est refusée. Le retour n’est jamais remplacé par un changement immédiat de position.

Un rapport `complete` exige l’approche tenue puis le retour. Un rapport `withdrawn` ferme un retrait physique et libère la sortie. Une nouvelle sortie après retrait conserve l’histoire et les indices statiques ; elle doit recouper de nouveau la source mobile. Une ancienne observation ne devient pas sa position actuelle. Après un rapport complet, aucun second accomplissement n’est accordé.

Le journal est borné à 8 192 commandes. Les 128 dernières sont réservées au retour : l’exploration s’arrête, tandis que l’autopilote vers l’entrée et le rapport restent praticables. Un test atteint effectivement cette réserve après un départ, joue le retour et confirme sa fermeture avant la limite.

## Vérifications de ce domaine

Commandes exécutées séparément avec un tas Node limité à 384 Mo :

```bash
NODE_OPTIONS=--max-old-space-size=384 node --test tests/warp-prototype-search-v10.test.mjs
NODE_OPTIONS=--max-old-space-size=384 ./node_modules/.bin/tsc --noEmit --skipLibCheck --target ES2022 --module ESNext --moduleResolution Bundler app/game/systems/warpPrototypeSearchV10.ts
NODE_OPTIONS=--max-old-space-size=384 ./node_modules/.bin/eslint app/game/systems/warpPrototypeSearchV10.ts tests/warp-prototype-search-v10.test.mjs
```

**20 tests passent.** Ils couvrent notamment les deux parcours natifs complets, le freinage, les gestes distants refusés, les recoupements, la rupture du maintien, le retour, la reprise JSON, les archives protégées, les mutations de données, les propriétaires alternés et les droits actuels du canal du conseil. Les parcours de test jouent respectivement 106 commandes et 95 pas de simulation pour le conseil, 124 commandes et 112 pas pour la recherche indépendante ; aucune coordonnée de réussite n’est injectée. Ces durées de simulation ne sont pas une mesure du temps de jeu d’un utilisateur.

Le tsc ciblé et ESLint terminent sans diagnostic. Ce tsc ne remplace pas le contrôle global de l’application. Les transactions de campagne et les interactions navigateur disposent de leurs qualifications séparées ; elles ne sont pas déduites de cette suite de domaine.

Le journal des tests contient deux mesures reproductibles d’inspection dans Node :

| Archive inspectée | Taille JSON | Première lecture | Deux lectures suivantes |
| --- | ---: | ---: | ---: |
| Parcours conseil, 106 commandes | 4 712 octets | 0,914 ms | 0,089 / 0,081 ms |
| Journal prolongé, 8 060 commandes | 298 829 octets | 50,295 ms | 6,044 / 6,153 ms |

Les réinspections utilisent un cache limité à deux **contenus**. Une égalité structurelle vérifie tous les champs, et les valeurs retournées sont des copies. Les tests mutent le journal brut après une lecture, la copie retournée, les propriétaires et une projection `toJSON` trompeuse : aucun de ces cas ne contourne la validation. L’optimisation réduit les répétitions aux frontières de sauvegarde ; ces chiffres ne constituent pas une mesure de FPS ni du coût total de `GameClient`.

Les journaux et empreintes sont conservés dans [la preuve de domaine V10](../qa/life-paths-v10-20261210/prototype-search-domain/verification.json). Le [diagnostic BB-E2](../qa/life-paths-v8-20261210/bad-blood-e2-scope.md) garde ses exigences de duel natif, clôture durable et testament antérieur immuable ; cette sortie ne les remplace pas.

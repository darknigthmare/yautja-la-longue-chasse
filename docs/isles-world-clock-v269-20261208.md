# Horloge du monde et temps local des Isles — V269, 8 décembre 2026

## Régression reproduite

Le banc à deux clients a révélé une affectation `seconds = message.seconds` lors d’une synchronisation avec l’aîné. Un client déjà à 100 secondes pouvait revenir à 12 secondes. Le vrai reducer `stepIslesFieldcraftV268` refuse ce recul avec « Temps de terrain invalide. » ; les échéances locales de scan, d’actions et d’autres systèmes utilisent la même chronologie.

## Correction isolée

`app/game/isles/islesWorldClockV269.ts` fournit `createIslesWorldClockV269()` :

```ts
const worldClock = createIslesWorldClockV269();
const world = worldClock.worldSeconds(sceneSeconds);
const adopted = worldClock.follow(hostSeconds, sceneSeconds);
worldClock.reset();
```

Le helper conserve **un seul offset**. Le temps local de simulation reste une valeur externe monotone ; il n’est jamais réaffecté par le helper. L’heure du monde est calculée à partir de cette valeur et de l’offset.

`follow` accepte uniquement des secondes finies comprises entre 0 et `1e9`, la borne déjà utilisée pour les messages `clock` du transport. Il applique une correction uniquement si l’écart entre le temps du monde calculé et l’hôte dépasse strictement **0,5 seconde**, comme le seuil antérieur. Les lectures restent finies et bornées ; une entrée non finie ne modifie pas l’offset. `follow` renvoie un booléen indiquant si une correction a été appliquée.

Le helper ne choisit pas le leader, ne lit pas l’heure système, ne transporte aucun message et n’ajoute aucune donnée de sauvegarde. La décision d’accepter un message de l’aîné reste au protocole existant.

## Contrat d’intégration

- L’heure du monde, les horaires communs et les phases environnementales utilisent `worldSeconds(seconds)`.
- Fieldcraft, IA, actions, temps de récupération et états transitoires conservent le temps local `seconds`.
- La cadence réseau est calculée séparément sur son horloge monotone existante. Une correction de l’heure mondiale ne doit ni repousser ni déclencher une rafale d’envois.
- L’aîné envoie **le temps du monde calculé**, exactement : `{ type: "clock", seconds: worldClock.worldSeconds(seconds) }`.
- Lorsqu’un suiveur devient l’aîné, il conserve son offset. Il ne faut pas réinitialiser cette horloge au passage de relais, car cela ferait réapparaître son ancien temps local comme heure commune.
- `reset()` est destiné à un nouveau monde ou une session indépendante.

L’agent propriétaire d’`IslesModeV1.tsx` réalise ce raccord ; cette modification du helper ne change aucun fichier de scène, de transport, de gameplay ou de sauvegarde.

## Vérification

Commande exécutée :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/isles-world-clock-v269.test.mjs
```

**7 tests PASS** : hôte inférieur/supérieur sans mutation du temps local ; seuil exact de 0,5 seconde ; passage de relais conservant l’heure mondiale ; cadence et échéance locales indépendantes ; entrées invalides et limites du protocole ; remise à zéro et isolation des sessions ; régression avec le vrai fieldcraft.

Le dernier test reproduit d’abord le rejet historique avec le reducer de production. Il suit ensuite le temps local croissant tout en adoptant une heure hôte inférieure puis supérieure. Le scan conserve son échéance et ne redevient disponible qu’après le délai local réel : l’ajustement du monde ne bloque pas sa chronologie et ne contourne pas sa récupération.

Le helper laisse l’heure mondiale se réajuster, y compris vers une heure antérieure, afin de conserver le comportement de synchronisation prévu. Il ne fournit pas de compensation de latence, de lissage du jour/nuit ou de nouveau protocole d’élection. Le banc à deux clients reste le contrôle du raccord réel de la scène et du transport ; ces sept tests ne le remplacent pas.

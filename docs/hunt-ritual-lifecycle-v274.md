# Rites V274 — anatomie visible et libération des supports

Base examinée : `11092e71109653d6bb04b65b05f2df04771b05cc`.
Le travail porte sur les opérations réelles de chasse, sans nouvelle texture,
récompense, durée de geste ni changement du Code d'honneur.

## Deux défauts reproduits

### Goutte issue d'une tête déjà masquée

Une séquence native `flay` → `carry` → `hang` permet ensuite d'admettre un
`harvest-skull` sur le corps suspendu. Le rendu masque la tête dès 44 % du
prélèvement, mais l'émetteur de gouttes attendait le reçu final pour utiliser
le cou. À 52 % environ, la goutte partait encore du point de tête, environ
6,24 unités sous le cou pour le corps testé.

Le prédicat privé `huntCorpseSkullRemovedV274` dans `HuntCanvas.tsx` est partagé
par le rendu et l'émetteur. Il repose sur le reçu existant ou sur la même
opération de prélèvement active au-delà de son seuil de séparation. En cas
d'interruption avant confirmation, la présentation retrouve la tête et son
émetteur ; aucun spécimen ni reçu n'est accordé. Ce lot conserve ce contrat de
présentation réversible avant la fin de l'opération.

### Crochet occupé par un corps effacé

Après une suspension puis un `erase` terminé, le corps disparaissait mais
conservait `supportId` et `hangingAt`. Le menu, l'admission et l'avancement d'une
nouvelle suspension comptaient ce corps invisible comme occupant. Une deuxième
proie ne pouvait donc pas utiliser le crochet.

La fin effective de `erase` libère maintenant ces deux propriétés physiques.
Le témoin historique `hung`, la date de suspension, les témoins et les reçus
restent conservés. Les contrôles d'occupation de l'interface et des règles
ignorent aussi les corps effacés.

Les sauvegardes V270–V273 valides qui conservaient cette ancienne attache sont
normalisées après tous les contrôles de structure, d'identité et de reçus du
registre. La copie normalisée perd seulement son occupation présente. L'entrée
fournie au restaurateur n'est pas modifiée et l'historique du rite reste intact.
Un support disparu n'invalide plus la sauvegarde d'un corps déjà effacé ; un
reçu d'effacement manquant reste rejeté.

## Modules modifiés

- `app/game/HuntCanvas.tsx` : un seul prédicat pour l'absence de tête visible
  et l'origine du sang.
- `app/game/systems/ritesOfHuntV77.ts` : libération au terme de l'effacement,
  occupation active et normalisation des anciens attachements effacés.
- `app/game/systems/huntRitesRuntimeV77.ts` : même règle d'occupation dans le
  menu et la vérification des supports restaurés.

## Vérification ciblée

`tests/hunt-ritual-lifecycle-v274.test.mjs` expose uniquement dans son bundle
de test les fonctions de production existantes. Il ne substitue aucune copie
simplifiée des règles. Ses cinq cas vérifient :

1. Une vraie suspension suivie d'un prélèvement actif, le masquage du crâne
   dans les appels de dessin et l'origine des gouttes avant, pendant et après
   le prélèvement.
2. L'interruption avant reçu : tête visible, émetteur correspondant et aucun
   spécimen ajouté.
3. Deux corps natifs successifs sur le même support après effacement du premier,
   avec les reçus uniques conservés et un checkpoint restaurable.
4. L'arrêt de l'émission pour un corps normalement effacé, qui fonctionnait
   déjà avant V274 grâce au descripteur de suspension.
5. La restauration d'un ancien corps effacé encore attaché, sans son support,
   l'absence de mutation de l'entrée et le rejet d'un effacement sans reçu.

Les défauts de l'émetteur et de l'occupation ont échoué sur la base avant leur
correction. Le cas d'ancienne sauvegarde a également échoué avant normalisation.

Commande exécutée :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/hunt-ritual-lifecycle-v274.test.mjs \
  tests/hunt-rites-v77.test.mjs \
  tests/carcass-anatomy-v112.test.mjs \
  tests/hunt-rituals-runtime-v270.test.mjs
```

Résultat : **46 tests réussis, aucun échec, abandon ou test ignoré**.
Ces contrôles portent sur les fonctions natives et les commandes de rendu
en mémoire ; ils ne constituent pas une inspection artistique en navigateur
ni un parcours de campagne complet. La preuve navigateur du lot V274 est
documentée séparément par le rapport de livraison.

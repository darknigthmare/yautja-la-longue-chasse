# Contenu réservé aux Bad Bloods

Décision du 12 décembre 2026 : le contenu Bad Blood sert aux ennemis Bad Blood.
Le joueur n'y a accès que s'il devient lui-même Bad Blood.

## Ce qui est réservé

La liste est une donnée : `app/game/data/badBloodContentV1.json`.

- Apparences complètes : `spiderman-skinner` et `spiderman-skinner-rat-outfit`.
- Pièces isolées de ces deux apparences, même montées sur un autre corps
  (masque en peau de visage, biomasque revêtu, couvre-bouche, etc.).
- Modèles d'arsenal : épée, lame de poignet et lame courbe de Skinner.

Les trois chasseurs `spiderman-hunter-01` à `03` restent ouverts à tous.

## Quand le joueur y a droit

Quand la justice du clan l'a déclaré Bad Blood : `save.justice.declaration`
vaut `bad-blood`. Les autres statuts (reconnu, exilé, accusé, sous condition)
n'ouvrent rien.

## Où la règle s'applique

| Endroit | Effet |
|---|---|
| `app/game/systems/badBloodContentV1.ts` | Règle pure : ce qui est réservé, qui y a droit, retrait du contenu réservé d'une apparence. |
| `app/game/save.ts` | À la lecture d'une sauvegarde, l'apparence et les tenues enregistrées perdent le contenu réservé si le joueur n'est pas Bad Blood. |
| `app/game/UserHunterVariantEditor.tsx` | Les apparences et pièces réservées ne sont proposées qu'à un Bad Blood. |
| `app/game/ProducedArsenalSection.tsx`, `app/game/producedArsenal.ts` | Les modèles réservés ne sont listés et équipables que par un Bad Blood (refus `bad-blood-only`). |

La présentation du trophée « visage humain » dépend de l'apparence Skinner du
joueur. Elle suit donc la même règle sans code supplémentaire.

Le boss Skinner de New York et les ennemis Bad Blood ne sont pas touchés.
La page `/dev` d'essai des apparences montre toujours tout le catalogue ; une
sauvegarde d'essai qui n'est pas Bad Blood perd le contenu réservé à la relecture.

## Vérifications

- `tests/bad-blood-content-v1.test.mjs` : cinq tests de la règle, de la
  sauvegarde et de l'arsenal.
- Tests mis à jour pour équiper Skinner avec un chasseur déclaré Bad Blood :
  `produced-arsenal`, `produced-arsenal-save`, `produced-arsenal-render`,
  `spiderman-skinner-sprites-v1`, et la fixture de la clinique.
- Pas d'essai dans le navigateur pour cette règle.

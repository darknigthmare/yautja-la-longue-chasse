# SPEE : univers persistant (23/12/2026)

Demande : une infinité de mondes, légers à charger, où tout reste en place après le départ.
Story : SPEE-CARRIERE-V36. Contrats de sauvegarde généraux : `docs/spee/SPEE_Persistance.md`.

## Avant

Le générateur créait déjà des mondes sans fin, mais la mémoire en oubliait presque tout : 8 régions vivantes, 128 forages,
16 galeries, un seul abri et 48 dépouilles **pour tout l'univers**. Un second monde effaçait le premier.

## Maintenant

- Chaque monde foulé a sa fiche, dans la base IndexedDB `yautja.spee.mondes`. Elle n'est lue qu'à l'arrivée sur ce monde.
- Les registres habituels ne gardent que le monde présent. Le reste se recrée depuis son adresse, comme avant.
- La fiche tient : l'abri, les forages, les galeries, les dépouilles laissées ou pendues,
  les épaves et capsules des missions finies, les bêtes de 32 régions, les dates et le nombre de descentes.
- Les cités gardaient déjà les visites et les bannis abattus, dans leur propre registre.
- Au retour : « Monde connu · Dernier passage il y a … · Abri debout · N forages ».
- Le vaisseau garde le cap de l'abri sur tout le monde : le sol a tourné pendant l'absence.
- Atlas, « Mondes foulés » : la liste de ces mondes, une recherche, et un clic ouvre leur système.
- Une longue absence passe en bloc : les plantes repoussent, les vieilles bêtes meurent et laissent des petits, un troupeau chassé se remplit peu à peu.

| Fichier | Rôle |
|---|---|
| `worldMemory.ts` | forme de la fiche, contrôle strict, réunion de deux états, temps passé au loin |
| `worldShelf.ts` | base du navigateur, ou mémoire simple pour les tests |
| `worldKeeper.ts` | départ, arrivée, écriture toutes les 20 s, message de retour |
| `KeptWorlds.tsx` | liste dans l'atlas |
| `data/worldMemory.json` | tous les réglages |

## Sûreté

- Une fiche abîmée, illisible ou d'une version future est laissée telle quelle : jamais réécrite, et le joueur est prévenu.
- Chaque fiche et sa ligne de liste sont écrites dans la même transaction.
- Le livre des trophées est relu une seule fois par session au lieu de chaque sauvegarde.

## Mesures (Node, sans navigateur)

Livre plein, 1 024 prises sur 512 mondes : 376 Ko, 31 ms pour le contrôler. Un système généré : 0,04 ms.

## Interprétation

Vitesses de repousse, de vieillissement et de retour des troupeaux : choix du projet.

## Vérifications

- `tests/spee-world-memory.test.mjs`.
- Recette `qa-spee-exo-hunt.mjs memoire` : creuser, dresser un abri, partir en orbite, lire l'atlas, redescendre, voler jusqu'à l'abri.
- Captures : `production/qa/evidence/spee-persistance-20261223/`.

## Limites

- Un seul univers par navigateur, partagé par toutes les expéditions de SPEE.
- L'export d'une partie ne contient pas les mondes lointains.
- 128 forages et 16 galeries par monde ; 1 024 prises, 512 mondes étudiés et 1 024 vestiges visités en tout.
- Pièges et capteurs reviennent à la ceinture au départ, comme avant.

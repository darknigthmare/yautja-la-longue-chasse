# Contrats de ruche — 23 décembre 2026

Les trois contrats du mode Queen Hunt se jouent en temps réel. Une reine attend au fond de la galerie.
La mission « Chaleur sous la glace » ne règle plus aucun contrat.

## Règles

- Le contrat se prend à bord, puis « Partir pour la ruche » ouvre la chasse. Un même contrat ouvre toujours la même ruche.
- Pour gagner : tuer la reine, prendre son crâne, embarquer vivant. Il n’y a plus de score minimal.
- Repli ou mort : le contrat est refermé sans récompense. Rendre un contrat avant le départ n’enregistre rien.
- Le résultat, le crâne et les matériaux sont écrits ensemble, une seule fois. L’honneur découle du résultat enregistré.
- Ces ruches ne comptent pas pour les rangs et n’écrivent jamais `firstQueenResolved`.

| Taille | Contenu joué | Durée indicative | Récompense |
| --- | --- | --- | --- |
| Petite | drones, jeune reine | 10 min | 400 d’honneur, crâne, chitine |
| Moyenne | drones, un prétorien, reine | 18 min | 700 d’honneur, crâne, chitine, acide figé |
| Grande | drones, deux prétoriens, créatures de givre, reine adulte | 25 min | 1 100 d’honneur, crâne, plaque de crête royale, acide figé, résine royale |

## La reine

- Elle est fixée à son socle, tournée vers la gauche, et ne bouge jamais. Vivante, elle barre le passage.
- De loin, elle inspire puis souffle au ras du sol. Un rebord met à l’abri ; un pilier absorbe presque tout.
- De près, elle ouvre la mâchoire puis mord. Il faut reculer.
- Après le souffle, sa joue s’ouvre : les coups y font 1,6 fois leurs dégâts, contre 0,3 au repos.
- Hors de sa portée, elle ne prend aucun dégât : on ne l’abat pas de loin sans risque.

Le moteur reçoit un champ facultatif `rootedBoss` dans le niveau personnalisé (`huntRootedBossV1.ts`).
Un niveau sans ce champ garde son comportement et son empreinte. Les valeurs sont dans `app/game/data/queenContractV1.json`.

## Sources

- Tailles, durées, honneur et contenu : bible de campagne, « Mode Queen Hunt ». La bible les donne comme proposés.
- Images de la reine, jet d’acide et décor : lot du Berceau enfoui (`public/game/xeno-prime/berceau-v1/`), sans retouche.
- Boucle de combat : reprise du Berceau enfoui (souffle, morsure, fenêtre de vulnérabilité).

## Interprétations

- La reine de la ruche moyenne a une taille intermédiaire : la bible ne donne pas son âge.
- La jeune reine utilise l’image de l’adulte, réduite. Aucune image de jeune reine n’existe.
- « Matériaux rares » devient plaque de crête, acide figé et résine.
- La variante de la planète hôte est la créature de givre de Nivalis-K.
- Les points de vie, dégâts, portées et temps d’annonce sont proposés.

## Ce qui manque

- **Facehuggers et guerriers** : la bible les prévoit, mais le catalogue de chasse n’a ni corps ni animation pour eux. Ils sont absents, sans remplaçant.
- Un seul monde hôte, glacé. Le choix de la ruche sur la carte galactique n’est pas fait.
- Une chasse interrompue par un rechargement ne reprend pas en cours : le contrat reste ouvert et se rejoue.
- Le crâne de reine n’a pas d’image propre dans la salle des trophées ; elle affiche l’image générique.
- Le crâne est rangé sous la mission hôte. Il peut donc compter là où le jeu demande un trophée de cette mission.
- Les prises secondaires faites sur les gardes ne sont pas rapportées.
- La vue à la première personne n’est pas proposée dans ces ruches. La morsure ne se pare pas.
- Le décor se répète avec un raccord vertical visible : l’image n’est pas faite pour être mise bout à bout.
- Durées et équilibrage n’ont pas été mesurés par une partie complète.

## Vérification

- `node --experimental-strip-types --test tests/queen-contract-v1.test.mjs`
- `CHROMIUM_PATH=… node scripts/qa-queen-contract-v1.mjs --save <dossier> petite grande`

Captures : `production/qa/evidence/contrats-ruche-20261223/`.

La recette navigateur place le chasseur devant la reine, endort les gardes et baisse la vie de la reine avant le dernier coup.
Le cycle de la reine, le coup, le rite, l’embarquement et la sauvegarde sont ceux du jeu.

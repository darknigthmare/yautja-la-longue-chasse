# SPEE · Chiens de chasse, chenil et sifflet (23/12/2026)

Story : `SPEE-CHIEN-V21` · bible SPEE V96 (compagnon : ordres, santé, loyauté, chenil,
récupération sans perte arbitraire).

## Deux races, jamais mélangées

| | Chien à cornes | Chien à tresses |
|---|---|---|
| Référence | meute du film de 2010 | chiens du film de 2018 |
| Aspect | écailles bleu-vert et rouille, éventail de longs piquants sur les épaules, quatre paires de cornes vers l'avant, grande gueule | cuir vert à taches sombres, tresses noires derrière le front, défenses de la mâchoire basse, yeux orange |
| Sang | rouge | vert |
| Rôle vu à l'écran | débusque et sépare une proie, rappelé au sifflet avant la mise à mort | piste et rapporte |
| Dans SPEE | plus solide, tient la bête aux abois 26 s, brise une charge | plus rapide, flaire deux fois plus loin, rapporte la lance |

Les noms de race du jeu sont descriptifs. Aucune image de la franchise n'est dans le dépôt :
les modèles sont écrits en code, d'après l'étude des images publiques.

## Règles

- **Chenil** (carnet, page « Chenil ») : le clan prête un chien à ceux qui ont des trophées
  (2 pour le chien à cornes, 4 pour le chien à tresses). Quatre au plus. Un chien à tresses sort seul, les chiens à cornes sortent en meute.
- **Ordres** : `Y` cherche, débusque, puis siffle le retour ; `Maj Y` alterne garde, attente
  et pied. Au tactile : bouton « Ordres ». À la manette : LS + Menu.
- **Chercher** : il flaire la bête adulte la plus proche et la marque sans l'alerter.
- **Débusquer** : il contourne la bête et la tient aux abois, du côté opposé au chasseur.
  La bête le mord. Il ne lui retire jamais un point de vie.
- **Garder** : il brise une charge contre le chasseur, puis reprend son souffle.
- **Honneur** : la prise reste digne, mais une bête tenue par le chien ne compte pas comme
  approchée. Jamais d'ordre contre les jeunes, les mères ni les faibles.
- **Blessure** : à terre il ne meurt pas. Un soin (`H`), le temps, ou la navette le relèvent.
- **Pas de téléportation au sol** : trop loin, il court, ou on revient le chercher. La page du
  chenil peut le rappeler à bord.
- Registre strict `spee.exo.hounds` ; illisible, il est conservé et jamais remplacé.

## La meute (ajout du 23/12)

Dans le film de 2010, les chiens à cornes chassent en groupe : ils débusquent, séparent une
proie, et un sifflet les rappelle avant la mise à mort. Repris ici :

- les chiens à cornes du chenil suivent le premier, trois au plus ;
- aux abois, chacun prend un côté de la bête. Elle mord l'un ou l'autre, et la meute la
  tient 35 % de temps en plus par compagnon debout ;
- en garde, chacun peut briser une charge à son tour ;
- à terre, un compagnon se soigne sur place comme le premier ; il n'est pas abandonné ;
- la meute ne tue pas et ne change pas l'honneur.

Le nombre de trois, les écarts et les bonus sont des choix de jeu. Les compagnons ne sont pas
enregistrés au sol : au rechargement ils ressortent près du premier. Captures :
`production/qa/evidence/spee-meute-20261223/`.

Durées, dégâts, seuils et portées sont des **choix de jeu**
(`app/game/spee/data/exoHounds.json`).

## Vérifié

- `tests/spee-exo-hounds.test.mjs` ; types et lint SPEE ; suite SPEE complète.
- Recette navigateur : `node scripts/qa-spee-exo-hunt.mjs chien chiensoin lancerapportee chientactile`.
- Captures : `production/qa/evidence/spee-chiens-20261223/`.

## Limites

- Équilibrage calculé, pas joué longuement. Sons synthétisés, non écoutés.
- Les deux races ne sortent jamais ensemble.
- Il traverse les troncs. Il ignore les colosses, les bannis, les gardes et les plantes.
- 47 000 à 49 000 triangles par chien de près ; allégés à distance (`SPEE_DETAIL_20261223.md`).
  Pas de mesure sur une vraie carte graphique.

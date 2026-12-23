# SPEE · Les colosses

Story: SPEE-COLOSSES-1222. Demande du 22 décembre 2026 : « fait aussi 200 autre plus colossaux ».

## Ce que le joueur vit

Sur 42 des 48 mondes de chasse, une ou deux espèces colossales. Leur silhouette se voit de loin, leur pas fait trembler l'image et le sol sonne avant qu'on les distingue. Un relèvement donne leur distance.

Deux façons de les inscrire au registre :

1. **Observer.** Rester immobile, le colosse dans l'axe, à moins de 260 m, pendant cinq secondes.
2. **Abattre.** La peau dévie les coups. Trois ou quatre nœuds lumineux, à hauteur de lame sur les membres, tiennent la bête debout. Tous rompus, elle s'agenouille onze secondes : il faut alors frapper le corps. Sinon elle se relève, la moitié des nœuds guéris.

Un colosse n'est pas un trophée : il ne donne **aucun honneur** (l'honneur ne vient que des prises, voir `exoTrophies.ts`). La marque prélevée rend un soin et une charge. La terre reste vide soixante jours.

## Espèces

208 espèces : 13 plans de corps × 16 formes, générées par le code, sans image ni modèle importé.
Plans : long cou, montagne à six pattes, marcheur des brumes, serpent, gueule d'abîme, marcheur sur les poings, cloche des nuées, voilure, bastion, porte-défenses, bélier cuirassé, ossuaire, récif. Les marcheurs font de 10 à 62 m de haut ; cloches et voilures dérivent entre 34 et 68 m et ne se chassent pas.

## Règles (`exoTitanRules.ts`, valeurs dans `data/exoTitans.json`)

- **Place** : une cellule de 1 500 m sur le globe, tirage fixe par monde ; ni vestige, ni hameau, ni falaise sur la ronde.
- **Humeur** : paisible (seulement s'il est blessé), farouche (prévient, puis charge), prédateur (chasse à vue). Le voile et la météo réduisent ce qu'il voit.
- **Attaques** : piétinement, balayage, jet de roche. L'arme se dresse, un cercle marque le sol, la visée se fige à 45 % de la menace. L'esquive ou le recul suffisent.
- **Pas** : la foulée est calculée d'après la longueur de la patte, les semelles ne glissent pas au milieu de l'appui.
- **Sauvegarde** : `spee.exo.colossi`, version 1, validation stricte ; un registre illisible est conservé tel quel.

## Vérifications

- `tests/spee-titans.test.mjs` (8 essais) et `tests/spee-lineages.test.mjs` (budgets de triangles, volumes fermés).
- Recette navigateur : scènes `colosse`, `colosseduel`, `colossetactile` de `scripts/qa-spee-exo-hunt.mjs` ; captures dans `production/qa/evidence/spee-colosses-20261222/`.

## Limites connues

- Aucune mesure sur vraie carte graphique ni sur téléphone : le navigateur de recette dessine en logiciel.
- Pas de paroles ni de cris propres à chaque espèce : les sons du combat sont partagés, seul le pas est nouveau.
- Un colosse ne renverse pas les arbres et ignore la faune.
- Le combat complet jusqu'à la chute est prouvé par les tests de règles, pas joué de bout en bout dans le navigateur.

## Relevé de progression

`node scripts/progression.mjs` compte les espèces, mondes, modules et tests du dépôt, et les écarts de bible listés dans `docs/progression.json`.

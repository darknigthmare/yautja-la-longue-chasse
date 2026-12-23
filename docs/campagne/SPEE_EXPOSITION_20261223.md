# SPEE · Exposition, abri et tempêtes (23/12/2026)

Story : `SPEE-EXPOSITION-V20` · bible SPEE V78 (température, atmosphère, rayonnement, vide).

## Ce que dit la franchise, et ce qui est un choix de jeu

- Les films et leurs fiches montrent des chasseurs qui recherchent les climats chauds et
  humides, portent une résille qui garde le corps au chaud, et un masque qui filtre l'air.
  Ils ont chassé sur la glace. Le masque n'est pas un scaphandre.
- Aucune source ne donne de durée. Les durées, les pourcentages et les dégâts de ce lot sont
  des **choix de jeu**, réglables dans `app/game/spee/data/exoClimate.json`.
- Le danger de chaque monde vient du catalogue de la bible (champ « danger ») : il était écrit,
  il n'avait aucun effet.

## Règles

| Climat | Protection | Par temps calme | Un rocher abrite |
|---|---|---|---|
| Climat de chasse | Résille | aucune usure | oui |
| Vents abrasifs | Résille | aucune usure | oui |
| Froid | Résille chauffante | lente | oui |
| Fournaise | Résille | aucune usure | oui |
| Air chargé (foudre) | Résille | aucune usure | non |
| Air toxique | Filtre du masque | lente | non |
| Air ténu (lunes) | Réserve d'air | lente | non |
| Rayonnement | Écran du masque | lente | non |

- En pleine tempête la protection tient environ 105 s. À zéro, la vie baisse lentement
  (≈ 2,4 points par seconde). Le voile n'est pas rompu ; la parade et l'esquive n'y font rien.
- Abris : navette (14 m), feu ou camp (5 m), sous terre : la protection revient en 11 s.
  Entre les murs d'une cité ou sous le vent d'un rocher : 35 % seulement passent.
- Chaque monde a **sa** tempête, avec son nom, ses grains (givre, éclats de verre, braises,
  micrométéorites, spores, poussière, particules chargées) et sa teinte.
- Le masque annonce la tempête jusqu'à 75 s avant : elle vient du même front météo que le ciel,
  la prévision est donc exacte. Sur un même lieu, une tempête souffle environ 14 % du temps.
- La tempête couvre aussi les bruits, l'odeur et la vue des bêtes : elle sert l'approche.
- Chaleur humide : souffle rendu 20 % plus vite. Corps gelé sans résille : 30 % moins vite.
- Seul le temps joué à pied compte. La réserve est gardée dans `spee.exo.exposure`
  (registre strict ; illisible, il est conservé et jamais remplacé).

## Vérifié

- `tests/spee-exo-climate.test.mjs` ; types et lint SPEE ; suite SPEE complète.
- Recette navigateur : `node scripts/qa-spee-exo-hunt.mjs climat climatvide tempetes climattactile`.
- Captures : `production/qa/evidence/spee-exposition-20261223/`.

## Limites

- Équilibrage calculé, pas joué longuement. Sons synthétisés, non écoutés.
- Les bêtes et les gens ne cherchent pas d'abri. Le vol n'est pas gêné par la tempête.
- L'abri « sous le vent » lit le relief, pas les arbres ni les colosses.
- Pas de mesure sur une vraie carte graphique : le voile ajoute quatre couches transparentes.

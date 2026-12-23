# SPEE · Événements de monde datés : météores et grandes migrations (23/12/2026)

Story : `SPEE-EVENEMENTS-V22` · bible SPEE V79 (`docs/spee/SPEE_Evenements_V79.md`, EVT-01 à EVT-15).

Un monde vit sans attendre le chasseur. Chaque événement a une date, calculée d'après le monde
et l'horloge : deux passages au même moment trouvent la même chose, et rien n'apparaît devant
soi.

## Pluie de météores

- Toutes les 35 minutes environ, pendant 5 minutes. Le panneau du monde l'annonce 5 minutes avant.
- Les étoiles filantes viennent toutes d'un même point du ciel.
- Des pierres touchent le sol. Le masque prévient 4 secondes avant, à moins de 70 m, avec la
  distance et la direction. Le souffle blesse au centre et s'éteint à 8 à 15 m.
- Les villes, les haltes des peuples et la navette sont épargnées. La faune proche s'enfuit.
- Le cratère reste 15 minutes. Une fois refroidi, une pierre assez grosse laisse du
  **fer céleste** : 1 à 3 métal, une seule fois, même après un rechargement.

## Grande migration

- Toutes les 42 minutes environ, pendant 10 minutes : 21 à 30 bêtes du monde traversent la région en
  colonne, la meneuse devant et les jeunes au milieu.
- Marcher au milieu couvre le bruit et l'odeur du chasseur.
- Un coup bruyant, une course ou une chute de pierre emballe la colonne : elle piétine ce
  qu'elle croise, puis se calme en 15 secondes.
- Suivre la colonne 45 secondes l'inscrit une fois au carnet.
- **Honneur** : aucune prise n'en donne. Les jeunes ne sont jamais des cibles.

Registre strict `spee.exo.events` ; illisible, il est conservé et jamais remplacé. Durées,
dégâts et portées sont des **choix de jeu** (`app/game/spee/data/exoEvents.json`). La franchise
ne montre ni pluie de météores ni migration jouable : ce lot est une création du projet.

## Vérifié

- `tests/spee-exo-events.test.mjs` (13 essais) ; types et lint SPEE ; suite SPEE complète.
- Recette navigateur : `node scripts/qa-spee-exo-hunt.mjs meteores migration evenementtactile`.
- Captures : `production/qa/evidence/spee-evenements-20261223/`.

## Limites

- Équilibrage calculé, pas joué longuement. Sons synthétisés, non écoutés. Pas de mesure sur
  une vraie carte graphique.
- La colonne traverse les troncs. Montures, chiens et prédateurs n'y réagissent pas.
- Une pierre ne blesse pas les bêtes. Une plante au point d'impact reste debout.
- Les blessures et les morts de la colonne sont oubliées au rechargement.

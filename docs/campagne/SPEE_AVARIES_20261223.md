# SPEE : avaries et réparation du vaisseau (23 décembre 2026)

Story : SPEE-AVARIES-V19. Demande : combler les manques de la bible SPEE, fidèle à la franchise quand une référence existe.

Bible (« Systèmes embarqués ») : dégâts localisés, alertes, réparations au hangar, mode de secours, et une destruction qui ne supprime jamais la progression.

## Sept pièces

| Pièce | Endommagée | Hors service |
| --- | --- | --- |
| Propulseurs bâbord, tribord, central | moins de vitesse | encore moins ; le nez tire vers le côté faible. Jamais sous la moitié |
| Canons bâbord et tribord | cadence plus lente | l'autre canon tire seul ; sans aucun canon, un tir de secours lent |
| Émetteur de bouclier | bouclier réduit | bouclier au tiers |
| Capteurs | balayage plus lent à revenir | plus d'aide à la visée |

États : intact, marqué (aucune perte), endommagé, hors service. Le tir touche la pièce qui lui fait face. Une pièce morte laisse passer le coup vers sa voisine.

## D'où viennent les avaries

- Un tir de duel qui traverse le bouclier.
- Une roche ou une épave heurtée trop vite.
- La garde de sécurité qui arrête un vaisseau lancé au-delà de 700 u/s. Une étoile brûle les capteurs. La croisière ne marque rien.

## Réparer

| Où | Comment | Résultat |
| --- | --- | --- |
| À l'arrêt dans le vide | **O**, 5 s, un métal noir ou un cristal selon la pièce, sinon une résine | la pire pièce remarche (60 %) |
| À quai | **O**, 2 s, un matériau par pièce cassée | tout à neuf ; sans matériau, tout remarche |
| Hangar du vaisseau de clan | rien à faire | tout à neuf, gratuit |

Bouger annule le travail sans rien coûter. Chaque coque garde ses avaries dans `spee.star.damage`, registre strict : illisible, il est conservé et jamais remplacé.

## Références et choix

- **Référence** : l'éclaireur de 1987 porte trois propulseurs externes et deux canons à plasma à l'avant. Sa coque est légère : la fiche du wiki rapporte qu'un seul tir de canon d'épaule l'a éventré et fait s'écraser.
- **Choix de jeu** : seuils, coûts, durées, émetteur de bouclier et capteurs comme pièces séparées, réparation à quai. La chute immédiate n'est pas reprise, à cause de la règle de la bible sur la progression.

## À l'écran

Tôles brûlées, métal nu et braises suivent la forme de chaque coque. Une pièce atteinte crache des étincelles ; un propulseur mort perd sa flamme et ses lumières. Un schéma vu du dessus colore chaque pièce et propose la réparation.

## Vérifier

```
node --test tests/spee-star-damage.test.mjs
SPEE_QA_CHROMIUM_PATH=… node scripts/qa-spee-avaries.mjs <SPEE.html>
```

La recette écrit un état de départ abîmé, puis joue avec les commandes du joueur. Captures : `production/qa/evidence/spee-avaries-20261223/`.

## Limites

- Équilibrage non joué ; sons synthétisés, non écoutés ; aucune mesure sur vraie carte graphique.
- Les brûlures se voient sur les quatre navettes, pas sur le vaisseau de clan vu de loin, qui a pourtant ses avaries.
- Les coques à un ou deux réacteurs dessinés portent quand même trois propulseurs dans les règles.
- La notice des vaisseaux restait affichée hors duel et cachait l’invitation du banni : corrigé dans ce lot.
- Les avaries ne jouent que hors du système solaire et n'affectent ni le vol au sol ni le tir sur les roches.

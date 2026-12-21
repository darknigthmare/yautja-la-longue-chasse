# SPEE 12 · Équipement de terrain

Depuis SPEE 13, un avant-poste peut devenir une [base modulaire visitable](bases-terrestres.md). Le hangar permet aussi de transférer la progression du terrain.

## Première expédition

1. Au hangar, ouvre **Équipement** avec **U** ou le bouton à l’écran. Dans **Contrats**, accepte *Ouvrir la piste*. Tu pars avec deux unités de fer, un quartz et une cellule de saut.
2. Sur Terre, pose la navette sur un terrain dégagé et descends à pied. Éloigne-toi de la coque. Le masque chargé fait apparaître un anneau au-dessus des cristaux.
3. Ouvre **Terrain**. Sur le radar, le haut correspond à ton regard. Le fer apparaît en orange, le quartz en cyan et le carbone en violet. Choisis un filon, relève son cap puis ferme le panneau pour marcher. Oriente-toi vers lui à moins de 3 m et appuie sur **Prélever**.
4. Déploie une balise depuis **Terrain**. Le jeu cherche un emplacement à 2,75 m, en commençant devant toi. Le panneau précise le cap retenu. Reviens au hangar pour livrer le contrat.
5. Pour établir une réserve fixe, retourne à moins de 4 m de la balise. Dans **Fabrication**, construis un avant-poste. Dans **Installations**, dépose des matériaux ou reprends-les à l’unité. Depuis la navette en vol terrestre, **Viser le site** définit sa position comme destination.

## Fabrication

| Plan | Fer | Quartz | Carbone | Usage |
| --- | ---: | ---: | ---: | --- |
| Balise | 1 | 1 | 0 | Repère de navigation déployé à pied |
| Avant-poste | 3 | 2 | 1 | Transforme une balise en atelier avec un coffre de 24 unités |
| Paquetage | 3 | 0 | 2 | Passe de 12 à 20 unités |
| Extracteur | 2 | 2 | 1 | Passe de 2 à 3 unités par filon et de 3 à 4,5 m de portée |
| Cellule de saut | 0 | 2 | 1 | Alimente la réserve pour le saut hyperspatial |

Les trois derniers plans sont disponibles au hangar ou dans un avant-poste. Leur coût est débité du paquetage. Un prélèvement partiel épuise le filon. Un paquetage plein conserve le filon intact. Dans **Fabrication**, abandonner une unité la supprime définitivement.

Un maximum de 16 sites est autorisé, distants d’au moins 8 m. Le démontage d’un site exige de vider son coffre et de garder une place libre pour le fer récupéré.

## Contrats et troc

Un seul contrat peut être actif. Chacun se livre une fois au hangar. Les preuves existantes comptent et annuler conserve le matériel. Une réserve pleine bloque le versement et préserve le contrat.

| Contrat | Condition | Gain en minerais spatiaux | Gain en cellules |
| --- | --- | ---: | ---: |
| Ouvrir la piste | Avoir prélevé un filon et conserver une installation | 2 | 1 |
| Réparer la baie | Remettre 3 fer et 2 carbone du paquetage | 3 | 1 |
| Entre deux postes | Maintenir un avant-poste et un second site distant d’au moins 100 m | 5 | 2 |

Le minerai spatial gagné au minage, par contrat ou par troc se stocke à part, jusqu’à 60 unités. Au hangar, le comptoir reprend deux unités identiques contre un minerai et vend une unité contre un minerai. Il démarre avec huit exemplaires de chaque matière et ne peut en détenir plus de 99 par type. Le raffinage convertit trois minerais en une cellule. La réserve accepte six cellules.

Ces missions logistiques sont des créations de jeu. Aucun trophée, rang ou point d’honneur ne s’achète ici. Voir les [principes d’économie et de factions](../spee/SPEE_Economie_Factions.md).

## Portée technique

- Les filons sont fictifs, générés de façon déterministe sur Terre, avec des distances et caps WGS84. Le radar porte à 32 m. Les 4 096 derniers filons épuisés sont mémorisés dans l’ordre de collecte. Les plus anciens peuvent réapparaître au-delà de cette limite.
- Chaque prélèvement recalcule la position depuis l’identifiant du filon. Le jeu vérifie la marche au sol, la portée, le cap, la coque, les obstacles et la ligne de vue tous les 30 cm. La collecte est suspendue pendant le rappel. Un site exige un terrain sec, dégagé et stable sur huit points d’appui.
- Les installations sont des obstacles pour la marche, le rappel et la pose depuis SPEE 13. Le rendu des sites est limité à 850 m de distance et à une hauteur de vol de 650 m. Les installations restent enregistrées si une nouvelle donnée de relief ou de voirie rend temporairement leur emplacement impraticable. Le site et ses stocks redeviennent accessibles si les conditions le permettent.
- La sauvegarde locale versionnée de SPEE 13 utilise la clé `spee.earth.field-kit.v2` et importe l’ancienne clé v1. Le pilotage reste séparé. Toute écriture vérifie la révision et relit le contenu précédent. Une modification détectée dans un autre onglet exige un rechargement. Un échec d’écriture annule la transaction. Un enregistrement incompatible est préservé et une session temporaire est signalée à l’écran. Il n’y a pas de synchronisation entre appareils.
- Tests ciblés avec `node --experimental-strip-types tests/spee-field-kit.test.mjs`.

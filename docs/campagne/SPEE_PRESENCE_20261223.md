# SPEE : présence du chasseur

Story : SPEE-PRESENCE-V29. Demande du 23 décembre : invisibilité et ses variantes, yeux qui brillent, masque retiré, visage animé, postures,
arme lancée depuis le voile, marche plus juste.

## Le voile

Il ne rend plus le corps transparent : il relit l'image du décor derrière lui et la courbe. Le front part du torse et gagne les membres.

| Variante | Chasseurs | Aspect |
|---|---|---|
| Anneaux | 1987, 1990, vétéran | Contours du décor emboîtés |
| Liquide | les autres | Peau claire qui ondule, arcs au basculement |
| Limpide | les trois de 2010 | Presque rien, sauf au basculement ou touché |
| Braise | plaines de 2022 | Cellules rouges instables, tient dans l'eau |

L'eau coupe le voile, sauf la variante braise. Un coup reçu le fait trembler. Une arme lancée par un chasseur voilé part invisible, crépite et prend
forme avant la moitié du vol (lance) ou en 0,24 s (disques, étoiles, traits).

## Le visage

- `M` retire ou remet le masque en 2,1 s : deux mains aux bords, puis il pend à la ceinture. La vue vient de face.
- Visage nu : ni vision, ni voile, ni analyse, et 12 % de souffle en moins. La voix porte 30 % plus loin.
- Les yeux luisent, les paupières et les mandibules bougent selon l'humeur : calme, alerte, rugissement.

## Les postures

`9` joue la posture choisie, `0` passe à la suivante. Un pas, un coup ou un soin l'arrête. Sur écran tactile : « Second », puis les trois boutons.

| Posture | Effet |
|---|---|
| Rugissement | Entendu à 70 m ; défie les prédateurs dignes à moins de 42 m ; fait tomber le voile |
| Arme levée | Aucun : après une prise |
| Lames sorties | Entendu à 26 m ; défi à 34 m ; fait tomber le voile |
| Regard penché | Aucun |
| Rire volé | Entendu à 48 m ; défi à 24 m |
| Salut | Aucun |
| Guet | Tenu jusqu'au premier pas |

Un prédateur défié vient de face, prévenu. Jeunes, mères et herbivores ne sont jamais défiés. Aucune posture ne donne d'honneur.

## La marche

Le pas s'allonge avec l'allure au lieu de glisser. Voilé, le corps se baisse, mains ouvertes. À l'arrêt, le poids passe d'une jambe à l'autre et la tête
écoute. Les chasseurs bannis, du siège, des missions et du camp marchent de la même façon.

## Fichiers

`yautjaVeil.ts` (voile, révélation), `yautjaPresence.ts` (postures, masque), `yautjaGait.ts` (marche), `exoPresence.ts` et `data/exoPresence.json` (règles et
valeurs), `data/yautjaHunters.json` (variantes). Vue : `ExoView.ts`, `ExoCombatView.ts`, `ExoLauncherView.ts`.

## Sources

- Voile, eau, variantes : https://www.avpcentral.com/predator-cloak-yautja-invisibility-devices et https://avp.fandom.com/wiki/Cloak
- Effet de 1987 : https://en.wikipedia.org/wiki/Predator_(film)
- Gestes : `docs/campagne/culture-yautja/GESTES_ET_VOIX.md`. Chaque posture porte sa source dans `data/exoPresence.json`.

## Interprétation

Le poing au torse du salut, le détail des mouvements, les étincelles d'une arme qui se découvre, les distances, le coût du visage nu et l'attribution
de la variante liquide aux chasseurs sans référence précise.

## Vérifications et limites

- `tests/spee-exo-presence.test.mjs`, onze tests. Recette `presence` de `scripts/qa-spee-exo-hunt.mjs`, captures dans
  `production/qa/evidence/spee-presence-20261223/`.
- Variantes du voile vues sur un banc de modèles ; la recette en jeu ne montre que celle de 1987.
- Sons synthétisés, jamais écoutés. Pas de mesure sur une vraie carte graphique.
- Les armes portées disparaissent d'un coup à mi-voile, sans suivre le front.
- Reste de la demande : trousse de soins complète, course d'arbre en arbre, bond enrichi.

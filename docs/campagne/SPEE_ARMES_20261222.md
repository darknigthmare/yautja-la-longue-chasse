# SPEE : lance, coup lourd, parade et bête nommée

Tâches : SPEE-V93-V94 (armes) et SPEE-V75 (rivale). Valeurs dans `exoHuntTuning.json` et `exoRivals.json`.

## Trois gestes de plus

| Geste | Clavier | Manette | Règle |
| --- | --- | --- | --- |
| Coup lourd | `1` ou `Maj+F` | stick gauche pressé + RT | 68 dégâts, lent ; il casse l’élan d’un prédateur |
| Lance | `2` | stick gauche pressé + LT | 38 dégâts jusqu’à 5,2 m dans un axe étroit ; plus loin, elle se lance (62 dégâts) |
| Parade | `3` ou clic droit | stick gauche pressé + LB | 11 tics d’ouverture ; réussie, elle étourdit et la riposte frappe 1,6 fois plus fort |

La lance lancée reste où elle tombe. Une flèche donne sa direction et sa distance ; on la reprend en marchant dessus.
La parade rend du souffle quand elle réussit, laisse découvert quand elle échoue, ne retient ni gaz ni étreinte, et ne fait qu’amortir le coup d’un colosse.
Elle fonctionne contre les bêtes, les plantes, les colosses et les gardes des cités.

## La bête qui se souvient

- Un rôdeur ou un dominant qui **survit à deux blessures**, ou qui **laisse le chasseur au sol**, reçoit un nom. Une par monde.
- Ses **cicatrices** viennent des armes réellement employées : griffures, brûlures, trous de lance. Elles se voient sur sa peau.
- Elle **apprend ce qu’elle a vu**, jamais au hasard :
  - trois esquives ou parades : elle feinte avant de charger ;
  - trois tirs de plasma reçus : elle louvoie ;
  - une approche sous voile : le voile la trompe moins ;
  - quatre blessures de lames ou de lance : elle encaisse le coup lourd.
- Elle grossit et durcit avec les rencontres, au plus de 40 % en vie et 32 % en dégâts.
- Elle **revient** : après 70 s de marche sur son monde, elle arrive dans le dos, entre 62 et 104 m. Un feu la tient à distance.
- Blessée, elle se retire loin et longtemps : il faut la pister.
- La page « Rivales » du registre garde rencontres, cicatrices, leçons et fin.

Elle ne donne aucun honneur de plus : l’honneur ne vient que du trophée. Le registre `spee.exo.rivals` est séparé ; un contenu illisible est conservé sans être écrasé.

## Limites

- Équilibrage calculé et testé, pas encore joué par une personne.
- La lance ne se lance pas sur les plantes chasseresses.
- Sa vie se referme si la partie est rechargée en plein combat ; cicatrices et leçons restent.
- Le retour dans le dos est vérifié par les tests, pas filmé dans le navigateur.
- Aucune mesure sur vraie carte graphique.

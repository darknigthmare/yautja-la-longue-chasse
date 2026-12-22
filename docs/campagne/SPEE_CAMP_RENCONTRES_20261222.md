# SPEE — camp et rencontres au feu (22/12/2026)

Portée : mondes lointains, à pied. Rien ne change sur Terre.

## Camp
- **K** (croix gauche) dresse l'abri devant le chasseur : métal 2, résine 3. La même touche le replie et rend le métal.
- Refus sans dépense : pente, trous, ruines, navette trop proche, bête en chasse, halte déjà tenue.
- **E** près du feu : une veille coûte 1 résine et rend vie, souffle, charge et un soin.
- **Le feu tient les prédateurs à distance** à 7 m du chasseur. Une bête blessée par lui ne respecte plus cette trêve.
- Un seul camp à la fois. Le masque en garde la direction jusqu'à 3 km.

## Rencontres
Une fumée signale un feu à moins de 900 m. Sa place change tous les trois jours. Une même personne n'est jamais à deux endroits.
Il faut baisser le voile : sinon l'hôte se lève et attend.

| Personne | Pourquoi elle est là | Ce que le joueur peut faire |
| --- | --- | --- |
| Varekh, pisteuse sans clan | Son frère de chasse n'est pas rentré ; il cherche la fumée | Nourrir le feu, ou veiller à sa place |
| Tarno, jeune adulte | Sa piste mène à une mère et ses petits ; son foyer attend une prise | Raconter une bête laissée, ou lui rendre sa question |
| Ysra, forgeuse | Elle répare ce que les vaisseaux jettent | Échanger métal ou résine, une fois par séjour |
| Drenn, masque fendu | Il chasse à l'oreille et refuse la pitié | Poser deux cristaux, ou écouter la nuit |
| Oumak, porteur | Il ramène l'armure d'un mort à son foyer | Redresser les plaques, ou demander le nom |

Une réponse est définitive. La rencontre suivante en montre la suite. Ces personnes et leurs usages sont des créations du jeu, propres à elles ; aucune ne décrit une règle générale de l'espèce. **Aucun geste ne donne d'honneur.**

## Données
Registre séparé `spee.exo.camp` version 1 ; un contenu inconnu est conservé. Réglages et textes : `app/game/spee/data/exoCamp.json`.

## Corrigé au passage
Les outils forgés n'avaient aucun effet en jeu : la chasse ne recevait pas l'équipement. Elle le reçoit maintenant, avec un test.

## Reste ouvert
- Les hôtes portent le même modèle de corps que le joueur, teinté.
- Coût du feu non mesuré sur une vraie carte graphique.

## Preuves
`tests/spee-exo-camp.test.mjs`, `tests/spee-exo-hunt.test.mjs` (feu et prédateurs) ; scènes `camp` et `camptactile` ; captures dans `production/qa/evidence/camp-spee-20261222/`.

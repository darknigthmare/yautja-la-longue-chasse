# SPEE · Vaisseaux des films et leurs armes (22 décembre 2026)

Demande : « les armes des vaisseaux en fidélité intransigeante 1:1 », « même chose pour
l'apparence des vaisseaux ». Chaque forme vient d'images de référence étudiées, jamais copiées
dans le dépôt. Ce qui n'a pas de référence est signalé.

## Coques du joueur

| Coque | Référence | Repris dans ce lot |
|---|---|---|
| Skiff classique | vaisseau de 1987 | gris-bleu pâle, longs plis de coquille, anneaux dentés aux épaules avec deux feux ambre, museau tronqué à deux lampes, crête déchirée sur le dos, réacteurs orange, lame segmentée sous la quille |
| Scarabée | vaisseau de 1719 | bronze presque noir, tambour central crénelé, ailes cornues qui retombent sur les moteurs, tuyères rectangulaires rouge-orangé, berceau en U sous le ventre |
| Intercepteur | vaisseau de Wolf | inchangé : lames courbes et tuyère unique déjà conformes |
| Chasseur en U | aucune image trouvée | inchangé, fidélité non vérifiable |

La lame de quille, le tambour, les ailes et le berceau se replient près du sol : le gabarit,
la rampe, le sas et le puits ne changent pas. Ils sortent quand les patins sont rentrés.

Les quatre coques portent **deux canons à plasma jumelés**. Les tirs partent de la bouche visible,
à gauche puis à droite.

## Flotte rencontrée (`yautjaFleet.ts`)

| Identifiant | Référence | Où on le voit |
|---|---|---|
| `conque` | éclaireur de 1987, 33,5 × 25,1 m | patrouilles, duels |
| `carene` | éclaireur aux longues carènes | patrouilles, duels |
| `reserve` | vaisseau de 2010 | patrouilles, duels |
| `argent` | vaisseau à facettes d'argent (841) | patrouilles, duels |
| `harponneur` | vaisseau du pilote de 1942 | échos renégats, duels |
| `ecu` | vaisseau en bouclier de 2018 | patrouilles, duels |
| `mere` | vaisseau-mère de 2004 | clans en transit, environ 350 m |
| `capsule` | capsule de largage | tombe du vaisseau-mère vers le monde |

Dans le trafic les éclaireurs sont à leur taille réelle. En duel la coque adverse est agrandie
3,3 fois, sinon 33 m seraient un point à 600 m. Le remorqueur de quai garde son propre modèle :
aucun équivalent connu.

## Armes en duel (`data/starDuel.json`)

- **Plasma jumelé** (`R`) : toutes les coques, comme dans les films.
- **Harpon** (`G`) et **filet** (`T`) : seul le vaisseau de 1942 les possède. Vaincre un banni qui le
  pilote les monte sur le vaisseau du joueur. Rien de nouveau dans la sauvegarde : le droit se déduit du
  registre des duels.
- Harpon : 24 de dégâts à travers le blindage levé, la cible est ralentie à 35 % et dévoilée 3,5 s ; recharge 6 s.
- Filet : 4 de dégâts, coupe l'attaque en préparation et baisse le blindage 2,4 s ; recharge 9 s.
- Le rival de 1942 suit toujours l'ordre plasma, harpon, plasma, filet. L'instrument annonce ce qu'il arme.
  Harponné, le joueur est tiré vers lui ; deux coups au but rompent le câble. Pris au filet, ses moteurs
  sont coupés 1,6 s.

Le canon orbital du vaisseau-mère est modelé mais ne tire pas : il vise le sol, pas un duel.

## Vérifications

- `tests/spee-yautja-fleet.test.mjs` : tailles, symétrie, bouches dégagées, plans distincts, rôle de chaque écho.
- `tests/spee-flagship-ships.test.mjs` : gabarits, pièces repliées au sol, canons dégagés, budget.
- `tests/spee-star-duel.test.mjs` : harpon, filet, alternance, victoire possible à chaque rang.
- Navigateur : `node scripts/qa-spee-exo-hunt.mjs flotte duel dueltactile`
  (`SPEE_QA_NAVIRES=conque,ecu…`, `SPEE_QA_POSTE=1` pour le cockpit).

## Limites

- Équilibrage choisi au calcul et par robots, jamais joué longuement.
- Sons synthétisés, non écoutés. Aucune mesure sur une vraie carte graphique.
- Les valeurs de dégâts et de recharge sont des choix de jeu : les films n'en donnent pas.
- Fusées et capsules du vaisseau-mère : seules les capsules sont animées.

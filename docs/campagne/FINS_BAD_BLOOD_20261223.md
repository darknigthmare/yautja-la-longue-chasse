# Les trois fins Bad Blood (23 décembre 2026)

Story : FINS-EXIL-1223. Concerne la campagne principale. Conditions et séquences : `BIBLE_DE_CAMPAGNE.md`, tableau BB-E1 à BB-E3.

## Accès

Dans l'écran des portails Warp, un chasseur Bad Blood lié aux exilés peut **rejoindre le rendez-vous**. Le bouton donne la raison quand il est fermé. Trois choix s'ouvrent ensuite.

| Fin | Ce que fait le joueur | Ce qui reste écrit |
| --- | --- | --- |
| BB-E1 Le chef des exilés | il reste à bord ; le chef et la bricoleuse le trahissent ; le maître d'armes ouvre le verrou ; duel dans la coque, puis prise des commandes | le prototype devient son navire ; épilogue en trois pages |
| BB-E2 La dernière traque | il accepte, case cochée, un duel à mort contre le chef des Enforcers | s'il tombe : masque brisé, aucune niche au Mausolée, chronique close ; un héritier ne reçoit que la légende |
| BB-E3 La rédemption tardive | il rend le prototype et se livre | l'Adjudicator juge ; le joueur choisit l'exil accepté ou la réparation ; masque rayé aux archives |

Gagner le duel de BB-E2 ne termine pas la partie : la reddition se ferme, la voie des exilés reste ouverte.

## Références et choix

- **Chef des exilés** et **chef des Enforcers** portent les tenues déjà produites pour le projet. L'Enforcer garde son casque à corne, son armure d'acier et sa lance double, d'après sa planche de référence.
- **Choix de jeu**, sans source dans la franchise : l'ordre des scènes, le verrou, l'exclusion entre reddition et victoire, les coups et leurs délais.
- Aucun trophée n'est pris sur ces deux adversaires : le joueur laisse masque et arme au corps. C'est la coutume retenue pour ces scènes, pas une règle générale.

## Ce que la partie enregistre

`systems/exileFinaleStateV1.ts` et `systems/exileFinaleV1.ts` portent l'état et ses commandes. Une fin est écrite une seule fois. Après BB-E2, les missions, reprises et points de contrôle sont refusés ; les sauvegardes restent lisibles et ne sont pas effacées.

Les deux duels utilisent le moteur de chasse existant (`systems/exileFinaleActionV1.ts`, `data/exileFinaleActionV1.json`). Ils ne donnent ni honneur ni butin.

## Vérifier

```
CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/qa-exile-finale-20261223.mjs --save <dossier> chef traque survie reddition telephone
```

Captures retenues : `production/qa/evidence/fins-exil-20261223/`. La recette place le joueur et abaisse la santé des adversaires pour atteindre chaque étape : elle prouve le déroulé, pas l'équilibrage.

## Limites

- Équilibrage non joué ; sons repris de la chasse et non écoutés.
- L'épilogue de BB-E1 est un texte illustré, pas une scène jouable. MUS-17 *Exil* n'existe pas encore.
- Quitter le duel terminal vivant n'écrit rien ; un duel interrompu recommence.
- Le masque rayé est décrit, pas dessiné. La variante de BB-E2 contre l'aînée d'un clan ennemi n'est pas faite.

# SPEE — Allures, attaques et voix des monstres (22/12/2026)

Demande : animations, effets et sons de déplacement et d'attaque pour les monstres.

## Principe
`exoMonsters.ts` observe la chasse et ne décide de rien. Dégâts, durées et portées restent dans `exoHunt.ts`.
L'image et le son lisent les mêmes signaux : un pas entendu est un pas posé. Réglages : `data/exoMonsters.json`.

## Bêtes : un style d'attaque par plan de corps
| Style | Plans | Annonce | Coup |
|---|---|---|---|
| Bond | rôdeur | se ramasse, croupe haute | quitte le sol, gueule ouverte |
| Griffes | griffeur | se cabre | deux balayages du corps |
| Morsure | dressé | lève la tête | plonge et referme la gueule |
| Pointe | octopode | dresse l'avant | pique vers le bas |
| Détente | ondoyant | se replie en arrière | se détend de presque sa longueur |
| Bélier | bossu, colosse, carapace, galopeur, bondisseur, échassier, trotteur | baisse la tête | relève le front |

- Course : dos qui travaille, temps de suspension, corps penché dans les virages.
- Repos : respiration, transfert du poids, tête qui se lève pour guetter.
- Coup manqué : fatigue plus basse. Coup paré : la bête titube. Blessure : sursaut.

## Effets
Poussière et mottes sous chaque pied, teintées par le sol du monde ; souffle, bave, sang et trace de griffes.
Chaque effet a un plafond d'instances. Il disparaît quand la carte locale se recentre.

## Sons
Dix timbres synthétisés (grondement, mugissement, sifflement, claquements, chant…), sans fichier ajouté.
La hauteur suit la masse et l'individu. Le volume, le côté et l'étouffement suivent la distance et la direction.
Une annonce d'attaque garde un volume minimal. Colosses et plantes chasseresses ont aussi leur voix ;
leurs poses et effets d'attaque existaient déjà et ne changent pas.

## Vérifications
- `tests/spee-exo-monsters.test.mjs` : 9 tests.
- `node scripts/qa-spee-lineages.mjs film` : planche des attaques, sept plans, sept instants.
- Scène `monstres` : combat vu du masque, son activé. 35 sons lancés, crête mesurée 0,11.

## Limites
- Les sons sont mesurés, **pas écoutés par une personne**.
- Les pieds ne s'adaptent pas à la pente (pas de cinématique inverse).
- Pas de battements d'ailes audibles ; volants et flotteurs n'attaquent pas.
- Aucune mesure sur une vraie carte graphique.

# SPEE : la Fosse et le cercle d'entraînement (23/12/2026)

Story SPEE-CARRIERE-V33. Demandes : « fait tout les systèmes de gameplay que lon a fait en 2d pour le mode spee » (systèmes A34 et A42)
et « doit totalement être repenser en monde ouvert en 3d ».

## Un monde, pas un écran

La Fosse n'est pas une salle fermée. C'est un pays ouvert de désert sur sa propre planète, avec une lune énorme.
L'autre porte latérale de la grande salle y descend. On arrive à pied, on suit la route des noms entre les pierres dressées, on passe la porte et on parle au conseil.
On peut marcher dehors, monter sur les gradins, rejoindre le cercle d'entraînement au sud, ou repartir.

| Élément | Observé sur les références | Reproduit |
|---|---|---|
| Désert, ciel orange, lune immense | film d'animation de 2025 | désert, soleil bas, lune d'environ 20° |
| Dalles rocheuses inclinées, lèvre rouge | même film | `tilt` |
| Tribune sombre éclairée de rouge | même film | `tribune` |
| Enceinte ovale, deux étages d'arches et de gradins | récit « Kejime », 2025 | `tier`, `rampart` |
| Aiguilles de roche en aileron derrière l'enceinte | même récit | `blade` |
| Cube suspendu, visages par six, sablier au-dessus | même récit | cube, chaînes, sable qui coule |
| Pierres dressées | même récit | `stele` |

Sources : [seigneur de guerre, 2025](https://www.avpcentral.com/warlord-predator-grendel-king-profile), [film de 2025](https://en.wikipedia.org/wiki/Predator:_Killer_of_Killers),
[planche du récit de 2025](https://media.graphicpolicy.com/2025/08/PREDATORBLKWHBL2025002_Preview-page-006.jpg), bible du projet `COMICS_ET_PRESTIGE.md` §13.
Aucune image consultée n'est ajoutée au dépôt.

**Interprétation, à déclarer comme telle** : l'enceinte du récit est à ciel couvert et plantée, celle du film n'est jamais montrée en entier ; les réunir est notre choix.
Dimensions, nombre de places, chaînes, grilles qui brûlent, gestes d'entrée en mouvement et sons sont les nôtres.

## Ce qui vient de la 2D

- Les trente rivaux, leurs noms, rangs, écoles et portraits (`pitCampaignRivals.json`), avec leur propre corps, leur lame et leur geste d'entrée (`docs/the-pit/CARRIERE_DE_L_ARENE.md`).
- Dix-huit soirées : à chaque rang un duel, un relais de trois et un champion. Au quatrième rang le relais devient une mêlée à trois.
- Séries de cinq pour un rang tenu, duels libres contre ceux déjà battus.
- Grilles qui préviennent, puis brûlent. Elles blessent aussi l'adversaire. Absentes en mêlée, comme en 2D.
- Sablier : à la fin du temps, celui qui tient le mieux l'emporte.
- Cinq leçons avec un partenaire qui retient ses coups : parade, esquive, garde brisée, riposte, visée.

## Règles

- Lames seules, voile tombé. Un tir, le voile ou un gadget est une faute ; la seconde disqualifie.
- Trois secondes hors du cercle : combat perdu.
- Le dernier souffle est toujours laissé. Une défaite ne coûte que la soirée.
- En mêlée, un seul adversaire frappe à la fois.
- Une première victoire donne une trousse et recharge le plasma ; un champion battu donne un titre.
- **Aucun honneur** : dans SPEE il vient seulement des trophées. Les gains d'honneur de l'arène 2D ne sont pas repris.
- Le registre `spee.exo.arena` est strict : un contenu inconnu est conservé et jamais écrasé.
- Aucune catastrophe naturelle sur ce monde.

## Technique

`exoArena.ts` (règles pures), `exoArenaSession.ts` (session), `arenaBodies.ts` et `ArenaView.ts` (corps et vue), `ArenaHud.tsx`.
Le duel est celui des bannis (`exoBanned.ts`), généralisé à des statistiques par adversaire ; le terrain est celui des réserves (`exoReserve.ts`).
La foule compte 145 bancs de quatre, dessinés en cinq lots avec trois niveaux de détail.

## Vérifications

- `tests/spee-exo-arena.test.mjs` : quatorze tests, dont les dix-huit soirées simulées jusqu'à la victoire.
- Recette `arene` : descente, conseil, leçons, premier duel jusqu'à la victoire, retour. Pour gagner du temps, elle abaisse l'endurance du rival au quatorzième échange.
- Captures : `production/qa/evidence/spee-arene-20261223/`.

## Limites

- Le cercle d’entraînement enseigne les gestes ; la première sortie guidée du 2D n’est pas encore portée. « Première chasse, entraînement » reste donc ouvert dans la progression.
- Les dix-huit soirées sont gagnables en simulation ; l'équilibrage n'a pas été joué à la main.
- Les sons n'ont pas été écoutés. Les performances n'ont pas été mesurées sur une vraie carte graphique.
- La page hors ligne n'embarque pas les portraits : le cube montre alors des signes gravés.

# Les Derniers Regards · les repères des fragments

Dans les Sundarbans, Khé entend neuf gouttes. Le plan du contrat montre où son masque a été retrouvé. La commande « Isoler un détail » souligne les mots « Neuf gouttes » dans la transcription. La réponse de la batelière et ce que Khé fait ensuite restent dans les fragments suivants. Le joueur peut retirer le surlignage à tout moment. En changeant de page, il retrouve un texte sans aide.

## Ce que montre le lecteur

Les regards 01, 06, 15, 23, 26 et 37 conservent leurs trois enregistrements illustrés d’origine. Pour les 34 autres affaires, le lecteur sépare le repère du lieu de la transcription de l’optique. Ces 102 pages proposent chacune un extrait facultatif du texte du porteur. Le lieu aide à situer le récit. Seuls les mots du fragment ouvert indiquent ce que le porteur a vu ou entendu.

Le nom du porteur accompagne la lecture. Après le dénouement, le clan inscrit les témoins et les autres traces du récit à la suite du geste retenu. Les neuf anciennes versions des affaires réécrites gardent leur présentation, leurs témoins et leurs dénouements. Les repères et le surlignage ne sont jamais inscrits dans la sauvegarde.

## Origine des repères

| Regards | Sources du jeu | Lecture retenue |
| --- | --- | --- |
| 02 à 05 | `public/game/homeworld/regions` | Le fond de la région où se trouve le masque. |
| 07 à 10 | `earthFieldBlooded.ts`, `earthFieldElite.ts` et `lastLooksEarthMarker` | Les trois voies du contrat. Les vides marquent les cases inaccessibles, les cases claires les abris et le losange le masque. |
| 11 à 14 | `gameReserveGrandHuntData.ts` | Le paysage de la Grande traque dont le secteur porte ce nom. Le Lac de Verre Noir est le neuvième secteur d’Iskhel. |
| 16 à 18 et 38 à 40 | `TempleArenaV205.tsx` et `public/game/temple/v205/decor` | La commande, le passage, la cloison ou le sas de la salle. Le récit précise la position du porteur. |
| 19 à 22 et 24 | `public/game/clan-ship`, manifestes des intérieurs et des accessoires | Vue de la salle. La couchette, la console d’amarrage et la table du conseil donnent des vues rapprochées. |
| 25, 27, 28 | `warpFjordW01.ts`, `warpPlainsW04.ts` et `WarpAirfieldScene.module.css` | Treuil du quai, étapes du sentier à leur distance de jeu, hangar de l’aérodrome de 1942. |
| 29 à 32 | `public/game/sprites/v55/pit-arenas` et `v65/pit-arenas` | Fond P0 de l’arène identifiée par la découverte. La composition complète des plans et combattants reste dans l’arène. |
| 33 à 36 | `public/game/planets/v101/planets/korthas` et feuille « Territoires de Korthas » de `clanWarV85Source.json` | Globe avec le nom du territoire et la liste de ses accès. Le rapport du Canyon des Deux Balises est rattaché à CON-T09, le Passage des Lames Plates. |

Le [registre de lecture](../../../app/game/systems/lastLooksPlates.ts) associe les lieux aux ressources déjà distribuées par le jeu. Les 26 fichiers de contexte restent à leur emplacement et conservent leur provenance. Aucune image n’a été retouchée. Les dessins des scènes complètes, les gestes physiques de changement de masque et leur validation artistique restent à produire.

## Vérification reproductible

- `node --experimental-strip-types --test tests/last-looks-plates.test.mjs` contrôle les 120 pages, les en-têtes des images, les correspondances de lieu et les éditions de sauvegarde.
- `LAST_LOOK_QA_OUTPUT=outputs/regards node --experimental-strip-types scripts/qa-last-looks-plates.mjs` ouvre le lecteur et le mémorial sous Chromium, vérifie les fragments, les témoins et la lecture seule à 390 et 1 280 pixels. La variable de sortie active dix captures. Les parties sont préparées pour la lecture. Le parcours des quarante enquêtes depuis une nouvelle campagne reste une vérification distincte.

# PNJ du Homeworld — raccords V115

Base : `ff7db2a16bccde1ac51fb1f90ec80a1eaeed2574`, après intégration du Homeworld PR238.

Le lot ajoute 50 postes : quatre hôtes dans chacun des dix villages, quatre professionnels des communautés du désert et des hautes branches, et six professionnels dans la capitale. Les hôtes répondent aux fonctions des bâtiments existants ; les quatre animaliers déplacés dans leur poste gardent leurs anciennes identités.

## Identités et images

Le registre historique V84 conserve ses 444 acteurs et leurs affectations. Le registre complémentaire V115 se compile indépendamment, dans des groupes `region-service:*`, `region-specialists:*` et `city:*`. Le choix des nouveaux corps évite les fichiers déjà attribués à une personne du même village et du même métier quand le pool le permet ; il reste déterministe et ne modifie aucune attribution antérieure. Les deux identités narratives protégées, les appels non enregistrés et les six membres du vaisseau de clan conservent leur sélection antérieure.

Les 640 dessins V84 couvrent 32 familles de 20 fichiers. Cette quantité mesure une bibliothèque de variantes, pas 640 habitants nommés. Les dix professions tribales disposent chacune d'un poste explicite dans ce lot ; leurs autres variantes restent disponibles sans multiplier artificiellement les habitants.

Le catalogue V5 contient 190 options originales, déjà présentes dans la bibliothèque V85. L'index [homeworld-clan-source-options-v115.json](homeworld-clan-source-options-v115.json) conserve leurs identités, clans, professions, chemins et SHA256. Dix apparences adultes de la famille « Chefs de clan » habillent les représentants des dix halls de leur propre clan. Les 180 autres options restent réservées, avec la raison de non-affectation. Un dessin intitulé chef ne donne au représentant ni nom canonique, ni titre royal, ni rang acquis par le joueur.

| Région | Clan culturel du projet | Poste lié |
|---|---|---|
| ash-marches | Maisons des Braises | ash-marches:service:hall |
| glass-desert | Peuple des Citernes | glass-desert:service:hall |
| pillar-jungle | Gardiens des Hautes Branches | pillar-jungle:service:hall |
| luminous-marshes | Veilleurs des Eaux Calmes | luminous-marshes:service:hall |
| storm-chain | Veilleurs des Crêtes | storm-chain:service:hall |
| leviathan-coast | Maisons du Rivage | leviathan-coast:service:hall |
| thermal-caves | Artisans de la Roche Chaude | thermal-caves:service:hall |
| cold-crown | Maisons du Givre | cold-crown:service:hall |
| first-city-ruins | Conservateurs des Anciennes Pierres | first-city-ruins:service:hall |
| forbidden-reserve | Gardiens du Confinement | forbidden-reserve:service:hall |

Le trio forge/soins/archives de chaque village utilise sa famille V84 exacte. L'apparence V5 ne s'applique qu'au couple explicite identifiant du PNJ/région. Toute source absente, invalide ou appartenant à un autre clan laisse le corps de repli.

## Communautés et professions

| Communauté d'origine | Profession V84 | Présence du lot |
|---|---|---|
| Village des Citernes — DESERT | tribe-desert-hydrologist | Résident de glass-desert |
| Village des Citernes — DESERT | tribe-desert-quartermaster | Résident de glass-desert |
| Terrasses des Hautes Branches — FOREST | tribe-forest-builder | Résident de pillar-jungle |
| Terrasses des Hautes Branches — FOREST | tribe-forest-archivist | Résident de pillar-jungle |
| Cour des Forges Basses — SLUMS | tribe-slums-mechanic | Cour de la capitale |
| Cour des Forges Basses — SLUMS | tribe-slums-trader | Cour de la capitale |
| Forges de la Caldeira — LAVA | tribe-lava-smelter | Visiteur professionnel dans la capitale |
| Forges de la Caldeira — LAVA | tribe-lava-medic | Visiteur professionnel dans la capitale |
| Refuge des Veilleurs — DARKJUNGLE | tribe-darkjungle-botanist | Visiteur professionnel dans la capitale |
| Refuge des Veilleurs — DARKJUNGLE | tribe-darkjungle-guide | Visiteur professionnel dans la capitale |

La Cour des Forges Basses appartient à la capitale ; elle ne se confond pas avec l'Enclave des Forges Basses de thermal-caves. Les professionnels de la Caldeira et du Refuge sont identifiés comme visiteurs de leurs propres communautés. Leur présence n'achève pas l'implantation de leur village d'origine et ne les rattache pas au clan du biome dont un panorama a été réutilisé.

## Mouvement et fidélité

Les 190 sources V5 et les 640 variantes V84 sont des poses fixes. Le moteur conserve les animations natives de tous les acteurs mobiles, y compris les sept acteurs de `public-life-v112` déjà rendus hors du registre V84. Leurs corps ne sont pas remplacés au moment d'une pause. Le lot ne convertit aucune pose unique en cycle de marche.

Les dix PNG sélectionnés gardent leurs octets et leur transparence d'origine. Le contrôle alpha16 donne l'emprise de toute la silhouette, armes incluses. Le centre des appuis et le sommet du corps sont des estimations visuelles documentées (tolérance indicative ±12 pixels natifs) ; la semelle basse vient du relevé alpha16. La taille corporelle utilise `bodyHeightPixels` et le pied rejoint l'origine au sol. Le rendu conserve le canvas complet et une échelle uniforme. La fiche de contact et les mesures sont sous `docs/qa/homeworld-clan-casting-v115-*`.

Les noms des dix clans, les nouveaux professionnels et les variantes V5 sont des créations du projet. Les sources ne certifient pas une fidélité canonique 1:1 ; le registre conserve explicitement `not-certified-1-to-1`. Aucun roi supplémentaire, Bad Blood loyal, personnage décédé ou doublon d'un personnage canonique n'est créé. Les titres « Ancien », « Matriarche », « Prince » et « Roi » des options non sélectionnées ne deviennent pas des autorités locales par défaut.

## Références et validation

- [Bible de campagne](campagne/BIBLE_DE_CAMPAGNE.md), tables CL1–CL10 et CM01–CM20, identités narratives et statuts proposés.
- [Tribus](campagne/planetes-tribus/TRIBUS.md), [raccords existants](campagne/planetes-tribus/RACCORD_EXISTANT.json) et [sources lore](campagne/planetes-tribus/SOURCES_LORE.md).
- `app/game/data/recentSpriteLibraryV85.json` : sources natives importées ; les statuts historiques du producteur ne valent pas preuve de montage à l'écran.
- `app/game/data/homeworldNpcCastV115.json` : 50 acteurs complémentaires. La présence effective et les emplacements se vérifient dans les registres de scènes V115 des villages et de la capitale.
- `tests/fixtures/homeworld-npc-assignments-before-v115.json` : affectations des 444 identités avant le lot, dont deux corps narratifs protégés.
- `tests/homeworld-npc-casting-v115.test.mjs` : conservation des identités, familles métiers, liens clan/région, 190 options distinctes, refus des métadonnées incompatibles et SHA256/alpha des dix sources actives.

Les gardes régionaux V86 restent les dix habitants antérieurs déjà liés à leurs sources V4. Les six membres du vaisseau restent six personnes existantes ; les références d'audit ne les ajoutent pas une seconde fois à la population.

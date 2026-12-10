# Réconciliation des 46 biomasks signalés manquants

**Date :** 7 décembre 2026. **Base examinée :** `8dc01e07f908471b53771f6e02831dd48223b324`, branche `codex/bible-consolidation-20261203` (PR #252). Cette livraison est un correctif de cette branche de développement ; elle ne décrit pas un déploiement sur `main`.

## Résultat de la réconciliation

Les 46 lignes « à illustrer » du CSV V181–V186 possèdent déjà une correspondance exacte par `officialIds` dans les registres d’éditions. Le tableau exporté était resté sur les états source historiques, tandis que l’atelier utilisait déjà `HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181`, qui résout ces mêmes identifiants vers les masques équipables.

| Indicateur | Avant | Après |
|---|---:|---:|
| Références biomask du registre | 60 | 60 |
| Lignes biomask avec illustration disponible | 14 | 60 |
| Lignes biomask marquées à illustrer | 46 | 0 |
| Identités de masque équipables distinctes | — | 59 |
| Références biomask certifiées visuellement 1:1 | 0 | 0 |

Les 46 anciennes lignes manquantes correspondent à **45 identités** : 36 modèles du catalogue principal, six archives réutilisées, trois études antérieures (Abyss, Cyclone, Vapor), et une deuxième déclaration documentaire de Serpent. L’alias reste conservé et ne produit aucun nouveau masque. Les 14 modèles V62 déjà raccordés gardent leurs identifiants.

Le CSV global conserve ses **406 lignes**. Cette réconciliation concerne uniquement les biomasks : **311 autres fiches restent à illustrer** selon leur état source existant. Ce nombre n’est pas un nouvel audit des autres pièces. Les inventaires de novembre gardent leurs valeurs historiques : leurs **46 exigences canoniques ouvertes** ont un autre périmètre et ne sont pas annulées par cette mise à jour.

## Sens des statuts

`needs_new_art=false` indique qu’une illustration existe et dispose d’un raccord utilisable. Ce champ ne certifie ni l’exactitude des détails, ni des vues reconstituées, ni la qualité des animations. `visual_certified_1to1=false` est maintenu. Les réserves de fidélité et les reprises nécessaires sont conservées dans [le registre de revue](inventory-fidelity-notes-20261207.json) et reprises dans [le rapport calculé](inventory-reconciliation-20261207.json).

Les références de films, PHG, jeux AVP et figurines restent distinctes. Kwei film utilise sa propre édition ; le prototype NECA n’est pas substitué. Scout de la Lost Tribe reste distinct de la classe Scout PHG. Armored Lost Series 11 reste distinct de l’Ultimate 2020.

## Fidélité : trois études B à reprendre

L’[annonce officielle IllFonic du 18 novembre 2020](https://forum.predator.illfonic.com/t/three-new-predator-masks-available/16768) fournit trois images nommées. Elles ont été récupérées, conservées sans retouche et comparées aux illustrations archivées et aux calques portés. Leurs empreintes et leurs URL exactes figurent dans le registre de revue.

| Masque | Référence officielle | Écarts observés dans B | État corrigé |
|---|---|---|---|
| Abyss | [Image IllFonic](references/phg-official-20261207/abyss-official.jpg) | Ouvertures des joues et mécanisme central remplacés par des surfaces pleines gravées. | Présent et équipable ; détails à reprendre. |
| Cyclone | [Image IllFonic](references/phg-official-20261207/cyclone-official.jpg) | Sorties cylindriques inférieures transformées en cavités triangulaires ; composants circulaires et visière réinterprétés. | Présent et équipable ; détails à reprendre. |
| Vapor | [Image IllFonic](references/phg-official-20261207/vapor-official.jpg) | Ouvertures du museau et des joues refermées ; lentilles claires au lieu du maillage sombre. | Présent et équipable ; master HD et détails à reprendre. |

Le rejet historique d’environ **+11 % de largeur** concerne uniquement le master HD de Vapor, toujours identifié par la même empreinte. Les calques portés A/B ont été recalés depuis : Abyss **152 × 192**, Cyclone **160 × 192**, Vapor **155 × 192**, avec alpha identique dans chaque paire. Ce recalage n’a pas rétabli les détails de référence ; ne pas lui attribuer l’écart de largeur historique.

La revue du 7 décembre ajoute les écarts d’Abyss et Cyclone ; elle ne réécrit pas les observations de novembre. Les pixels des archives conservent leur origine communautaire, même lorsque leur identité est désormais recoupée avec les images officielles. Les trois études gardent `artRevisionRequired=true` et `visualCertified1to1=false`. Les autres biomasks ne sont pas déclarés fidèles 1:1 par déduction.

Pour les **57 références sans revue artistique ciblée**, `artRevisionRequired=null` signifie « besoin de reprise non déterminé ». Il ne signifie pas « aucun défaut ». Les 60 références conservent une certification 1:1 à `false`.

## Correspondances des 46 lignes corrigées

| Référence | Identifiant source conservé | Modèle résolu | Édition équipée |
|---|---|---|---|
| Default (PHG) | `biomask-phg10-default-phg` | `phg-default` | `jeu` |
| Eclipse | `biomask-phg10-eclipse` | `phg-biomask-phg10-eclipse` | `jeu` |
| Immortal | `biomask-phg10-immortal` | `phg-biomask-phg10-immortal` | `jeu` |
| Inferno | `biomask-phg10-inferno` | `phg-biomask-phg10-inferno` | `jeu` |
| Journeyman | `biomask-phg10-journeyman` | `phg-biomask-phg10-journeyman` | `jeu` |
| Nocturne | `biomask-phg10-nocturne` | `phg-biomask-phg10-nocturne` | `jeu` |
| Phalanx | `biomask-phg10-phalanx` | `phg-biomask-phg10-phalanx` | `jeu` |
| Plague | `biomask-phg10-plague` | `phg-biomask-phg10-plague` | `jeu` |
| Phoenix | `biomask-phg10-phoenix` | `phg-biomask-phg10-phoenix` | `jeu` |
| Prophet | `biomask-phg10-prophet` | `phg-biomask-phg10-prophet` | `jeu` |
| Wretch | `biomask-phg14-wretch` | `phg-biomask-phg14-wretch` | `jeu` |
| Haze | `biomask-phg14-haze` | `phg-haze` | `jeu` |
| Rival | `biomask-phg14-rival` | `phg-rival` | `jeu` |
| Salamander | `biomask-phg28-salamander` | `phg-biomask-phg28-salamander` | `jeu` |
| Mors | `biomask-phg28-mors` | `phg-biomask-phg28-mors` | `jeu` |
| Foxtrot | `biomask-phg28-foxtrot` | `phg-biomask-phg28-foxtrot` | `jeu` |
| Tank | `biomask-phg40-tank` | `phg-tank` | `jeu` |
| Lord (AVP 2010) | `biomask-avp2010-lord-avp-2010` | `legacy-biomask-avp2010-lord-avp-2010` | `jeu` |
| Spartan (AVP 2010) | `biomask-avp2010-spartan-avp-2010` | `legacy-biomask-avp2010-spartan-avp-2010` | `jeu` |
| Stalker demi-masque (AVP 2010) | `biomask-avp2010-stalker-demi-masque-avp-2010` | `legacy-biomask-avp2010-stalker-demi-masque-avp-2010` | `jeu` |
| Serpent / Alien (AVP 2010 précommande) | `biomask-avp2010-serpent-alien-avp-2010-precommande` | `legacy-biomask-avp2010-serpent-alien-avp-2010-precommande` | `jeu` |
| Claw (AVP 2010) | `biomask-avp2010-claw-avp-2010` | `legacy-biomask-avp2010-claw-avp-2010` | `jeu` |
| Lasershot (Kenner / NECA) | `biomask-necalaser-lasershot-kenner-neca` | `archive-neca-lasershot-ultimate-2019` | `archive-b` |
| Dek Bone Bison | `biomask-necadek-dek-bone-bison` | `figure-biomask-necadek-dek-bone-bison` | `jeu` |
| Samurai (PHG/NECA) | `biomask-necasamurai-samurai-phg-neca` | `figure-biomask-necasamurai-samurai-phg-neca` | `jeu` |
| Shaman (Lost Tribe) | `biomask-necaother-shaman-lost-tribe` | `archive-neca-shaman-ultimate-2022` | `archive-b` |
| Warrior (Lost Tribe) | `biomask-necalost-warrior-lost-tribe` | `archive-neca-warrior-series-6` | `archive-b` |
| Scout (Lost Tribe) | `biomask-necalost-scout-lost-tribe` | `archive-neca-scout-lost-tribe-series-6` | `archive-b` |
| Father / Njohrr | `biomask-phgfather-father-njohrr` | `phg-biomask-phgfather-father-njohrr` | `jeu` |
| Anubis | `biomask-phganubis-anubis` | `phg-biomask-phganubis-anubis` | `jeu` |
| Oni | `biomask-phgoni-oni` | `phg-biomask-phgoni-oni` | `jeu` |
| Jotun | `biomask-phgjotun-jotun` | `phg-biomask-phgjotun-jotun` | `jeu` |
| Tracker — silhouette de masque | `film-predators-2010-biomask-tracker-silhouette-de-masque` | `film-film-predators-2010-biomask-tracker-silhouette-de-masque` | `jeu` |
| Wolf — usure et dégâts du casque | `film-avpr-2007-biomask-wolf-usure-et-degats-du-casque` | `film-film-avpr-2007-biomask-wolf-usure-et-degats-du-casque` | `jeu` |
| Feral — masque en matériaux organiques | `film-prey-2022-biomask-feral-masque-en-materiaux-organiques` | `film-film-prey-2022-biomask-feral-masque-en-materiaux-organiques` | `jeu` |
| Chasseur viking — masque | `film-kok-2025-biomask-chasseur-viking-masque` | `film-film-kok-2025-biomask-chasseur-viking-masque` | `jeu` |
| Chasseur féodal — masque | `film-kok-2025-biomask-chasseur-feodal-masque` | `film-film-kok-2025-biomask-chasseur-feodal-masque` | `jeu` |
| Kwei — casque et silhouette | `film-badlands-2025-biomask-kwei-casque-et-silhouette` | `film-film-badlands-2025-biomask-kwei-casque-et-silhouette` | `jeu` |
| Mr Black — forme exacte de masque PHG | `official-v181-biomask-mr-black-forme-exacte-de-masque-phg` | `archive-phg-mr-black-2021` | `archive-b` |
| City Hunter — Rebreather PHG | `official-v181-biomask-city-hunter-rebreather-phg` | `phg-rebreather` | `jeu` |
| Saber (Dutch Shoulder Pauldron) — biomask PHG | `official-v181-biomask-saber-dutch-shoulder-pauldron-biomask-phg` | `phg-official-v181-biomask-saber-dutch-shoulder-pauldron-biomask-phg` | `jeu` |
| Serpent Predator — masque exclusif de précommande AVP 2010 | `v182-avp2010-biomask-serpent-predator-masque-exclusif-de-precommande-avp-2010` | `legacy-biomask-avp2010-serpent-alien-avp-2010-precommande` | `jeu` |
| Abyss — biomask PHG | `v184-masks-biomask-abyss-biomask-phg` | `archive-predator_12` | `archive-b` |
| Cyclone — biomask PHG | `v184-masks-biomask-cyclone-biomask-phg` | `archive-predator_16` | `archive-b` |
| Vapor — biomask PHG | `v184-masks-biomask-vapor-biomask-phg` | `archive-predator_17` | `archive-b` |
| Armored Lost — nouveau biomask NECA | `v186-armored-lost-neca-variant-biomask-armored-lost-nouveau-biomask-neca` | `archive-neca-armored-combat-lost-series-11-2013` | `archive-b` |

## Recalcul et contrôle

Le script utilise le catalogue réellement résolu par l’atelier, vérifie les associations explicites, les placements, les fichiers et leurs empreintes, puis synchronise le CSV. Il refuse les correspondances ambiguës, les fichiers absents et toute promotion automatique en certification 1:1. Les lignes non biomask sont conservées à l’identique.

```bash
node scripts/reconcile-biomask-inventory-20261207.mjs --write
node scripts/reconcile-biomask-inventory-20261207.mjs --check
node --test tests/biomask-inventory-reconciliation-20261207.test.mjs tests/hunter-official-variants-v181.test.mjs
```

Les vérifications portent sur la présence, l’intégrité, le raccordement des données et la justesse des statuts. Elles ne constituent pas une certification collective de fidélité artistique ni un nouvel essai de l’ensemble du jeu.

### Résultats exécutés

- **270 images du jeu** : vues, calques et éditions associées, décodables et épinglées par SHA-256. Les masques réellement équipés possèdent des pixels visibles et une transparence effective.
- **Trois photographies officielles** : intégrité, dimensions et provenance vérifiées séparément ; elles ne gonflent pas le compteur des sprites.
- **8 tests de réconciliation** et **9 tests V181 existants** réussis, sans test ignoré. Les cas couvrent le vrai catalogue d’atelier, l’alias Serpent, les correspondances ambiguës, une image retirée, un alpha vide, une certification injustifiée et l’idempotence.
- Différentiel CSV : exactement **46 lignes corrigées** ; les **346 autres pièces** et les **14 biomasks déjà raccordés** restent inchangés.
- Les pixels du jeu, identifiants de sauvegarde et suivis historiques du 13 novembre restent inchangés.

[Planche des 60 références équipables](qa/inventory-rigs-20261207.png) — inspection de présence et de lisibilité, sans validation collective de fidélité.

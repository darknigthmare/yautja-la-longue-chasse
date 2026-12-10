# V264 — Anubis, Exalted et Ahab retrouvés dans la Forge

Trois fiches auparavant limitées à une référence proposent maintenant leur
modèle déjà produit. Les boutons utilisent l’action V251 existante : brouillon
de Forge, confirmation puis normalisation de la sauvegarde. Ce choix reste
cosmétique ; l’inventaire, l’emport, le rang et les conditions d’acquisition
restent ceux de la campagne.

| Fiche existante | Modèle et master conservés | Source principale commune |
| --- | --- | --- |
| `arme-phganubis-anubis-eye-of-ra` | `anubis-eye-of-ra-phg` | [IllFonic 3.2.0](https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078) |
| `official-v181-arme-exalted-dual-swords` | `exalted-dual-swords-phg` | [IllFonic Exalted](https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265) |
| `v183-ahab-arme-secondaire-ahab-gauntlet-a-3-lames` | `ahab-wrist-blades-three-neca` | [NECA Ultimate Ahab](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-ahab-ultimate-dream-sequence-jason-and-chucky-thanos-groot-head-knockers-1) |

Le contrat V260 exige le modèle unique, son binding, son master principal,
l’état, l’identifiant source, l’URL et l’empreinte exacts. V264 conserve les
identifiants historiques des modèles et des PNG. Les anciennes fiches restent
intactes ; la disponibilité est calculée depuis les raccords.

| Master inchangé | Dimensions | Octets | SHA-256 |
| --- | --- | ---: | --- |
| Anubis | 1774 × 887 | 1 503 187 | `c62501467cdd01ff1ebbdfd820acbdbd9c89584f517bdf3f0e0edbe5de1b1a94` |
| Exalted | 1774 × 887 | 665 445 | `59baef8f6573f2575a5b27095686e023a2276d07e37f6d115a4d6ff780f4b684` |
| Ahab trois lames | 1536 × 1024 | 1 584 537 | `fd7cca6c5731d4f32f691c3fddacbc1c15fbf103bc20e4c56b88556683fd7cf8` |

Le canon à main Anubis conserve sa poignée interprétée et son comportement
de jeu existants. Exalted conserve son rendu V280 sur les deux mains : le duo
est toujours un seul équipement, sans dégâts supplémentaires. Ahab conserve
son modèle à trois lames droites, distinct du gantelet à deux lames ; le côté,
les pièces et la course ne changent pas.

L’audit a refusé deux rapprochements de nom : Armored Lost Series 11 n’est pas
l’Ultimate 2020 du master disponible ; Renegade Series 13 n’est pas le coffret
Toys R Us 2015 brun. Ces fiches restent manquantes. Les accessoires et surfaces
cachées ne sont pas déduits d’une URL commune.

## Vérification reproductible

Base de ce lot : `89a63828f915246b960a3e23b9ac0fee985c8920`, branche isolée
`codex/official-arsenal-v264-20261210`. Aucun PNG, découpage, placement,
validation artistique ni sauvegarde n’est réécrit.

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-official-references-v264.test.mjs tests/hunter-official-references-v263.test.mjs tests/hunter-official-arsenal-v251.test.mjs tests/hunter-official-arsenal-references-v260.test.mjs
node scripts/qa-official-arsenal-v264.mjs
```

La suite vérifie les trois sources, les normalisations Classique/Super/Hornhead,
l’absence de déblocage et d’altération du corps ou de l’emport, le refus des
empreintes/états/éditions périmés, les octets, l’alpha et les contours.
La recette Chromium exerce les composants réels de la Forge sur Classique
et Hornhead : sélection provisoire, confirmation, rechargement réel,
restitution, décodage des ressources et nombre de propriétaires du rendu
(un par modèle, deux mains pour Exalted). Le workflow dédié conserve les
reçus et captures originaux dans ses artefacts.

Ce document décrit le protocole livré. Aucun passage CI n’est attesté avant
son reçu terminal. Les sorties sont placées sous
`outputs/qa-bible-continuation-20261210/sprites-v264-*/`.
Le parcours est une recette isolée des vrais composants ; il ne remplace pas
une campagne complète, une revue artistique humaine ou une mesure de performance.
Les statuts `generated-unvalidated` et `not-certified-1-to-1` restent inchangés.

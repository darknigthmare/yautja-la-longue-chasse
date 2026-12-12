# V264 — Anubis et Ahab retrouvés ; Exalted reste ouvert

> Suites de ce contrat : [sept références V265](official-arsenal-reference-links-v265.md), puis [Clan Leader au poignet droit V266](clan-leader-right-wrist-v266.md). Les commandes, comptes et tentatives ci-dessous appartiennent à la source isolée V264 ; les suites gardent leurs propres raccords et preuves. Le refus de la paire Exalted incomplète reste appliqué.

Deux fiches auparavant limitées à une référence proposent maintenant leur
modèle déjà produit. Les boutons utilisent l’action V251 existante : brouillon
de Forge, confirmation puis normalisation de la sauvegarde. Ce choix reste
cosmétique ; l’inventaire, l’emport, le rang et les conditions d’acquisition
restent ceux de la campagne.

| Fiche existante | Modèle et master conservés | Source principale commune |
| --- | --- | --- |
| `arme-phganubis-anubis-eye-of-ra` | `anubis-eye-of-ra-phg` | [IllFonic 3.2.0](https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078) |
| `v183-ahab-arme-secondaire-ahab-gauntlet-a-3-lames` | `ahab-wrist-blades-three-neca` | [NECA Ultimate Ahab](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-ahab-ultimate-dream-sequence-jason-and-chucky-thanos-groot-head-knockers-1) |

Le contrat V260 exige le modèle unique, son binding, son master principal,
l’état, l’identifiant source, l’URL et l’empreinte exacts. V264 conserve les
identifiants historiques des modèles et des PNG. Les anciennes fiches restent
intactes ; la disponibilité est calculée depuis les raccords.

| Master inchangé | Dimensions | Octets | SHA-256 |
| --- | --- | ---: | --- |
| Anubis | 1774 × 887 | 1 503 187 | `c62501467cdd01ff1ebbdfd820acbdbd9c89584f517bdf3f0e0edbe5de1b1a94` |
| Ahab trois lames | 1536 × 1024 | 1 584 537 | `fd7cca6c5731d4f32f691c3fddacbc1c15fbf103bc20e4c56b88556683fd7cf8` |

Le canon à main Anubis conserve sa poignée interprétée et son comportement
de jeu existants. Ahab conserve son modèle à trois lames droites, distinct du
gantelet à deux lames ; le côté, les pièces et la course ne changent pas.

## Pourquoi Exalted reste une référence seule

Le fichier existant
`production/modular-weapons-20261207/specs/exalted-dual-swords-phg.json`
conserve `masterBladeCount: 1` et `dualIdentityConfirmed: false`.
Sa référence archivée
`production/modular-weapons-20261207/research/reference-images/exalted-dual-swords.jpeg`
ne montre qu’une lame. Le master et le rendu V280 existants ne sont pas modifiés :
afficher deux instances du même master ne démontre pas à lui seul une paire
complète fidèle à l’édition.

Le résolveur V264 refuse donc cette fiche et ce modèle, même si le master
unique possède les bonnes empreintes et URLs. Le négatif historique
« one produced blade cannot claim the complete Exalted pair » reste intact.
Un cas supplémentaire injecte ces vrais pins, établit que la validation
générique d’un master réussirait, puis vérifie que V264 refuse la revendication
de paire incomplète, y compris après renommage de la fiche.
Aucune seconde lame, capture ou confirmation de provenance n’est inventée.

L’audit refuse aussi deux rapprochements de nom : Armored Lost Series 11 n’est
pas l’Ultimate 2020 du master disponible ; Renegade Series 13 n’est pas le
coffret Toys R Us 2015 brun. Ces fiches restent manquantes.

## Vérification reproductible

Base de ce lot : `89a63828f915246b960a3e23b9ac0fee985c8920`, branche isolée
`codex/official-arsenal-v264-20261210`. Aucun PNG, découpage, placement,
validation artistique ni sauvegarde n’est réécrit.

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/hunter-official-references-v264.test.mjs tests/hunter-official-references-v263.test.mjs tests/hunter-official-arsenal-v251.test.mjs tests/hunter-official-arsenal-references-v260.test.mjs
node scripts/qa-official-arsenal-v264.mjs
```

Les 28 tests prévus comprennent six cas V264 et les régressions V251/V260/V263 :
sources exactes, normalisations Classique/Super/Hornhead, absence de déblocage,
conservation du corps et de l’emport, refus des empreintes/états/éditions
périmés, octets, alpha et contours. Les deux contrôles de couverture attendent
407 références, 61 raccords d’arsenal, 235 références seules, quatre études
encore non raccordées et 231 éléments manquants ; chacun vérifie séparément les deux nouveaux IDs,
leurs modèles distincts et l’absence du raccord Exalted.

Les six enregistrements d’étude V215 et leurs PNG restent inchangés et non validés
artistiquement. Le modèle Ahab à deux lames était déjà raccordé ; celui à trois
lames rejoint maintenant l’arsenal. Les quatre études encore non raccordées sont
le support dorsal Ahab, le gauntlet droit Ahab, la cape Ahab et la main City.
Anubis sort de la catégorie manquante ; Ahab trois lames sort de la catégorie
étude non raccordée. Le contrôle vérifie donc aussi la partition 235 = 4 + 231,
sans supprimer une étude ni la déclarer validée.

La recette Chromium impose exactement les IDs Anubis et Ahab, quatre scénarios
sur Classique/Hornhead et huit captures originales, une du rig et une du
catalogue par scénario. Elle exerce sélection provisoire, confirmation,
rechargement réel, restitution, décodage des ressources et présence du master
sur son propriétaire existant. Tout HTTP en erreur ou scénario absent échoue.
Le workflow dédié conserve les reçus et captures originaux dans ses artefacts.

L’aperçu désactive l’armure et force les `weaponIds` correspondant au choix
cosmétique pour l’inspection. Cette recette isolée des vrais composants ne
prouve pas les occlusions avec l’armure et l’emport réels, une campagne complète,
une revue artistique humaine ou une mesure de performance.
Les statuts `generated-unvalidated` et `not-certified-1-to-1` sont conservés.

## Échec conservé

Le [run initial 48654542210](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48654542210)
sur `7d9da1e4c4dc6e2705efd4169c17245a8323f786` termine FAIL :
le négatif de la paire Exalted et deux comptages de couverture échouent.
Le raccord incomplet est retiré et explicitement refusé ; les comptages sont
actualisés avec des assertions sur les identités réellement ajoutées.
Ce résultat historique reste un échec. Le correctif doit recevoir son propre
reçu terminal avant toute attestation de réussite.

Le [run correctif 48661768400](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48661768400)
sur `8b0e4628c42daa18d0eb6a2404ab38f711751daa` conserve lui aussi son échec :
26 tests sur 28 réussissent, dont les six cas V264 et le refus Exalted. Les deux
contrôles globaux attendaient encore cinq études non raccordées au lieu de quatre.
La recette navigateur et le lint n’ont pas été exécutés après cet échec. Les
assertions sont corrigées sans changer le code de jeu ; leur nouveau reçu reste
à produire séparément.

Les sorties sont placées sous
`outputs/qa-bible-continuation-20261210/sprites-v264-*/`.

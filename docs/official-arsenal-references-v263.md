# V263 — Raccords de références aux équipements déjà produits

## Résultat et périmètre

Dix références du catalogue disposent désormais d’un choix explicite vers leur illustration existante. Il n’y a **aucun nouveau master, aucune nouvelle pièce et aucun nouveau modèle physique produit** dans ce lot. Le raccord est une sélection d’apparence ; il ne déverrouille pas une famille, ne modifie pas l’inventaire et ne change pas l’emport.

Le registre dédié est `app/game/hunterOfficialArsenalReferencesV263.ts`, ses données sont dans `app/game/data/officialArsenalReferenceLinksV263.json`. Le seul raccord de production extérieur est l’import et le spread dans `hunterOfficialArsenalLinksV251.ts`. Aucun dessin, renderer, ancrage ou paramètre de combat n’est changé.

Les dix lignes restent `generated-unvalidated` et `not-certified-1-to-1`. Leurs éditions, sources, SHA-256 et placements sont vérifiables ; cette vérification technique ne transforme pas une adaptation générée en copie artistique 1:1 validée humainement.

## Correspondances exactes

| Référence ajoutée | Modèle historique réutilisé | Montage conservé et limite |
|---|---|---|
| `arme-phganubis-anubis-eye-of-ra` | `anubis-eye-of-ra-phg` | Canon à main PHG ; poignée et profil reconstitués. Pivot `(587,678)`, bouche `(1586,266)` ; 3 pièces fixes. |
| `official-v181-arme-witch-drone` | `witch-scout-drone-phg` | Drone de reconnaissance PHG ; corps et 6 appendices existants. Projection de face réorientée, amplitude des articulations adaptée au jeu. |
| `arme-necadek-neca-dek-fouet-de-razor-grass` | `dek-whip-neca` | Le même fouet NECA possède déjà deux masters, enroulé et déployé. Le catalogue montre le déployé ; le jeu garde son changement d’état. Aucun kit découpé n’est inventé. |
| `gauntlet-necalaser-lasershot-bouclier-de-poignet-detachable` | `lasershot-wrist-shield-neca` | Bouclier détachable Ultimate Lasershot NECA ; émetteur et champ existants, avant-bras gauche. Le champ coloré appartient au même équipement. |
| `v185-feral-prey-screen-gauntlet-feral-camo-reveal-gauntlet-a-attaches` | `feral-gauntlet-neca` | Gauntlet de la boîte Feral Camo Reveal 2024 ; 3 pièces natives. Montage de travail gauche conservé, sans certifier un côté canonique que cette vue isolée ne permet pas de mesurer. |
| `v182-viper-bras-droit-viper-gauntlet-lame-droit` | `viper-wrist-gauntlet-right-neca` | Viper NECA Series 12, propriétaire `armBackLower`, boîtier et 2 lames. |
| `v182-viper-bras-gauche-viper-gauntlet-lame-gauche` | `viper-wrist-gauntlet-left-neca` | Même édition, propriétaire `armFrontLower`, boîtier et 2 lames. Deux adaptations de montage déjà existantes, sans nouvelle géométrie revendiquée. |
| `v182-kwei-bouclier-kwei-bouclier` | `kwei-shield-badlands` | Prototype NECA Ultimate Kwei / Badlands ; axe central et 2 ailes. Les angles de fermeture restent une proposition de jeu. |
| `v182-illfonic-arme-secondaire-cleopatra-skin-de-smart-disc` | `cleopatra-ancient-disc-phg` | **Apparence du Smart Disc**, explicitement décrite comme skin par la source. Anneau et poignée réutilisés ; aucune nouvelle identité d’arme comptée. |
| `v182-clan-bras-gauche-clan-leader-tentacules-au-poignet-gauche` | `clan-leader-tentacle-neca` | Seul adaptateur fonctionnel de poignet gauche ; connecteur, groupes de maillons et extrémité existants. Les épaules et le poignet droit restent ouverts. |

Les références Viper restent deux choix explicites d’une seule famille `wristblades`. Choisir la gauche remplace la sélection droite de cette famille ; le lot ne prétend pas ajouter l’équipement simultané de deux modèles indépendants.

Chaque enregistrement du manifeste contient le SHA-256 complet du master, l’identifiant de sa source de production, l’URL de la référence catalogue, l’URL de production et l’URL de preuve primaire. Le contrôle ajoute les dimensions, le pivot natif, la bouche lorsqu’elle existe, l’ancrage, le pivot du rig, l’échelle, la rotation, le côté du poignet, le miroir optionnel `flipX` et l’os d’épaule optionnel `shoulderBone`. Un décalage d’un seul pixel dans le contrat déclaré, une mauvaise empreinte ou l’échange d’un côté fait refuser le pont ; aucun rapprochement par nom ne remplace cette vérification.

## Sources primaires et contrôle des images

Sources consultées le 10 décembre 2026 :

- [IllFonic — Anubis et Eye of Ra, patch 3.2.0](https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078). La source identifie une variante du Handheld Plasma Caster ; le raccord conserve la famille de jeu existante.
- [IllFonic — Witch et son drone](https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352). Le camouflage du drone est un effet de gameplay ; il ne crée pas une deuxième forme physique dans ce lot.
- [NECA — Ultimate Dek Bone Bison](https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-dek-bone-bison-armor-7-inch-scale-action-figure). La fiche décrit les deux états du fouet de razor grass.
- [NECA — Ultimate Lasershot, annonce d’expédition](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1). Elle confirme le bouclier détachable de l’édition enregistrée dans la source du master.
- [NECA — Feral Camo Reveal 2024](https://store.necaonline.com/products/prey-ultimate-camo-reveal-feral-predator-scale-action-figure-2024-con-exclusive). Le gauntlet à attaches est listé comme accessoire ; la matière translucide de la figurine ne constitue pas une nouvelle anatomie.
- [NECA — Viper Series 12](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-viper-predator-action-figure-from-series-12). La source et les photos archivées montrent les gantelets à lames sur les deux avant-bras.
- [NECA — Ultimate Kwei](https://store.necaonline.com/collections/latest-drops/products/predator-badlands-ultimate-kwei-predator-deks-brother-7-inch-scale-action-figure). Le bouclier est un accessoire de cette édition ; la source de production reste un prototype, sans certification cinématographique.
- [IllFonic sur PlayStation Blog — Cleopatra](https://blog.playstation.com/2021/08/31/become-the-fearsome-cleopatra-with-this-months-new-additions-to-predator-hunting-grounds/). La désignation de skin de Smart Disc est conservée dans le manifeste et dans la note visible du catalogue.
- [NECA — Deluxe Clan Leader](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-deluxe-clan-leader). Les attaches aux poignets ou aux épaules sont annoncées ; cela ne prouve pas que quatre adaptateurs existent déjà dans le jeu.

Les dix masters ont été inspectés. Les références photographiques archivées Anubis, Witch, Cleopatra, Viper et le gauntlet Feral ont également été ouvertes et comparées. Les six copies de référence et les dix masters examinés sont identifiés dans `inspection-source-bytes.json` ; les copies temporaires étaient conservées sous `/tmp` et ne sont pas des assets livrés.

Les blobs historiques absents du checkout ont été lus depuis le dépôt promisor d’origine, puis vérifiés au SHA Git et au SHA-256 de production. Aucun checkout d’origine n’a été modifié. Le reçu `asset-object-verification.json` couvre **44 fichiers existants** : 11 masters, dont les deux états de Dek, et 33 pièces de kits. Les contrôles lisent les vrais octets PNG, leurs dimensions et leur canal alpha. Aucun redimensionnement, recoloriage, détourage ou nouvel export visuel n’a été effectué.

## Comptes : références et modèles sont distincts

| Mesure courante | Avant V263 | Après ces raccords |
|---|---:|---:|
| Références de personnalisation | 408 | 408 |
| Références reliées à l’arsenal | 59 | 69 |
| Références encore seules | 238 | 228 |
| Études produites encore seules | 5 | 5 |
| Références sans art relié, hors études | 233 | 223 |
| Enregistrements techniques du catalogue d’arsenal | 236 | 236 |
| Nouveaux modèles physiques / nouveaux assets du lot | — | **0 / 0** |

Le compteur de 223 est un solde de **références**, avec des anatomies, accessoires, vêtements et quelques entrées d’effets. Il ne constitue pas un décompte de 223 armes ou modèles physiques différents à produire. Les 236 lignes historiques du catalogue sont également un nombre d’enregistrements techniques ; ce lot ne les requalifie pas en autant de géométries distinctes.

`production/freeroam-continuation-v263/arsenal-references/non-model-references.json` conserve les identifiants et la provenance de **quatre entrées restantes explicitement classées hors modèle physique** : effet de bouche City, teinte Emissary, furtivité Oni et absence de plasma Jotun. Il reste donc 219 références non classées par cet audit ciblé ou portant sur des pièces physiques ; ce nombre n’est toujours pas un nombre de modèles uniques. Le schéma runtime et les anciens enregistrements ne sont pas modifiés pour recalculer artificiellement le solde.

L’apparence Cleopatra reçoit `identityKind: "existing-appearance"`. La finition Feral Camo Reveal, le camouflage du drone, le champ Lasershot, les deux poses de Dek et les montages Viper ne font augmenter aucun compteur de modèles physiques. Les notes de ces références sont affichées par l’archive existante, sans modifier la Forge.

Les comptes avant/après proviennent des exports exécutables réels et sont conservés dans `audit-before.json` et `audit-after.json`. Le CSV `docs/customisation-yautja-v249-coverage.csv` a été régénéré depuis les mêmes données. Son ancien contenu Git n’avait pas encore enregistré plusieurs raccords V258–V262 ; son diff n’est donc pas à interpréter comme autant d’ajouts V263. La comparaison réelle de cette passe ajoute exactement les dix identifiants du registre.

## Cas laissés ouverts avec raison précise

| Référence ou groupe | Motif de non-raccord |
|---|---|
| Exalted — Dual Swords | Le master actuel contient une seule lame. Le dupliquer ne prouverait ni la seconde arme ni le port simultané attendu. |
| Renegade — armes Kenner Series 13 | Les armes produites proviennent de la variante TRU 2015 brune. Les éditions ne sont pas rendues équivalentes par leur nom. |
| Clan Leader — épaule gauche, épaule droite, poignet droit | Les pièces existent, mais pas les trois adaptateurs anatomiques correspondants. Seul le poignet gauche déjà fonctionnel est raccordé. |
| City PHG — Classic Combistick | Le modèle NECA n’est pas substitué à l’édition PHG. Les neuf teintes annoncées ne deviennent pas neuf modèles. |
| Feral PHG — support du bouclier et Crossbolt Arrow | La présence d’un bouclier ou du canon ne démontre pas une pièce native indépendante du support ou du projectile demandé. |
| Samurai — sabre honorifique, emplacement trophée | Un katana d’arme existe, mais aucun portage de trophée spécifique ne justifie de compléter cet emplacement par le simple partage de la page source. |
| City — blast du canon | La référence décrit un effet de bouche de figurine. Ce n’est pas un nouveau canon physique à compter. |
| Emissary — teinte de plasmacaster | Une couleur n’est pas une identité d’arme. La page du patch 2.39 ne suffit pas à documenter un nouveau canon Emissary précis. |
| Oni — système de furtivité | Les modifications du camouflage annoncées par IllFonic ne démontrent pas un nouveau gauntlet physique autonome. |
| Jotun — kit sans plasma avancé | Le choix de se passer de plasma décrit une pratique d’équipement, pas une pièce manquante à dessiner. |

Les sources pertinentes pour les trois derniers cas sont [le patch Emissary 2.39](https://forum.predator.illfonic.com/t/patch-notes-2-39/27316), [la présentation Oni](https://forum.predator.illfonic.com/t/oni-predator-is-here/36985) et [la présentation Jotun](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412). Le lot ne modifie pas les anciens reçus ou les anciennes identités pour faire disparaître artificiellement ces limites.

## Vérification

### Contrôles de données acquis

`tests/hunter-official-arsenal-references-v263.test.mjs` : **7/7 PASS**. Le reçu final est `production/freeroam-continuation-v263/arsenal-references/node-reference-tests-final.tap` ; il comprend les gardes `flipX` et `shoulderBone`. Le reçu initial reste conservé sous `node-reference-tests-initial.tap`.

- Dix correspondances exactes et conservation des anciennes identités de source.
- Trente sélections suivies d’une vraie normalisation de sauvegarde : Classic, Super et Hornhead ; anatomie, inventaire et emport conservés.
- Refus par `equipProducedArsenal` lorsque la famille est verrouillée. Dans la fixture isolée de famille possédée, huit modèles peuvent être équipés ; Dek et Kwei restent refusés par le verrou chronologique Badlands existant. Aucun succès d’acquisition en campagne réelle n’est prétendu.
- Refus des doubles déclarations, mauvais SHA, mauvais états, mauvaises éditions, pivots décalés et côtés inversés.
- Maintien des cas incomplets ; sélection Viper gauche/droite exclusive dans la famille existante.
- Vérification de 44 images/parties réelles aux SHA, dimensions et alpha déclarés.
- Compteurs courants et absence de nouveau modèle ou d’asset.

Le premier contrôle TypeScript strict du graphe de production modifié réalisé par root ne signalait aucune erreur dans les fichiers d’arsenal. Ce reçu précède la dernière extension des gardes de placement ; le contrôle consolidé de root fait autorité pour les empreintes finales. Les tests historiques V251, V260 et V262 ne changent que leurs assertions de couverture courante ; les reçus historiques restent intacts. Ces trois fichiers complets ne sont pas revendiqués comme rejoués par ce lot.

Deux tests ciblés ajoutés à `tests/produced-arsenal-aim.test.mjs` passent :

- **36 cas Anubis** passent par la sélection de catalogue et la normalisation de sauvegarde, puis comparent les trois pièces réellement dessinées en DOM et Canvas à la bouche d’où part le vrai projectile. Trois anatomies, deux directions, trois angles et deux poses sont couverts.
- **12 cas Viper gauche/droit et Clan Leader** exécutent le véritable peintre modulaire de `HuntCanvas`, puis comparent chaque pièce au portrait DOM et au propriétaire anatomique attendu, en course et en escalade, dans les deux directions.

Le premier essai du second test a révélé un import manquant dans le harness extrait (`hunterWristbladeRegistrationMatrix`). L’import de la vraie fonction a été ajouté ; aucun stub ni changement de jeu n’a été introduit. `node-aim-initial.tap` reste conservé et `node-aim-final.tap` porte le résultat **2/2 PASS**. Seuls les deux tests nommés `V263 ` ont été exécutés dans ce fichier ; ce résultat ne vaut pas exécution de toute la suite historique de visée.

### Recette de la Forge et contrôle de visée

La recette dédiée utilise `tests/browser/official-arsenal-v263.fixture.tsx` et `scripts/qa-official-arsenal-v263.mjs`. Elle effectue les vrais clics de l’archive, confirme dans la Forge, écrit uniquement dans le localStorage de QA et recharge la page. Le passage complet a vérifié **30 sélections/confirmations/rechargements**, soit les dix choix sur Classic, Super et Hornhead, puis **12 vues run/climb** représentatives.

L’inspection enlève les pièces d’équipement modulaires dans une **copie de présentation V260**, désactive l’armure et conserve seulement l’équipement étudié. Le gauntlet étudié est activé lorsque son propre ancrage est `wrist-gauntlet`. Le filet natif reste présent dans le DOM mais un style limité au portrait le rend invisible ; le reçu enregistre séparément calques visibles et calques masqués. Aucun os ni aucune dimension n’est déplacé par ce filtre. La sauvegarde et l’aperçu logique du catalogue restent ceux d’origine.

Les passages partiels restent conservés séparément :

| Début UTC | Parcours complets | Arrêt observé |
|---|---:|---|
| 10 décembre 2026, 21:42:04 | 0 | `Target crashed` au premier filtre Anubis. |
| 10 décembre 2026, 21:47:35 | 1 | Le runner lisait le draft avant le `useEffect` réel de la Forge. L’attente explicite de `data-preview` a été corrigée, sans modification du runtime. |
| 10 décembre 2026, 21:49:01 | 3 | Anubis, Witch et Dek natifs passent ; `Page crashed` au rechargement Lasershot. |

Ces trois reçus partiels conservent **0 erreur de page, 0 image manquante et 0 source modifiée**. Les arrêts de renderer sont établis ; une pression mémoire est plausible, sans diagnostic définitif. Des captures de ces passages ont été inspectées. Les trois nombres de parcours ne sont pas additionnés pour constituer une recette complète.

Le passage segmenté du **10 décembre 2026 à 21:53:46 UTC**, terminé à **21:55:37 UTC**, utilise un processus Chromium frais par choix/confirmation/rechargement, puis par vue. Le localStorage et les cookies de QA sont transmis avec le `storageState` complet, sans normalisation intermédiaire ; l’égalité des valeurs et leurs empreintes sont vérifiées avant chacune des 42 phases. La confirmation et son rechargement restent dans le même processus. Le bundle est minifié et le service esbuild est arrêté avant navigation.

Dans ce seul passage, les **30 parcours et les 12 vues passent**, avec **0 erreur de page**, **845 sources de dépendance inchangées** et **135 images servies**. Les 28 captures prévues sont conservées ; une 29e capture correspond au constat d’échec final. Le reçu global reste pourtant **`FAIL`** : cinq requêtes ont rencontré la même vignette historique Ahab absente, brièvement demandée avant le filtrage Viper droit. Aucun des 44 masters ou composants étudiés n’était manquant. Le reçu exact `browser/attempts/2026-12-10T21-53-46-012Z/report.json` conserve cet incident et n’est pas réécrit.

La vignette `public/game/customisation/parts/v215/ahab-equipment-study-native.png` a été récupérée à l’identique depuis l’objet Git historique : `095d9d544c483a4eaaf851df08a14fb02947d459`, SHA-256 `7f34274e8ab31c940da46db97cbb513cbae36ab2c3418f3af2fb4d7bdb1af795`, 1 863 733 octets. `auxiliary-asset-restoration.json` consigne cette récupération ; aucun dessin ni runtime n’a été modifié.

Le **seul contrôle ciblé de réconciliation**, du **10 décembre 2026 à 22:08:05–22:08:11 UTC**, est **PASS** : choix Viper droit natif, confirmation puis vrai rechargement, inventaire/emport inchangés. La vignette Ahab est demandée explicitement en HTTP **200** et décodée en **1536 × 1024**, au SHA-256 exact. Le passage sert 35 images, avec 0 absence et 0 erreur de page. Ses **845 empreintes de source et son bundle sont identiques** à ceux du passage complet ; les 34 images communes ont également les mêmes empreintes. Le seul asset supplémentaire servi est la vignette restaurée. Les deux reçus identifient donc 136 chemins d’images distincts au total, sans prétendre qu’ils ont tous été servis dans un second passage complet.

`browser-reconciliation.json` relie le reçu complet resté `FAIL`, le reçu de restauration et le reçu auxiliaire `PASS`. Le passage ciblé ne rejoue pas les 42 phases et ne remplace pas leur statut global initial. `validation.json` sépare ces résultats et les tests Node ; `manifest.json` contient les chemins et empreintes du lot à intégrer.

Les dix captures natives du passage complet, trois vues représentatives Super/Hornhead et la capture du contrôle auxiliaire ont été inspectées visuellement. Les sources et montages sont lisibles, sans armure ni filet visibles qui masquent les raccords ; les calques de filet sont masqués par présentation, pas supprimés du DOM. Cette lecture porte sur des instantanés de pose, pas sur un parcours animé complet. `visual-inspection.json` identifie les 14 captures effectivement ouvertes et leurs empreintes ; il ne prétend pas que les 28 vues prévues ont toutes fait l’objet d’une certification artistique.

Cette recette de composant ne vaut ni parcours complet de campagne, ni certification artistique humaine 1:1. Les vues d’escalade montrent le raccord et la lisibilité ; elles ne revendiquent pas une autorisation de tirer pendant l’escalade.

## Contrat d’intégration

Le projet conserve ses versions et son moteur DOM/Canvas existant. Le chemin est `hunterOfficialArsenalReferencesV263` → `hunterOfficialArsenalLinksV251` → `applyHunterOfficialVariantV181` → normalisation de `SaveGame`. L’acquisition et l’emport restent gérés par `equipProducedArsenal`; les familles et leurs mécanismes restent ceux de `producedArsenal` et `weaponModelGameplay`. Le rendu réutilise `HunterRigPreview`, `HuntCanvas` et les kits de `modularWeapons` sans nouveau pipeline.

Guides appliqués : `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, documentation Next locale sur les frontières client/serveur, et guides amont épinglés au commit `19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9` : `router/references/custom-engines.md` et `skills/disciplines/create-game-assets/SKILL.md`. Ils conduisent ici à inspecter les sources existantes, conserver leurs limites, puis vérifier le vrai chemin de sélection et le rendu natif.

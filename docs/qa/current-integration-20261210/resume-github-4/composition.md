# Reprise GitHub 4 — composition des suites figées

## Périmètre et état

Base : `d361649b4344638cc45a139bffd2611458d63174` (candidat #321).
Branche locale : `integration/resume-github-4-suite-20261210`.
La composition des cinq têtes ci-dessous aboutit à `579a9a0f667f1037d156b19eb4ec40b19f593c2a` ; les raccords audio, recettes, déclarations et CI qui suivent sont conservés dans le même lot de reprise.

Cette preuve décrit une composition et ses contrôles ciblés. Elle n'admet pas le runtime, ne qualifie pas un parcours navigateur complet et n'approuve pas l'art. Le candidat d361 a un désalignement audio reproduit ; son ancien dossier reste distinct et inchangé.

| PR | Tête source exacte | Merge local |
|---|---|---|
| #312 | `e719cf69027e59c325f28a698e73173767bb84b3` | `5d98cf52ab962519de955ebfd8451b5d8f719970` |
| #314 | `08ac600fe0c50058381ec134e019a19f912e2fc9` | `2e685672a7128ef20f0f2a8de068a3d38703c34d` |
| #318 | `16084af4470a79508b0f32b3acc2c19b28865965` | `052ed6d903dbfdddc7a643afd6f8f9fea7cdd7e3` |
| #319 | `338ffbe9115c41ee667c5ebb62f08b7e0ca78757` | `ec284bdef4dacd20d6544bf15417d014fe9cb55c` |
| #320 | `78cd94e850deb8d8873b9b5ec7ca0b04c23ed048` | `579a9a0f667f1037d156b19eb4ec40b19f593c2a` |

## Choix de composition

- **#312 — PHG V281.** Les workflows pod et ship conservent les déclencheurs antérieurs de matérialisation exacte et ajoutent la déclaration V281. L'inventaire conserve les tests flight/contact antérieurs, le test lifecycle V281 et les configurations existantes. La réconciliation des pulses mimicry reste dans les chemins de reprise et de récupération.
- **#314 — Réserve V5.** HuntCanvas cumule les pièces cliniques obligatoires et les sources de capture V5 avant de rendre les assets prêts. Les trois hôtes Réserve gardent `prostheticsVisualV1`. Le test de parachute garde le sélecteur qui mesure la toile après les deux transformations réelles.
- **#318 — V259/V260.** Les genouillères et le chargement partiel indépendant coexistent avec les filtres de membre absent, les segments de prothèse et le fallback de la même anatomie. MountedHunter partage la reprise d'images entre ses trois passes, propage l'état clinique et ne demande pas le gantelet ou Lasershot d'un bras absent. L'inspection V260 conserve explicitement `prosthesisSide` ; l'inspection biomask garde son masque sélectionné et ses règles distinctes. Le vrai `maskWorn` reste une condition nécessaire hors inspection. Les coupes des mains V259 s'ajoutent aux encoches de mâchoire héritées ; les assertions plus fortes du projectile plasma sont conservées.
- **#319 — biomask de campagne.** Les clés biomask, clinique et Enforcer sont réunies dans la signature et la sérialisation de `persistSocialProgress`. Les payloads de départ/reprise gardent apprenti et biomask. Les gardes Enforcer restent dans l'interaction et les chemins death/retry ; l'apparence figée du biomask coexiste avec la projection clinique. Les observateurs atelier biomask et médical restent indépendants.
- **#320 — catalogue développeur.** Fusion sans conflit ; les filtres et recherches restent dans l'interface développeur.
- **Cycle de l'effet HuntCanvas.** Le modèle clinique cloné au montage est lu par la banque d'assets et la projection des traumatismes. Sa dépendance `frozenProstheticsVisualV1`, omise dans d361, est ajoutée explicitement au tableau de l'effet. Aucun désarmement de règle lint.

## Provenance audio et entrées runtime

L’échec historique est aussi confirmé par le [job officiel 149175292766](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48553172861/job/149175292766), run 48553172861, sur d361 : même désalignement `f6f7cde0…` / `44df195e…`, code 1, avec Node 22.23.5. La reproduction locale utilise Node 24.22.3. Ce job n’a produit ni candidat officiel ni artefact. L’extrait horodaté et le reçu restent dans `d361649b/official-runtime-failure.*`.

La source sonore combinée conserve le blob `f6f7cde0f28882fad1d5c509b4e05b648043c7e0`. La transition additionnelle conserve les pins historiques et V281, vérifie la source combinée, les 81 slots / 41 enregistrements et les neuf cues biomask synthétiques séparément. Elle ne remplace ni sound.ts ni biomaskPresentationV1.ts. Le workflow conserve son préflight et expose aussi le reçu de transition dans ses artefacts.

Quinze PNG publics supplémentaires sont épinglés depuis leurs blobs Git exacts : six arts endgame Réserve, cinq feuilles de poses de capture et quatre poses Canopy. Total ajouté : **25 169 092 octets**. La correspondance `runtimeAssets` / `originalRuntimeInputs` passe de 676 à 691 ; les 676 anciennes lignes, les 21 assets, les 10 provenances et le snapshot source historique sont inchangés. Réserve conserve **generated-integrating / human-review-pending** ; Canopy conserve **generated-unvalidated / original-not-franchise-replica**. Aucun statut de fidélité 1:1 n'est ajouté.

Les recettes, fixtures, helpers, nouveaux tests et manifestes de provenance nécessaires rejoignent les entrées source déclarées. Les preuves de ce dossier ne sont pas ajoutées comme entrées de leur propre qualification.

## Contrôles effectués

- Le lot initial de 13 fichiers de tests donne 98 réussites / 109 cas. Les 11 échecs sont conservés dans le log initial : huit usages du harness Canvas sans URL/document.baseURI, deux résolutions React distinctes dans l'environnement de dépendances partagé et un reçu de mesure absent du sparse checkout.
- Après raccord exact de l'environnement du harness, les **11 tests équipements Hunt** passent. Les **3 tests de clips natifs** passent avec les bytes d'origine ; les **9 tests catalogue** passent avec `--preserve-symlinks` dans cet environnement. Aucune assertion n'est supprimée.
- Le jeu de sept fichiers désormais exécuté par le workflow médical passe **66/66**, sans skip. Il inclut les quatre régressions d'inspection V260 et les deux scénarios de coexistence clinique / biomask usé / Enforcer, plus les gardes retour, lecture, écriture et traitement existants. Le workflow déclare leurs triggers, leur checkout, les cinq dépendances réelles de fixtures et leurs empreintes.
- Le contrôle audio passe **36/36**, sans skip : transition historique/composée, présentation biomask et continuité Isles. Le reçu audio atteste les empreintes des fichiers réellement exécutés et leur stabilité pendant le test. ESLint audio : zéro warning.
- Les fichiers de conflit sont parsés par esbuild. Le contrôle de whitespace est propre sur les sources, déclarations et documents ; les logs bruts `.log` / `.tap` conservent leurs espaces terminaux d’origine et leurs empreintes exactes. Le lint complet groupé puis HuntCanvas seul a été interrompu avec code 137. Le contrôle ciblé sur le vrai HuntCanvas, avec `react-hooks/rules-of-hooks` et `react-hooks/exhaustive-deps`, passe avec zéro erreur / warning et une empreinte stable ; il suit l’approche du vérificateur de hooks biomask existant et ne remplace pas le lint intégral. Les trois workflows modifiés sont parsés en YAML.

## Limites conservées

Le tsc complet a été interrompu avec code **137**, sans diagnostic émis. L'unique alternative existante `check-restoration-types-20261208.mjs`, base exacte d361, a chargé 3 145 sources pour 71 cibles puis a aussi été interrompue avec code **137** pendant GameClient. Neuf cibles avaient terminé leur parcours, mais le rapport final de diagnostics n'a pas été produit : ce n'est pas une validation TypeScript. Aucun troisième tsc local n'est lancé.

La reproduction officielle du candidat, l'empreinte finale, les parcours navigateur combinés, le build et les jobs GitHub restent des étapes séparées sur la tête révisée exacte. Les anciennes preuves ne sont pas réétiquetées comme preuve de cette tête.

## Inventaire de couleurs régénéré

L'ancien rapport présent dans d361 est conservé octet pour octet dans `historical-yautja-color-coverage-d361.json` (654 062 octets, SHA256 `d16013febc780ffc6a0c091b0bfa01ad0b8e63e8756d37a447ca63260edfdb6e`). Le générateur existant échoue d'abord en mode `--check`, régénère le rapport, puis passe en mode `--check`. Ses treize empreintes d'entrée correspondent aux fichiers réels et aux blobs de la composition.

| Mesure | Ancien rapport | Rapport courant |
|---|---:|---:|
| Échantillons source | 3 866 | 3 869 |
| Pigments hexadécimaux distincts | 25 515 | 25 531 |
| Pigments de triplets distincts | 9 119 | 9 126 |
| Nuanciers de pigments supplémentaires | 20 519 | 20 536 |

Le diff met aussi à jour trois empreintes : `yautjaArsenalColorPalettes.json`, `yautjaExtendedPigments.json` et `producedArsenal.json`. Les lignes War Club et Elder Sword passent chacune de 1 à 2 échantillons et de 5 à 10 suppléments ; Feral Crossbolt passe de 1 à 2 et de 9 à 16. Cette opération recalcule les ressources déjà présentes : elle ne crée ni couleur ni art. Le champ historique `reviewedOn` de ce générateur reste inchangé ; le reçu distinct date l'exécution du 10 décembre 2026 et n'annonce aucune revue artistique.

## Recettes héritées réconciliées

Le cas de dépouillage utilise désormais le vrai `kind` du profil anatomique au lieu de ranger les synthétiques, xénomorphes et Yautja parmi les bêtes. Le hellhound conserve ses cinq parties réelles. Le cas dent puis mâchoire vérifie une mâchoire partielle qui exclut la dent, puis un reload et le refus de tout nouveau prélèvement des cinq parties sans nouveau reçu. Les dix cas passent ; l'échec initial et le résultat final restent côte à côte.

Le sous-dossier `historical-d361-reproduction` conserve la reproduction audio initiale et ses empreintes protégées. Son échec ne devient pas une réussite du candidat révisé. Les harness de gantelet et de parcours vaisseau sont raccordés aux vrais helpers de départ, d’Enforcer, d’apprenti et de biomask. Le gantelet passe **7/7** dans sa relance autonome. Les **64 cas nommés du parcours vaisseau** passent dans **16 processus distincts**, avec couverture exhaustive de chaque nom une seule fois et sans skip. Les tentatives monolithiques SIGKILL ne deviennent pas des réussites. Le premier lancement/replay vérifie désormais neuf écritures exactes : deux checkpoints persistants portent chacun leur reçu biomask ; la séquence et le bail de reprise sont vérifiés aussi. Les noms, empreintes et logs se trouvent dans `inherited-harness/ship-harness-coverage.json` ; cette qualification de callbacks/transactions avec fixtures stationnaires ne remplace pas un parcours navigateur complet.

## Préparation de la publication

Les cinq fusions locales ont été recréées par le parent via Git Data API en conservant les parents sources et en vérifiant des arbres strictement identiques. Les SHA publiés peuvent donc différer des SHA locaux du tableau ; `publication-merge-objects.json` conserve leur correspondance exacte. Aucun déplacement de branche ni qualification du futur commit commun n’est déduit de ce seul reçu. La reproduction finale doit utiliser la tête publiée effectivement relue.

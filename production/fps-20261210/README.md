# Qualification FPS — 10 décembre 2026

Base inspectée : `47e43fe35612d761af98f25980b3b424db43290c` (`main`).
Les PR consultées et le périmètre réellement réalisé sont décrits dans
[la note de livraison](../../docs/gameplay/fps-native-20261210.md) et
[la bible FPS](../../docs/MODE_FPS_YAUTJA.md).

Les fichiers de ce dossier distinguent les preuves techniques, les captures
visuellement relues et les tentatives exploratoires. Les statuts bruts des
anciennes tentatives sont conservés ; un ancien statut UI ne suffit pas à
qualifier une version ultérieure du code.

Les rapports ont été produits avant le commit final : leur `sourceCommit`
désigne la base Git, tandis que leurs empreintes décrivent les octets réellement
compilés et servis. L'attestation finale compare ces empreintes aux fichiers
livrés ; elle ne confond pas le HEAD de base avec les sources modifiées.

- `qualification.json`, `visual-review.json` et `source-attestation.json` :
  trois hôtes, 41 contrôles techniques réussis, sources et assets concordants ;
  revue artistique limitée aux surfaces visibles. `artifacts.json` empreinte
  les 36 PNG bruts, les neuf sélections et les rapports associés.
- `final-regressions.log` et `final-regressions-command.txt` : 274 cas dans
  23 fichiers, 273 réussites et une attente de texte ancienne en échec sur
  l'indication de glace. Cette sélection n'est pas réétiquetée tout verte.
- `source-build-result.json`, `source-build.log`, `final-typegen.log`,
  `final-typecheck.log` et `final-lint.log` : build de source, types et lint
  terminés avec succès ; les empreintes du build sont stables.
- `isles-final/isles-fps.json` : composant réel, WebGL2 logiciel, 25 contrôles
  d'interface sur bureau et portrait, 14 captures ; ni GPU physique ni parcours
  GameClient complet. Les sources et assets servis sont empreintés.
- `native-materialization.json` : assets natifs récupérés au commit de base,
  vérifiés contre leur identité Git ; aucune illustration de substitution.
- `legacy-parity/` : comparaison limitée de l'ancien chemin d'équipement,
  sans option de modèles, sur 4 800 pas de simulation.
- `known-legacy-parity/` : reproduction de quatre assertions historiquement
  en échec, avec états et événements identiques sur 364 pas. Le succès du
  reproducer signifie reproduction des échecs, pas réussite des anciens tests.
- `known-ice-hint-failure/` : le cas de texte de glace échoue aussi sur la base
  `47e43fe3`, avec sources, bundle et observation identiques. Il reste en échec
  dans la sélection finale ; ni le test ni le texte du jeu n'ont été modifiés.
- `selected-regressions.log` conserve les 148 réussites et quatre échecs de
  la première sélection ; ces derniers ne sont ni supprimés ni ignorés.
- `isles-preflight-01/` est exploratoire et bloqué par ses findings.
  Les calibrations 02/03/04 et `isles-pre-look-a11y/` conservent les étapes
  de cadrage ; elles ne certifient pas la fidélité artistique.
- `native-campaign-before-primary-fix/` conserve le clic plasma incorrect
  révélé dans le véritable hôte de campagne, avant sa correction.
- Les sorties `*-sandbox-attempt.log` ne constituent pas une qualification
  complète du harnais de tests ; les contrôles finaux utilisent des processus
  enfants opérationnels.

Le build de source utilise `npm --ignore-scripts run build` (vinext). Les
préparations de DLC, d'audio et de données de biome ne sont pas exécutées
dans ce checkout partiel ; ce contrôle n'est pas une livraison complète des
assets ni la qualification du pipeline Next de production.

Les trois atlas de bras sont des créations générées, déclarées
`generated-unvalidated` dans leur manifeste. Les captures n'attestent que
les surfaces effectivement visibles ; elles ne certifient ni fixation cachée,
ni conformité anatomique ou filmique 1:1, ni toutes les armes et animations.

La projection native reste un couloir 2,5D. Dans Cinder, les marqueurs « RELEVÉ »
peuvent se chevaucher au loin et une plateforme surélevée apparaît comme une
bande pleine. Les Îles utilisent leur véritable terrain et caméra 3D. Ces
limites ne sont pas levées par les contrôles d'interface.

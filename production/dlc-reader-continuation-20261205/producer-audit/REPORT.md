# Audit borné des branches DLC — 5 décembre 2026

## Décision

Aucun nouveau fichier artistique sélectionnable ni lecteur livré manquant n’est démontré dans les lots ciblés des huit branches par rapport au commit `c452d231de2a7b9f6fc230d3723c43e55bad164e` de la PR256. **Aucun réimport recommandé.** Les absences de ZIP historiques sont distinctes des fichiers des éditions déjà décompactées et raccordées. Les 13 portraits V200 différents correspondent à des redessins plus récents conservés dans le HEAD256.

Cette conclusion porte sur les lots annoncés ci-dessous, pas sur l’intégralité des différences de code entre les branches. Les variantes et la modularité restent hors périmètre.

## Sources épinglées

| PR | Commit producteur | Lot contrôlé | Conclusion |
|---|---|---|---|
| 245 | `03046b6866dbb6ee0c80bc61e87d85ea529525c2` | Killer of Killers, cinq archives, édition sélectionnée 0.5.0 | 414 fichiers de l’édition sélectionnée retrouvés avec les mêmes blobs Git ; raccord par lecteur générique déjà présent. |
| 244 | `046b49129b560ee80f338a2bd0260ffa62345ad6` | Prey 1719 0.6.0 | Sous-arbres archives, art-source, distribution, QA, runtime, outils et v0.6.0 identiques. Seul README divergent. |
| 243 | `97a8b0df6765f66cebbe4e373e31d9c77b1baaef` | Badlands, lecteur 0.2.0 et livraison historique | Runtime, releases, outils, v0.1.0, v0.2.0 et index public identiques ; seules enveloppes historiques absentes. |
| 242 | `86d1dd705f67b244aa743e35f3fafa0947e4d242` | Predator 2, éditions 0.1–0.3 | 32 fichiers de la v0.3 sélectionnée retrouvés avec les mêmes blobs ; v0.2 conservée en complément artistique. |
| 241 | `73c69450c22c2504977c3a2aba8541ce692f238f` | Tenues et apprentissage V214 | Sources, sprites publics, biomasques, deux manifestes et trois résolveurs contrôlés identiques. |
| 234 | `e1608beeeb25d383ba127603e00d5b0b8a92834e` | Biomasques, interface/arrivées V200, portraits V200/V202 | Catalogue 315 entrées identique ; six familles publiques de biomasques identiques ; interface et arrivées identiques ; 13 anciens portraits remplacés dans HEAD. |
| 231 | `db57a39cba170f93191010b58d46f3d5a69d9841` | Références morphologiques V180–186 | CSV et profils pertinents présents à l’identique. Les 357 sprites manquants et 260 tâches de vues sont une production prévue, sans images livrées à récupérer. |
| 236 | `225cdaa8d5677b6c756aa3c98d875b85aaff4e83` | Masques Brisés, Derniers Regards, sources originales annoncées | 99 poses, 18 illustrations/5 sons, 40 quêtes/9 fiches originales déjà présents ; lecteur de poses et lecteur narratif raccordés. |

Les métadonnées des huit PR ont été relues via GitHub. Les contrôles Git utilisent le commit épinglé, pas les seuls fichiers matérialisés par le checkout sparse.

Le relevé des têtes est conservé dans [branch-heads.json](branch-heads.json). Les comparaisons de chemins, arbres et catalogues sont dans [comparisons.json](comparisons.json) ; le contrôle des lecteurs existants est décrit dans [reader-wiring.json](reader-wiring.json).

## Preuves qui évitent un faux nouveau lot

### Killer of Killers et Predator 2

Les reçus producteurs et le reçu d’extraction de la PR256 donnent les mêmes SHA-256 d’archive :

- KOK 0.5.0 : `ac93d8a3e78ee6e445e68a1ad85dd34e9a8cf41889f0b9ad948809f057b8fcc5`.
- Predator 2 0.3.0 : `2cc4ea74b0ef36503a78b7c326d4c47ef35ffb831ab6951c42be712a47ee1645`.

Les **446 chemins de membres sélectionnés** ont été comparés au Git tree de c452d231 : **446 identités de blob égales, zéro divergence**. Ce contrôle est nouveau ; les archives n’ont pas été téléchargées ou réextraites.

Les chemins et leurs empreintes sont tous conservés dans [film-members.json](film-members.json), avec les reçus producteurs et le résultat de comparaison au commit épinglé.

Sources :
`dlc/killer-of-killers/archives/archives.json` dans PR245,
`dlc/predator-2-1990/qa/import.json` dans PR242,
`dlc/qa/latest-film-extractions-20261204.json` dans PR256.

Le fichier producteur `app/game/systems/killerOfKillersDlc.ts` est absent en tant que chemin, mais sa fonction de lancement est couverte par `app/game/systems/archiveDlcMausoleum.ts`, `app/game/data/archiveDlcCatalogue.json` et les adaptateurs de `Mausoleum.tsx`. Copier l’ancien adaptateur ne récupèrerait pas un lecteur manquant.

Les compléments sélectionnés restent :
`dlc/killer-of-killers/recovered-art-through-v0.4.0` et
`dlc/predator-2-1990/recovered-art-v0.2.0`.
L’audit ne transforme pas toute version antérieure en contenu obsolète.

### Prey et Badlands

Pour Prey, les arbres identiques incluent :

- `dlc/prey-2022/runtime` : `92a18aedf29c55204d65f6d54f684ab2cb21a0e4`.
- `dlc/prey-2022/art-source` : `1942fee66630b9f2dedd46e9afd016c40526d892`.
- `dlc/prey-2022/tools` : `924cf18779843425788fef321aca6ce7998b017a`.

Le lecteur Prey est préparé par `scripts/prepare-installed-dlc.mjs`, puis raccordé via `preyMausoleum.ts` et le manifeste d’installation. L’exclusion des campagnes locales du build hébergé est une politique existante, pas un asset perdu.

Pour Badlands, `dlc/predator-badlands/runtime` est l’arbre `05d1121d7e71e4ec7d07bc8af9bc9f342fa3eef4` des deux côtés. L’index public est le blob `7a02ea2e27efcd9442887d801082eef17d81cd1c`. L’adaptateur existant renvoie `/game/dlc/predator-badlands/index.html?owner=...`.

Les cinq fichiers absents de `historical/chat-delivery/` sont deux patches, un ZIP, un inventaire et un gitattributes. Ils ne constituent pas une nouvelle campagne ni une nouvelle sélection d’images.

### V214, biomasques et portraits

V214 : arbres `art-source/v214/field-biomasks`, `art-source/v214/training`, `public/game/training/v214` et `public/game/interface/v214/biomasks` identiques. Les blobs de `fieldBiomaskCellsV214.json`, `trainingHandAnchorsV214.json`, `trainingCityArtV214.ts`, `trainingActorArtV214.ts` et `trainingArchetypesV214.ts` sont aussi identiques.

PR234 : les six dossiers `public/game/biomasks-*20261113`, `public/game/cinematics`, `public/game/planet-arrival` et les quinze sous-arbres d’interface présents dans la source sont identiques. Les 315 enregistrements de `app/game/data/biomaskEditions.json` ont les mêmes valeurs et le même ordre. Les onze fichiers de `production/biomasks-editions` sont identiques.

Cinq PNG de portraits V200 restent identiques. Les treize autres identités existent avec de nouveaux blobs dans HEAD256. Son README décrit les huit habitants et cinq membres d’équipage redessinés ; ce sont des remplacements documentés et non des fichiers disparus. `InterlocutorFrameV200.tsx` les résout par les mêmes identifiants stables.

### Masques Brisés et Derniers Regards

Les trois manifestes de `content/the-pit/les-masques-brises/` sont identiques. Les cinq sous-arbres publics de revue sont identiques. L’arbre animations `c70cd5aa3481c1d123b7acea8d557cf72a3adbf9` contient **99 PNG**, tous déjà présents. Le manifeste couvre 16 sujets, avec repos/marche/garde et les trois phases spéciales de Silex. `PitMasksBrokenPosePreview.tsx` les résout depuis ce manifeste.

**Reste de production annoncé par PR236 :** le raccord de ces poses de revue au moteur de combat reste présenté comme une étape à réaliser. Cette passe vérifie leur présence et leur lecteur de revue ; elle ne certifie pas leur usage dans le moteur. Un raccord au combat demanderait une tâche distincte couvrant les états et le timing du moteur ; aucun remplacement automatique proposé ici.

Les 18 WebP Derniers Regards et l’arbre des cinq sons sont identiques. Les JSON de 40 quêtes et neuf fiches originales sont identiques en totalité et dans le même ordre. `LastLooksPanel.tsx` charge ces plans et les accès Terre/monde natal existent.

Le catalogue public PIT élargi de PR236 diffère du lot sélectionné de 18 packs. Il appartient à une génération plus large du catalogue ; ses différences n’ont pas été intégrées ni assimilées à un nouveau lot artistique. **Cet audit ne certifie pas ce catalogue élargi**, conformément à la borne de périmètre et à la séparation du chantier des variantes.

## Action recommandée

1. Continuer les améliorations concrètes du lecteur sélectionné sur la branche d’intégration de la PR #256 (`feat/latest-dlc-archive-integration-20261204`, base `codex/bible-consolidation-20261203`).
2. Conserver les sources et les sélections courantes ; aucun batch d’import supplémentaire issu de ces huit PR.
3. Si une nouvelle étape de raccord est souhaitée après les lecteurs, choisir explicitement les poses Masques Brisés vers le moteur de combat. Les sources existent et leur origine est prouvée.
4. Ne pas réimporter les 13 anciens portraits V200, les enveloppes d’archives historiques ni le catalogue PIT élargi pour gonfler les compteurs.

## Artefacts d’audit

Les quatre reçus JSON sont indexés dans [README.md](README.md). Ils contiennent les huit têtes productrices, 145 comparaisons ciblées de chemins ou sous-arbres, les empreintes des trois catalogues comparés intégralement, les contrôles statiques des lecteurs et les 446 membres KOK/P2. Les données brutes des catalogues et le catalogue PIT élargi ne sont pas recopiés.

Pendant la phase d’audit en lecture seule, cet agent n’a modifié aucun fichier du dépôt, index ou ref Git. La présente finalisation ajoute uniquement les reçus dans ce dossier. Les modifications de lecteurs et le nouveau portrait de Harrigan réalisés ensuite sont suivis par les autres reçus de la continuation ; ils ne changent pas le périmètre de comparaison fixé à c452d231.

Aucun test d’exécution ni certification visuelle n’est revendiqué par cette passe en lecture seule.

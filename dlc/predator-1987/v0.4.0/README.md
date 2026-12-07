# Predator (1987) — V0.4.0 candidate 7

Le lot du 7 décembre ajoute **11 PNG natifs** guidés par les captures : photographies et câble du briefing, caisses de stockage, fumées et forêt endommagée après le barrage, Anna portant les lianes, puis garde, ramper et fuite de Dutch. Le dossier contient **150 PNG indexés**, dont 148 actifs et 147 sélectionnés dans les états ordinaires, plus six études archivées hors manifeste. Les deux atlas existants conservent huit poses de marche de Dutch et quatre de nage ; les nouveaux personnages et effets sont des dessins fixes. Les ressources et raccords de candidate.6 restent inclus.

## Jouer

Conserver **tout le dossier** puis ouvrir `JOUER_PREDATOR_1987.html` dans un navigateur. Les images se trouvent à côté dans `runtime-assets/` : le HTML seul ne suffit pas. Le joueur, les données et le code n’exigent aucun serveur ni ressource distante.

Dans le jeu principal, le catalogue sélectionne ce dossier sous `predator-1987`; le piédestal conserve `predator`. Depuis la racine du dépôt :

```sh
node scripts/prepare-archive-dlc-runtime.mjs predator-1987
```

La commande prépare `public/game/dlc/predator-1987/` avec ses images relatives et le pont du Mausolée. Elle ne fusionne aucune branche et ne lance pas un déploiement.

## Scènes et raccords

- **Ouverture orbitale** : Terre et vaisseau séparés, puis point lumineux de largage. Les photogrammes ne prouvent pas une coque de capsule détaillée; l’effet conserve cette limite.
- **Arrivée côtière** : plage, héliport, Bell 212, Bell 206, camion bâché, Jeep, palapa, barque, bagage et tenues civiles. Le personnel au sol, le voile bas du rotor, le bois, les blocs maçonnés et le petit feu côtier complètent leurs plans. Les figurants restent séparés du combat et des récompenses.
- **Briefing et insertion** : poste de Phillips, bureau et chaise; un temps de vol de neuf secondes termine H01 après le départ. Le cockpit avec pilote de dos ouvre le montage. Quatre compositions en cabine rouge montrent Hawkins/Dutch, Billy, Mac/Blain, puis Dillon/Poncho. Le dernier plan serre la tête et les épaules de l’équipier de porte, avec l’autre Huey dans l’ouverture. Le M134 de porte reste absent après un refus du générateur ; ce cadrage partiel ne prétend pas le restituer. Les sept membres assis de l’escouade rejoignent la banquette peinte par leurs bassins mesurés; le poste cassette reste fixé à la paroi du plan Mac/Blain. Une silhouette de commando en rappel est reliée à l’appareil devant le ciel d’insertion. Les plans intermédiaires n’ajoutent ni ne décalent un chapitre existant.
- **Camp guérilla** : huttes intactes puis brûlées, paroi de palmes, sacs de sable, récipient métallique, caisse observée dans la pièce, pick-up et pompe. Deux brins relient les poulies; la sacoche repose sur le plateau avant l’assaut. Le poste bas et la passerelle sont visibles dès la reconnaissance H04 puis à l’assaut. Sacs, corbeille rectangulaire et jarre suivent leurs plans ; fumée et débris apparaissent après l’assaut. La passerelle reste un décor arrière, sans surface jouable ajoutée. Les points d’attache suivent les sprites et leur échelle. Un insert de salle commune, avec jarre posée sur la table, suit H05:0 et reprend H05:1 au même endroit ; il ne représente pas un dortoir avec couchettes.
- **Bureau du camp** : un insert intérieur après la confrontation avec Dillon montre la pièce et ses documents; les objets peints ne sont pas assimilés à des sprites indépendants.
- **Accessoires vérifiés du briefing et du stockage** : les photographies sont attachées au plateau libre du bureau et disposent d’un détail lisible à l’approche des ordres. Le câble est fixé à l’architecture du poste, pas à l’épave. L’empilement de caisses du camp reste décrit comme du stockage : son contenu ne permet pas de le qualifier de munitions.
- **Barrage H08/P05** : le panache bref suit un vrai tir du joueur en H08, avec ancrage identique au personnage sur les trois plans. Des salves de présentation déterministes des observateurs rendent le barrage de P05 visible ; elles avancent dans la simulation et s’arrêtent avec la pause. Le fond de forêt brisée, la palme endommagée et la brume résiduelle apparaissent après la phase de tir. Ces effets ne modifient ni les dégâts ni la progression.
- **Traque et pièges** : tenues successives, Mac au minigun, blessures de Poncho et Dillon, soins du Hunter, sanglier nocturne, filet intact, occupé puis déchiré. L’état occupé remplace le corps debout pendant la capture. L’action médicale facultative de P05 montre la préparation puis le contact de l’instrument, une fois, avant de reprendre le même objectif. Le soutien de Poncho utilise un trio en H10, puis un duo Dutch/Poncho en H11/H12 et P09, avec Anna indépendante.
- **Cascade et berge** : une pose de chute accompagne la transition H12–H13. Son bas est masqué lorsqu’il entre dans l’eau et un dessin d’écume raccorde les derniers instants. Trois petits patchs bleus suivent masque, torse et avant-bras du Hunter en P10:2. Les quatre cellules de nage restent à la ligne d’eau; une pose de ramper prend le relais à la sortie du bassin, puis le gilet couvert de boue au moment de l’interaction.
- **Finale** : lance, flèche, torche, trophées, abri rocheux, piège et contrepoids, masque posé et bracelet ouvert suivent leurs étapes. Étincelles et flammes natives sont déclenchées par de vrais impacts de H15/P12 puis s’éteignent. Les règles de duel conservent le retrait du masque/caster et Dutch vivant, y compris lors du tir de plasma canonique.
- **Poses raccordées** : Anna porte les lianes pendant les deux préparatifs de jour H09:1–2. La garde de Dutch au torse lavé remplace la pose d’extraction pendant H15:2–3 et P12:2–4. En H15:3, le ramper se limite au sol dans l’ouverture du refuge, x1360–1660 ; les racines passent devant le corps. La cible de P12 conserve sa position réelle. La foulée de fuite H15:4 n’est sélectionnée que pendant un déplacement ; à l’arrêt, Dutch reprend sa pose de récupération.
- **Après explosion et extraction** : plan lointain du champignon après l’autodestruction, vu à travers un cadre de pare-brise transparent, fond d’après-explosion pour l’extérieur, puis cabine de jour avec pilote, banquette et poses assises de Dutch et Anna. Les personnages assis sont attachés à leur support; les acteurs de sol ne sont pas dessinés dans la cabine.

Les 16 chapitres humains H01–H16 et les 12 chapitres Jungle Hunter P01–P12 gardent leurs identifiants. Le prologue possède sa progression séparée. Le carnet visuel présente les ressources et les 38 lieux; ses panoramas de revue ne constituent pas 38 missions supplémentaires.

## Sources graphiques et livraison

`assets/` conserve chaque PNG original. `art-source/` conserve prompts retrouvés, références, empreintes et limites par image. Le manifeste `src/art-manifest.json` distingue ressources actives, réemplois et études remplacées. Six études supplémentaires sont conservées à part dans `art-source/archived-studies/`, sans entrée runtime : pompe à fond opaque, première prise en main du minigun de Blain et première disposition de l’atlas de marche, variantes du personnel au sol et des blocs côtiers, première version trop fumante du feu côtier.

Le build produit des WebP sans perte dans `runtime-assets/`, sans remise à l’échelle. Il contrôle les pixels visibles et tout le canal alpha par comparaison au PNG. `ASSET_BUILD.json` décrit les fichiers livrés, leur taille et SHA256 ainsi que les comptes actifs, réemployés et archivés. Le chargement partiel d’une image conserve les comportements de secours; une liaison dépendant d’un support absent n’est pas rendue.

Les nombres exacts, les correspondances aux 26 séquences et les manques restants sont dans [le rapport de couverture courant](docs/SCENE_COVERAGE_CONTINUATION_20261207.md). Quatre concepts supplémentaires ont une ressource dédiée ; **29 concepts sur 246 restent sans ressource spécifique**. Les poses nouvelles améliorent aussi des états déjà partiellement couverts, sans les confondre avec quatre nouveaux concepts. Les rapports du 5 et 6 décembre restent des reçus historiques.

## Reproduction et contrôle

Avec les dépendances verrouillées du projet installées et Python/Pillow :

```sh
python3 dlc/predator-1987/tools/build-film-art-manifest.py
node dlc/predator-1987/v0.4.0/scripts/build.mjs
node --test --test-concurrency=1 dlc/predator-1987/v0.4.0/tests/*.test.mjs tests/predator-1987-folder-packaging.test.mjs
node scripts/prepare-archive-dlc-runtime.mjs predator-1987
python3 dlc/predator-1987/tools/build-continuation-coverage-20261207.py
```

Les contrôles courants sont dans `../qa/continuation-20261207/`. Les reçus du 6 décembre restent inchangés dans leurs dossiers datés. Chaque reçu conserve le hash exact du HTML inspecté. Le script de vérification utilise `playwright-core` et un Chromium fonctionnel ; son rapport distingue environnement, actions réelles, erreurs et captures. Les cinq tests de packaging incluent décodage `file://`, empreintes, corruption d’une image et chemins invalides. Ces vérifications n’équivalent pas à un parcours intégral des 28 chapitres de campagne ou à un build de production de l’application principale.

Les trois anciens scripts de revue navigateur sont également conservés. Leur import utilise la dépendance verrouillée `playwright-core`, et leur dossier de sortie par défaut est unique sous `../qa/manual-rechecks/` pour préserver les captures historiques. Leurs anciens rapports ne sont pas réattribués à candidate.7.

## Sauvegardes et limites

La clé autonome reste `yautja.predator1987.v04`. La lecture reprend V0.3, V0.2 ou V0.1 si nécessaire sans écrire dans leurs anciennes clés. Le pont du Mausolée conserve un espace de sauvegarde par chasseur et les messages pause/reprise/retour. L’arrivée séparée et l’ajout de la dernière étape H01 ne déplacent pas les chapitres historiques.

**Deux PNG sont des atlas de poses articulées**, définis durablement dans `src/art-sequences.json`. Le déplacement réel commande leur phase; une immobilisation arrête la marche et conserve la pose de nage à flot. Les autres PNG restent des poses fixes ou des décors. Un déplacement de la pose de chute, une coupe entre deux états de soin ou un miroir horizontal n’est pas un cycle articulé supplémentaire. L’alternance des jambes du cycle de marche reste à affiner; les mouvements des autres personnages et de nombreuses actions restent à produire. Le moteur de combat reste celui du DLC avec ses corrections ciblées.

**La fidélité artistique 1:1 n’est pas déclarée acquise.** Silhouettes, matériel et costumes sont guidés par les captures; parties cachées, sièges, intérieur complet, distances et certaines poses entières sont reconstruits. Chaque provenance indique ses inférences. Une vérification technique ne transforme pas un candidat en validation artistique humaine. Le registre de génération consigne les sorties bloquées sans inventer d’image ni masquer le besoin restant.

La garde, le ramper et la foulée complète du final sont des reconstructions de jeu à partir de plans partiels. H15:0 conserve les attaques génériques : les gestes d’arc et de lance restent incomplets. Aucun refus historique de génération n’a été relancé dans le lot du 7 décembre. Voir le [bilan courant](docs/DELIVERY_CONTINUATION_20261207.md) et les registres de références associés.

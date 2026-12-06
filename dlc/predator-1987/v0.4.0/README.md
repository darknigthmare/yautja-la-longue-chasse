# Predator (1987) — V0.4.0 candidate 5

Cette continuation conserve le lot récupéré, ajoute seize ressources actives guidées par les captures et raccorde les poses aux étapes des deux campagnes. Elle introduit deux atlas natifs : huit poses de marche de Dutch en tenue de mission, quatre de nage après la cascade. Les archives V0.1–V0.3 restent conservées sans modification.

## Jouer

Conserver **tout le dossier** puis ouvrir `JOUER_PREDATOR_1987.html` dans un navigateur. Les images se trouvent à côté dans `runtime-assets/` : le HTML seul ne suffit pas. Le joueur, les données et le code n’exigent aucun serveur ni ressource distante.

Dans le jeu principal, le catalogue sélectionne ce dossier sous `predator-1987`; le piédestal conserve `predator`. Depuis la racine du dépôt :

```sh
node scripts/prepare-archive-dlc-runtime.mjs predator-1987
```

La commande prépare `public/game/dlc/predator-1987/` avec ses images relatives et le pont du Mausolée. Elle ne fusionne aucune branche et ne lance pas un déploiement.

## Scènes et raccords

- **Ouverture orbitale** : Terre et vaisseau séparés, puis point lumineux de largage. Les photogrammes ne prouvent pas une coque de capsule détaillée; l’effet conserve cette limite.
- **Arrivée côtière** : plage, héliport, Bell 212, Bell 206, camion bâché, Jeep, palapa, barque, bagage et tenues civiles. Les figurants restent séparés du combat et des récompenses.
- **Briefing et insertion** : poste de Phillips, bureau et chaise; un temps de vol de six secondes en cabine rouge termine H01 après le départ. Quatre compositions montrent Hawkins/Dutch, Billy, Mac/Blain, puis Dillon/Poncho. Les personnages rejoignent la banquette peinte par leurs bassins mesurés; le poste cassette reste fixé à la paroi du plan Mac/Blain. Une silhouette de commando en rappel est reliée à l’appareil devant le ciel d’insertion. Les plans intermédiaires n’ajoutent ni ne décalent un chapitre existant.
- **Camp guérilla** : huttes intactes puis brûlées, paroi de palmes, sacs de sable, récipient métallique, caisse observée dans la pièce, pick-up et pompe. Deux brins relient les poulies; la sacoche repose sur le plateau avant l’assaut. Les points d’attache suivent les sprites et leur échelle.
- **Bureau du camp** : un insert intérieur après la confrontation avec Dillon montre la pièce et ses documents; les objets peints ne sont pas assimilés à des sprites indépendants.
- **Traque et pièges** : tenues successives, Mac au minigun, blessures de Poncho et Dillon, soins du Hunter, sanglier nocturne, filet intact, occupé puis déchiré. L’état occupé remplace le corps debout pendant la capture. L’action médicale facultative de P05 montre la préparation puis le contact de l’instrument, une fois, avant de reprendre le même objectif. Le soutien de Poncho utilise un trio en H10, puis un duo Dutch/Poncho en H11/H12 et P09, avec Anna indépendante.
- **Cascade et berge** : une pose de chute accompagne la transition H12–H13. Les quatre cellules de nage restent à la ligne d’eau; une pose de ramper prend le relais à la sortie du bassin, puis le gilet couvert de boue au moment de l’interaction.
- **Finale** : lance, flèche, torche, trophées, abri rocheux, piège et contrepoids, masque posé et bracelet ouvert suivent leurs étapes. Les règles de duel conservent le retrait du masque/caster et Dutch vivant.
- **Après explosion et extraction** : plan lointain du champignon après l’autodestruction, fond d’après-explosion pour l’extérieur, puis cabine de jour avec pilote, banquette et poses assises de Dutch et Anna. Les personnages assis sont attachés à leur support; les acteurs de sol ne sont pas dessinés dans la cabine.

Les 16 chapitres humains H01–H16 et les 12 chapitres Jungle Hunter P01–P12 gardent leurs identifiants. Le prologue possède sa progression séparée. Le carnet visuel présente les ressources et les 38 lieux; ses panoramas de revue ne constituent pas 38 missions supplémentaires.

## Sources graphiques et livraison

`assets/` conserve chaque PNG original. `art-source/` conserve prompts retrouvés, références, empreintes et limites par image. Le manifeste `src/art-manifest.json` distingue ressources actives, réemplois et études remplacées. Trois études supplémentaires sont conservées à part dans `art-source/archived-studies/`, sans entrée runtime : pompe à fond opaque, première prise en main du minigun de Blain et première disposition du nouvel atlas de marche.

Le build produit des WebP sans perte dans `runtime-assets/`, sans remise à l’échelle. Il contrôle les pixels visibles et tout le canal alpha par comparaison au PNG. `ASSET_BUILD.json` décrit les fichiers livrés, leur taille et SHA256 ainsi que les comptes actifs, réemployés et archivés. Le chargement partiel d’une image conserve les comportements de secours; une liaison dépendant d’un support absent n’est pas rendue.

Les nombres exacts, les correspondances aux 26 séquences et les manques restants sont dans [le rapport de couverture courant](docs/SCENE_COVERAGE_CONTINUATION_20261206.md). Les documents `SCENE_COVERAGE_20261205.*` décrivent le lot historique à 55 images; leurs attestations ne sont pas réattribuées au nouveau lot.

## Reproduction et contrôle

Avec les dépendances verrouillées du projet installées et Python/Pillow :

```sh
python3 dlc/predator-1987/tools/build-film-art-manifest.py
node dlc/predator-1987/v0.4.0/scripts/build.mjs
node --test --test-concurrency=1 dlc/predator-1987/v0.4.0/tests/*.test.mjs tests/predator-1987-folder-packaging.test.mjs
node scripts/prepare-archive-dlc-runtime.mjs predator-1987
python3 dlc/predator-1987/tools/build-continuation-coverage-20261206.py
```

Les contrôles navigateur courants sont dans `../qa/continuation-20261206/`. La régression générale et le parcours des nouveaux états ont des reçus séparés, avec le hash exact de chaque HTML. Le script de vérification utilise `playwright-core` et un Chromium fonctionnel; son rapport distingue environnement d’exécution, actions, erreurs et captures. Les 5 tests de packaging incluent décodage `file://`, empreintes, corruption d’une image et chemins invalides. Ces vérifications n’équivalent pas à un parcours intégral des 28 chapitres ou à un build de production de l’application principale.

Les trois anciens scripts de revue navigateur sont également conservés. Leur import utilise désormais la dépendance verrouillée `playwright-core`, et leur dossier de sortie par défaut est unique sous `../qa/manual-rechecks/` pour préserver les captures historiques. Leurs anciens rapports ne sont pas réattribués à candidate5 : utiliser les reçus datés de continuation pour la vérification courante.

## Sauvegardes et limites

La clé autonome reste `yautja.predator1987.v04`. La lecture reprend V0.3, V0.2 ou V0.1 si nécessaire sans écrire dans leurs anciennes clés. Le pont du Mausolée conserve un espace de sauvegarde par chasseur et les messages pause/reprise/retour. L’arrivée séparée et l’ajout de la dernière étape H01 ne déplacent pas les chapitres historiques.

**Deux PNG sont des atlas de poses articulées**, définis durablement dans `src/art-sequences.json`. Le déplacement réel commande leur phase; une immobilisation arrête la marche et conserve la pose de nage à flot. Les autres PNG restent des poses fixes ou des décors. Un déplacement de la pose de chute, une coupe entre deux états de soin ou un miroir horizontal n’est pas un cycle articulé supplémentaire. L’alternance des jambes du cycle de marche reste à affiner; les mouvements des autres personnages et de nombreuses actions restent à produire. Le moteur de combat reste celui du DLC avec ses corrections ciblées.

**La fidélité artistique 1:1 n’est pas déclarée acquise.** Silhouettes, matériel et costumes sont guidés par les captures; parties cachées, sièges, intérieur complet, distances et certaines poses entières sont reconstruits. Chaque provenance indique ses inférences. Une vérification technique ne transforme pas un candidat en validation artistique humaine. Le registre de génération consigne les sorties bloquées sans inventer d’image ni masquer le besoin restant.

# Predator (1987) — V0.4.0 candidate 11

Le **lot E** poursuit la reprise du DLC avec **six nouveaux PNG** : lune/brume, veille et alerte de Mac en bustes, deux battements de vautour et volée de feuilles du filet. Le manifeste courant compte **198 images : 190 en scène normale, cinq secours actifs et trois études désactivées**. Les trois poses du cycle des vautours ont des pivots et échelles anatomiques propres ; les nouveaux événements du feuillage et des pièges utilisent les horloges existantes.

Voir le [bilan candidate.11](docs/DELIVERY_FILM_CONTINUATION_20261207E.md), les [six images E](docs/FILM_CONTINUATION_ASSETS_20261207E.json), le [registre de couverture](docs/FILM_CONTINUATION_COVERAGE_20261207E.md) et les [contrôles courants](../qa/film-continuation-20261207E/README.md). 160 tests moteur/packaging réussis ; les captures et mesures navigateur sont attribuées à leur version exacte.

### Historique conservé — candidate.10


Le lot D du 7 décembre 2026 reprend l’intégration de tous les sprites actifs, corrige leurs supports et leurs couches, et ajoute **six PNG natifs** : le chef barbu du camp, le chapeau de paille abandonné, le panneau fermé du Médicomp et trois bases modulaires pour le briefing et le nécessaire de soins. Le dossier contient **192 PNG indexés : 184 sélectionnés dans les scènes normales, cinq réservés aux secours et trois études désactivées**. Les quatre séquences / vingt cellules dessinées sont conservées.

La lampe et les bouteilles reposent sur le bureau, le ventilateur est accroché au plafond et les quatre outils occupent le nécessaire ouvert. Les anciens dessins complets restent disponibles en secours sans doubler leurs accessoires dans les scènes normales. Le chef reste un personnage distinct ; le chapeau apparaît après l’assaut. Le viseur à trois points sur Mac et le flash initial de l’autodestruction sont des effets procéduraux liés à la simulation, sans PNG supplémentaire.

Voir le [bilan candidate.10](docs/DELIVERY_FILM_INTEGRATION_20261207D.md), l’[inventaire des six PNG](docs/FILM_INTEGRATION_ASSETS_20261207D.json), la [couverture et les besoins restants](docs/FILM_INTEGRATION_COVERAGE_20261207D.md) et les [preuves de contrôle](../qa/film-integration-20261207D/README.md). L’audit source distingue une route de rendu, une capture réellement jouée et une validation artistique. **La reproduction intégrale du film en fidélité 1:1 n’est pas déclarée achevée.**

### Historique conservé — candidate.9

Le lot C du 7 décembre 2026 ajoute **32 PNG natifs : 31 candidats actifs et 1 étude désactivée**. À cette étape, le dossier contient **186 PNG indexés, dont 183 actifs**. Les **quatre séquences dessinées / 20 cellules** de candidate.8 sont préservées ; les nouvelles poses, accessoires, outils, animaux et composants de décor n’ajoutent pas de cellules dessinées.

Le [bilan de livraison candidate.9](docs/DELIVERY_FILM_COMPLETION_20261207C.md) recense les 32 identifiants et leurs raccords. La [couverture du lot C](docs/FILM_COMPLETION_COVERAGE_20261207C.md) conserve **23 concepts sans asset spécifique**, plus `tripwire` représenté dans un autre moment que sa scène historique, soit **24 concepts encore sans représentation dans leur scène attendue**. La validation finale compte **144 tests réussis** et **11 contrôles navigateur avec 15 captures**, sans exception ni requête en échec ; les reçus sont liés dans le bilan. La fidélité artistique 1:1 n’est pas déclarée acquise.

Accès aux preuves : [inventaire des 32 PNG](docs/FILM_COMPLETION_ASSETS_20261207C.json), [raccords source](docs/FILM_COMPLETION_ROUTES_20261207C.json), [QA native](../qa/film-completion-20261207C/native/README.md), [références et manques](../qa/film-completion-20261207C/references/AUDIT_SUMMARY.md), [revue visuelle intermédiaire](../qa/film-completion-20261207C/qa-scenes-independent.md) et [dossier navigateur final](../qa/film-completion-20261207C/browser-final/).

### Historique conservé — candidate.8

Le second lot du 7 décembre ajoute **4 PNG natifs** : deux atlas de frappe à mains nues, le Jungle Hunter affaissé sous le contrepoids et les éclats de bois du barrage. Le dossier contient **154 PNG indexés, dont 152 actifs**, plus six études archivées hors manifeste. Les quatre atlas totalisent **20 poses natives** : huit de marche, quatre de nage et quatre de frappe pour chacun des deux protagonistes. Les 11 images de candidate.7 et tous les lots précédents restent inclus.

## Jouer

Conserver **tout le dossier** puis ouvrir `JOUER_PREDATOR_1987.html` dans un navigateur. Les images se trouvent à côté dans `runtime-assets/` : le HTML seul ne suffit pas. Le joueur, les données et le code n’exigent aucun serveur ni ressource distante.

Dans le jeu principal, le catalogue sélectionne ce dossier sous `predator-1987`; le piédestal conserve `predator`. Depuis la racine du dépôt :

```sh
node scripts/prepare-archive-dlc-runtime.mjs predator-1987
```

La commande prépare `public/game/dlc/predator-1987/` avec ses images relatives et le pont du Mausolée. Elle ne fusionne aucune branche et ne lance pas un déploiement.

## Complément de scènes historique — candidate.9

- **Briefing :** bouteille/verre, lanterne de pression et ventilateur séparés, détails rapprochés, bureau remis à l’échelle.
- **Hopper :** vautours posés puis en vol, fourche nue, mousse et trois silhouettes sombres. Les silhouettes sont une adaptation déclarée, pas une copie 1:1 des corps du film.
- **Camp et départ :** quatre apparences de guérilleros, pose intacte projetée lors d’une mort par grenade, pickup sur supports entraînant la pompe à eau, écoulement séparé, hélicoptère du camp incendié et insert du scorpion.
- **Médicomp :** quatre outils indépendants, vues rapprochées et perchoir raccordé au nécessaire et au Hunter.
- **Sols et végétation :** terre du camp, litière, sol humide, grand tronc, frange de canopée, branches mortes, grande feuille, toile et couverture végétale du piège. Les fils bas sont procéduraux.
- **Références corrigées :** les oiseaux sont des vautours/urubus ; le sanglier `boar` était déjà présent et reste dans la scène nocturne. L’étude `camp-fuel-jerrycan-red` est désactivée, son identité comme bidon n’étant pas confirmée.

**Tentative supplémentaire consignée :** le fusil abandonné de Billy a fait l’objet d’une génération en reconstruction partielle, refusée par le générateur. Aucun PNG ni réessai ; les comptes restent 32 produits / 31 actifs et les quatre refus historiques ne sont pas relancés. Ce nouveau refus distinct possède son [reçu](art-source/blocked/billy-dropped-rifle.json).

Les détails, limites et références sont dans [la livraison du lot C](docs/DELIVERY_FILM_COMPLETION_20261207C.md). Les scènes suivantes décrivent le socle historique conservé et ses raccords déjà présents avant ce complément.

## Scènes et raccords

- **Ouverture orbitale** : Terre et vaisseau séparés, puis point lumineux de largage. Les photogrammes ne prouvent pas une coque de capsule détaillée; l’effet conserve cette limite.
- **Arrivée côtière** : plage, héliport, Bell 212, Bell 206, camion bâché, Jeep, palapa, barque, bagage et tenues civiles. Le personnel au sol, le voile bas du rotor, le bois, les blocs maçonnés et le petit feu côtier complètent leurs plans. Les figurants restent séparés du combat et des récompenses.
- **Briefing et insertion** : poste de Phillips, bureau et chaise; un temps de vol de neuf secondes termine H01 après le départ. Le cockpit avec pilote de dos ouvre le montage. Quatre compositions en cabine rouge montrent Hawkins/Dutch, Billy, Mac/Blain, puis Dillon/Poncho. Le dernier plan serre la tête et les épaules de l’équipier de porte, avec l’autre Huey dans l’ouverture. Le M134 de porte reste absent après un refus du générateur ; ce cadrage partiel ne prétend pas le restituer. Les sept membres assis de l’escouade rejoignent la banquette peinte par leurs bassins mesurés; le poste cassette reste fixé à la paroi du plan Mac/Blain. Une silhouette de commando en rappel est reliée à l’appareil devant le ciel d’insertion. Les plans intermédiaires n’ajoutent ni ne décalent un chapitre existant.
- **Camp guérilla** : huttes intactes puis brûlées, paroi de palmes, sacs de sable, récipient métallique, caisse observée dans la pièce, pick-up et pompe. Deux brins relient les poulies; la sacoche repose sur le plateau avant l’assaut. Le poste bas et la passerelle sont visibles dès la reconnaissance H04 puis à l’assaut. Sacs, corbeille rectangulaire et jarre suivent leurs plans ; fumée et débris apparaissent après l’assaut. La passerelle reste un décor arrière, sans surface jouable ajoutée. Les points d’attache suivent les sprites et leur échelle. Un insert de salle commune, avec jarre posée sur la table, suit H05:0 et reprend H05:1 au même endroit ; il ne représente pas un dortoir avec couchettes.
- **Bureau du camp** : un insert intérieur après la confrontation avec Dillon montre la pièce et ses documents; les objets peints ne sont pas assimilés à des sprites indépendants.
- **Accessoires vérifiés du briefing et du stockage** : les photographies sont attachées au plateau libre du bureau et disposent d’un détail lisible à l’approche des ordres. Le câble est fixé à l’architecture du poste, pas à l’épave. L’empilement de caisses du camp reste décrit comme du stockage : son contenu ne permet pas de le qualifier de munitions.
- **Barrage H08/P05** : le panache bref et les éclats de bois suivent un vrai tir du joueur en H08, avec ancrage identique au personnage sur les trois plans. Des salves de présentation déterministes des observateurs rendent le barrage de P05 visible ; elles avancent dans la simulation et s’arrêtent avec la pause. Les éclats sont une image fixe animée par déplacement, échelle et opacité pendant 0,42 seconde. Le fond de forêt brisée, la palme endommagée et la brume résiduelle apparaissent après la phase de tir. Ces effets ne modifient ni les dégâts ni la progression.
- **Traque et pièges** : tenues successives, Mac au minigun, blessures de Poncho et Dillon, soins du Hunter, sanglier nocturne, filet intact, occupé puis déchiré. L’état occupé remplace le corps debout pendant la capture. L’action médicale facultative de P05 montre la préparation puis le contact de l’instrument, une fois, avant de reprendre le même objectif. Le soutien de Poncho utilise un trio en H10, puis un duo Dutch/Poncho en H11/H12 et P09, avec Anna indépendante.
- **Cascade et berge** : une pose de chute accompagne la transition H12–H13. Son bas est masqué lorsqu’il entre dans l’eau et un dessin d’écume raccorde les derniers instants. Trois petits patchs bleus suivent masque, torse et avant-bras du Hunter en P10:2. Les quatre cellules de nage restent à la ligne d’eau; une pose de ramper prend le relais à la sortie du bassin, puis le gilet couvert de boue au moment de l’interaction.
- **Finale** : lance, flèche, torche, trophées, abri rocheux, piège et contrepoids, masque posé et bracelet ouvert suivent leurs étapes. H15:0 emploie la flèche explosive existante comme projectile et conserve les trois impacts requis ; l’arc et son geste complet restent absents. Les phases à mains nues utilisent quatre poses de frappe sur 0,6 seconde, avec un seul contact à 0,24 seconde. Les attaques au fusil et les grenades sont retirées des phases où Dutch est désarmé. Le Hunter frappant ne porte ni masque, ni canon d’épaule, ni lames sorties. Les règles de duel conservent Dutch vivant, y compris lors du tir de plasma canonique.
- **Sous le contrepoids** : la pose affaissée remplace le Hunter debout en H15:4 et P12:5. Le tronc passe devant ses jambes. Sa position reste fixe pendant la fuite humaine ; dans sa campagne, le bracelet s’active à sa position au sol sans exiger de marcher vers un ancien repère.
- **Poses raccordées** : Anna porte les lianes pendant les deux préparatifs de jour H09:1–2. La garde de Dutch au torse lavé remplace la pose d’extraction pendant H15:2–3 et P12:2–4. En H15:3, le ramper se limite au sol dans l’ouverture du refuge, x1360–1660 ; les racines passent devant le corps. La cible de P12 conserve sa position réelle. La foulée de fuite H15:4 n’est sélectionnée que pendant un déplacement ; à l’arrêt, Dutch reprend sa pose de récupération.
- **Après explosion et extraction** : plan lointain du champignon après l’autodestruction, vu à travers un cadre de pare-brise transparent, fond d’après-explosion pour l’extérieur, puis cabine de jour avec pilote, banquette et poses assises de Dutch et Anna. Les personnages assis sont attachés à leur support; les acteurs de sol ne sont pas dessinés dans la cabine.

Les 16 chapitres humains H01–H16 et les 12 chapitres Jungle Hunter P01–P12 gardent leurs identifiants. Le prologue possède sa progression séparée. Le carnet visuel présente les ressources et les 38 lieux; ses panoramas de revue ne constituent pas 38 missions supplémentaires.

## Sources graphiques et livraison

`assets/` conserve chaque PNG original. `art-source/` conserve prompts retrouvés, références, empreintes et limites par image. Le manifeste `src/art-manifest.json` distingue ressources actives, réemplois et études remplacées. Six études supplémentaires sont conservées à part dans `art-source/archived-studies/`, sans entrée runtime : pompe à fond opaque, première prise en main du minigun de Blain et première disposition de l’atlas de marche, variantes du personnel au sol et des blocs côtiers, première version trop fumante du feu côtier.

Le build produit des WebP sans perte dans `runtime-assets/`, sans remise à l’échelle. Il contrôle les pixels visibles et tout le canal alpha par comparaison au PNG. `ASSET_BUILD.json` décrit les fichiers livrés, leur taille et SHA256 ainsi que les comptes actifs, réemployés et archivés. Le chargement partiel d’une image conserve les comportements de secours; une liaison dépendant d’un support absent n’est pas rendue.

Le lot D historique est décrit dans [la couverture candidate.10](docs/FILM_INTEGRATION_COVERAGE_20261207D.md) et [son registre JSON](docs/FILM_INTEGRATION_COVERAGE_20261207D.json). L’audit courant trouve une route normale pour 184 images et réserve explicitement cinq originaux aux secours. Il ne prétend pas avoir joué toutes ces routes au navigateur. Les [résultats candidate.9](docs/FILM_COMPLETION_COVERAGE_20261207C.md) restent un reçu historique distinct.

**Repère historique candidate.8, conservé sans réattribution :** les nombres exacts, les correspondances aux 26 séquences et les manques de ce lot restent dans [son rapport de couverture](docs/SCENE_COVERAGE_CONTINUATION_20261207B.md). **27 concepts sur 246 restent sans ressource spécifique**. Les éclats de bois ont une image propre ; les dépôts de sang vert sont représentés dans la pose affaissée, sans effet de projection indépendant. Les deux atlas de frappe améliorent des actions déjà partiellement couvertes. Les rapports précédents restent des reçus historiques.

## Reproduction et contrôle

La validation courante et ses empreintes sont dans le [bilan candidate.11](docs/DELIVERY_FILM_CONTINUATION_20261207E.md#vérification) et le [dossier QA E](../qa/film-continuation-20261207E/README.md). Les preuves D restent dans leur dossier historique. Les tests moteur et packaging s’exécutent avec les dépendances verrouillées et un Chromium fonctionnel :

```sh
node dlc/predator-1987/v0.4.0/scripts/build.mjs
PREDATOR_CHROMIUM_PATH=/tmp/chromium node --test --test-concurrency=1 dlc/predator-1987/v0.4.0/tests/*.test.mjs tests/predator-1987-folder-packaging.test.mjs
```

Les deux scripts navigateur D utilisent des entrées réelles et conservent leurs captures, leurs sources et leur hash HTML. Les reçus précédents restent historiques et ne doivent pas être écrasés. En particulier, le script `report-film-coverage-20261207c.mjs` produit le format historique C ; il ne constitue pas le rapport D.

### Procédure et reçus historiques — candidate.8

Avec les dépendances verrouillées du projet installées et Python/Pillow :

```sh
python3 dlc/predator-1987/tools/build-film-art-manifest.py
node dlc/predator-1987/v0.4.0/scripts/build.mjs
node --test --test-concurrency=1 dlc/predator-1987/v0.4.0/tests/*.test.mjs tests/predator-1987-folder-packaging.test.mjs
node scripts/prepare-archive-dlc-runtime.mjs predator-1987
python3 dlc/predator-1987/tools/build-continuation-coverage-20261207B.py
```

Les contrôles historiques de candidate.8 sont dans `../qa/continuation-20261207B/`. Les **129 tests moteur et packaging** ont réussi, sans test ignoré, avec `PREDATOR_CHROMIUM_PATH=/tmp/chromium`. Le parcours navigateur vérifie neuf scénarios par de vraies entrées, dans le dossier autonome et le lecteur installé, avec les quatre poses de chaque frappe, la pause, les impacts, le contrepoids, les chapitres désarmés et une vue de 390 pixels. Le test de chargement puis de fin des chapitres H13/H14/H16 préserve leurs maîtrises existantes. Chaque reçu conserve le hash exact du HTML inspecté. Le script utilise `playwright-core` et un Chromium fonctionnel ; son rapport distingue environnement, actions réelles, erreurs et captures. Les cinq tests de packaging incluent décodage `file://`, empreintes, corruption d’une image et chemins invalides. Ces vérifications n’équivalent pas à un parcours intégral des 28 chapitres de campagne ou à un build de production de l’application principale.

Les trois anciens scripts de revue navigateur sont également conservés. Leur import utilise la dépendance verrouillée `playwright-core`, et leur dossier de sortie par défaut est unique sous `../qa/manual-rechecks/` pour préserver les captures historiques. Leurs anciens rapports ne sont pas réattribués à candidate.8.

## Sauvegardes et limites

La clé autonome reste `yautja.predator1987.v04`. La lecture reprend V0.3, V0.2 ou V0.1 si nécessaire sans écrire dans leurs anciennes clés. Le pont du Mausolée conserve un espace de sauvegarde par chasseur et les messages pause/reprise/retour. L’arrivée séparée et l’ajout de la dernière étape H01 ne déplacent pas les chapitres historiques.

**Quatre PNG sont des atlas de poses articulées**, définis durablement dans `src/art-sequences.json`. Le déplacement réel commande la marche et la nage ; une immobilisation arrête la marche et conserve la pose de nage à flot. Les deux frappes suivent une horloge d’action unique, sans boucle automatique ; la pause arrête cette horloge et les rendus répétés n’ajoutent aucun impact. Les autres PNG restent des poses fixes ou des décors. Le déplacement des éclats, une coupe entre deux états de soin ou un miroir horizontal n’ajoutent pas de poses dessinées. L’alternance des jambes du cycle de marche reste à affiner ; les mouvements des autres personnages et de nombreuses actions restent à produire. Le moteur de combat reste celui du DLC avec ses corrections ciblées.

**La fidélité artistique 1:1 n’est pas déclarée acquise.** Silhouettes, matériel et costumes sont guidés par les captures; parties cachées, sièges, intérieur complet, distances et certaines poses entières sont reconstruits. Chaque provenance indique ses inférences. Une vérification technique ne transforme pas un candidat en validation artistique humaine. Le registre de génération consigne les sorties bloquées sans inventer d’image ni masquer le besoin restant.

La garde, le ramper, la foulée, les frappes et le corps affaissé sont des reconstructions de jeu à partir de plans partiels. La flèche de H15:0 est un projectile visible, mais les gestes complets d’arc et de lance restent incomplets. Le lot D ajoute le flash initial sur référence ; les tubes détachés et une onde de choc indépendante restent ouverts faute de preuve suffisante. Les cinq refus de génération historiques sont conservés sans nouvelle tentative. Voir les [besoins restants E](docs/FILM_CONTINUATION_COVERAGE_20261207E.md), le [bilan historique candidate.8](docs/DELIVERY_CONTINUATION_20261207B.md) et le [registre de ses références](docs/VISUAL_REFERENCE_CONTINUATION_20261207B.md).

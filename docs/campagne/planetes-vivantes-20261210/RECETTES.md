# Recettes et preuves — planètes vivantes

## Recharge des outils Wolf au camp

Le [service de recharge](RECHARGE_AU_CAMP_V1.md) possède son test de domaine et son banc navigateur distincts. Les [preuves locales](camp-reload-v1/validation-20261211/README.md) rattachent **10 tests** et **111 contrôles navigateur** à leurs empreintes ; ces nombres ne sont pas ajoutés aux futures suites qui les incluent déjà.

```bash
node --max-old-space-size=1024 --experimental-strip-types --test --test-concurrency=1 \
  tests/planetary-camp-reload-v1.test.mjs

PLANETARY_CAMP_RELOAD_QA_OUT=outputs/planetary-camp-reload-v1/passage-01 \
node --max-old-space-size=768 scripts/qa-planetary-camp-reload-browser-v1.mjs
```

Utiliser un dossier neuf. La recette déclare son checkpoint initial : camp historique, outils Wolf équipés et partiellement consommés avant l'entrée. Elle fait ensuite marcher le personnage et utilise uniquement les commandes natives et l'interface réelle. Le parcours vérifie dépôt, recharges, outils pleins, surplus, refus avant écriture puis après écriture avant relecture, clavier, mobile, reprise et rechargement complet. Le test natif distinct joue réellement une utilisation avant et après recharge. La navigation complète de GameClient et l'extraction ne sont pas revendiquées par ce banc.

Les quatre PNG existants sous `public/assets/produced-arsenal/` et `public/assets/hunt-support-v1/`, pour `wolf-trace-syringe` et `wolf-cleaner`, doivent être présents. La CI planétaire les extrait désormais et exécute ce banc après les deux recettes historiques. Elle conserve ses sorties dans un artefact séparé, même en cas d'échec. Ne pas exécuter plusieurs navigateurs en concurrence sur un hôte limité.

## Dépôts régionaux de doses scellées

Le nouveau domaine et son raccord sont décrits dans [DEPOTS_REGIONAUX_V1.md](DEPOTS_REGIONAUX_V1.md). Utiliser un dossier neuf pour chaque passage navigateur ; le script refuse d’écraser un dossier de preuves déjà rempli.

```bash
node --max-old-space-size=768 --test --test-concurrency=1 \
  tests/planetary-camp-cargo-v1.test.mjs \
  tests/planetary-root-dispatch-v3.test.mjs

PLANETARY_CAMP_CARGO_QA_OUT=outputs/planetary-camp-cargo-v1/passage-01 \
node --max-old-space-size=768 scripts/qa-planetary-camp-cargo-browser-v1.mjs
```

Le premier groupe couvre les vrais réducteurs, le writer, la présence physique et une extraction native. Le navigateur utilise la sélection du chargement, la marche au camp, la pause, les transferts, le clavier, un écran de 320 px, les incidents de confirmation, la reprise et la revisite haute. Les préconditions de rang, de déblocage Wolf et de camp historique sont déclarées dans la fixture. Aucune position, santé, validation d’objectif ou quantité n’est injectée après le départ.

Le contrôle de perte de focus distingue le vrai événement `blur` de fenêtre et un `pagehide` synthétique de diagnostic. Leur préparation et leurs observations figurent dans le rapport. Le writer doit conserver exactement sa candidature en attente, sans checkpoint concurrent ni deuxième mouvement de dose. La réussite du navigateur isolé ne constitue pas un parcours complet de GameClient ou un build de production.

Le workflow planétaire exécute désormais ce banc après celui de faune et conserve les sorties sous `camp-cargo-v1`. Le typage, le build et l’admission du nouvel inventaire officiel restent des qualifications séparées, liées au SHA publié. Les preuves du lot sont dans `camp-cargo-v1/validation-20261211/`.

## Contrôles V3 et revalidations héritées

La [reprise du 11 décembre](v3/reprise-20261211/README.md) a produit **52 tests ciblés réussis dans huit suites, 56 contrôles navigateur réussis et un lint réussi sur 13 fichiers**. Les journaux bruts et le [rapport navigateur actuel](art-verification/v3/fauna-ui-reprise-20261211/report.json) sont distincts des preuves du 10 décembre. Les **47 tests locaux de la correction du checkout médical** sont détaillés dans leur [note CI séparée](v3/CI_REPRISE_20261211.md).

Le [bilan historique V3 du 10 décembre](v3/regressions/validation-summary-v3.json) conserve les 9 tests de domaine, 9 scénarios natifs, 7 tests de sprites et 5 tests de callbacks, ainsi que les revalidations de **83 natifs V1, 245 natifs V2 et 28 contrats**. Les neuf scénarios natifs de faune contiennent sept extractions physiques représentatives ; la traversée exhaustive des 240 voies appartient à la preuve V2. La configuration du workflow et les recettes ci-dessous ne sont pas des preuves d’exécution supplémentaires.

Exécuter les suites en série, depuis la racine du projet sous Node 24, et diriger les nouveaux rapports vers un dossier de sortie distinct des preuves publiées :

```bash
mkdir -p outputs/planetary-v3
node --max-old-space-size=1536 --experimental-strip-types --test --test-concurrency=1 \
  tests/planetary-fauna-v3.test.mjs \
  tests/planetary-fauna-sprites-v3.test.mjs \
  tests/planetary-root-dispatch-v3.test.mjs

YAUTJA_PLANETARY_NATIVE_REPORT=outputs/planetary-v3/native-fauna.json \
node --max-old-space-size=1536 --test --test-concurrency=1 \
  tests/planetary-native-fauna-v3.test.mjs

PLANETARY_FAUNA_UI_QA_OUT=outputs/planetary-v3/fauna-ui \
node --max-old-space-size=768 scripts/qa-planetary-fauna-browser-v3.mjs
```

Le navigateur est choisi par `PLANETARY_UI_QA_CHROMIUM`, puis `PLANETARY_QA_CHROMIUM_PATH`, puis `/tmp/chromium`, puis l’installation Chromium de Playwright. Les dépendances sont celles du projet : esbuild, playwright-core, React/ReactDOM et le graphe d’imports de l’application ; le contrôle des PNG utilise sharp. Les deux feuilles de faune et `public/game/planetary-v1/` doivent être présentes, ainsi que les ressources historiques de chasseur et de HUD demandées par le parcours. La reprise les a restaurées depuis les octets exacts de D ; le [manifeste](v3/reprise-20261211/resources-restored.json) permet de distinguer cette restauration des créations d’assets. Chromium demande ses bibliothèques système. Le banc compile l’interface en mode React production, ouvre deux contextes successifs et utilise le Canvas 2D logiciel ; il ne doit pas être lancé en concurrence avec les suites natives sur un hôte limité en mémoire.

L'attente de la halte lit maintenant son temps natif restant, avec 0,25 seconde d'alignement et un plafond mural de 60 secondes. Les conditions camp terminé et animal actif restent obligatoires ; une horloge reculant ou dépassant ce budget est un échec. Le diagnostic conserve les compteurs avant/après. Le [recontrôle du complément recharge](camp-reload-v1/validation-20261211/fauna-recheck/summary.json) a réussi les 56 contrôles avec ce chronométrage ; l'ancien échec CI sur le parent b281 reste conservé séparément.

Le workflow `.github/workflows/planetary-regressions-v2.yml` porte sur V1/V2/V3. Il exécute les suites `planetary-*.test.mjs` séquentiellement, puis ce banc navigateur, et conserve logs, JUnit, rapports et captures. Les jobs de typage et de production restent indépendants : S2 a passé ses deux jobs de typage/build ; la base D a ensuite passé ses étapes officielles d’inventaire, de typage/build et de recettes. Ces qualifications V2 ne s’étendent pas au candidat V3.

Le typage et le build V3 ont ensuite réussi sur GitHub, comme décrit dans la [validation distante](v3/VALIDATION_DISTANTE_20261211.md) et les [preuves après admission](v3/PROUVES_APRES_ADMISSION_20261211.md). Les tentatives locales gardent leurs résultats historiques : arrêt mémoire du 10 décembre (2 560 Mio, 38 secondes, sortie 134), puis `SIGKILL` (3 584 Mio, 56,53 secondes, sortie `-9`) avec log vide. Aucun diagnostic TypeScript ni cause certaine ne se déduit de ce dernier signal. Le lint ciblé local de 13 fichiers avait réussi. Les preuves et leurs limites restent dans la [note de reprise](v3/reprise-20261211/README.md). Ces succès distants V3 ne qualifient pas automatiquement le nouveau dépôt de camp.

## Recettes historiques V1 et V2 conservées

Les preuves V1 et V2 gardent leurs dates et empreintes. Une nouvelle exécution doit produire un nouveau rapport, sans remplacer une preuve historique. Pour le groupe initial V1 :

```bash
YAUTJA_PLANETARY_NATIVE_REPORT=outputs/planetary-v3/native-v1.json \
node --max-old-space-size=1536 --test --test-concurrency=1 \
  tests/planetary-catalogue-v1.test.mjs \
  tests/planetary-orbits-v1.test.mjs \
  tests/planetary-clock-checkpoint-v1.test.mjs \
  tests/planetary-clock-session-v1.test.mjs \
  tests/planetary-replacement-guards-v1.test.mjs \
  tests/planetary-routes-v1.test.mjs \
  tests/planetary-navigation-live-v1.test.mjs \
  tests/planetary-campaign-access-v1.test.mjs \
  tests/planetary-expeditions-v1.test.mjs \
  tests/planetary-persistence-v1.test.mjs \
  tests/planetary-art-v1.test.mjs \
  tests/planetary-native-scene-v1.test.mjs \
  tests/space-itineraries-v3.test.mjs \
  tests/galaxy-navigation.test.mjs \
  tests/galaxy-operational-radar-v4.test.mjs
```

Le banc navigateur V1 a produit ses **30 contrôles historiques** dans `art-verification/expedition-ui/`. Le banc V2 a produit ses **33 contrôles historiques** dans `art-verification/v2/expedition-ui/`. Leurs scripts sont respectivement `scripts/qa-planetary-expedition-browser-v1.mjs` et `scripts/qa-planetary-expedition-browser-v2.mjs`. Ces passages ne sont pas annoncés comme de nouveaux passages V3. Les deux utilisent les composants et le stockage réels dans une campagne distincte ; consulter leurs paramètres de sortie avant une réexécution pour préserver les preuves publiées.

La revalidation native V2 se lance séparément :

```bash
YAUTJA_PLANETARY_NATIVE_REPORT=outputs/planetary-v3/native-v2.json \
node --max-old-space-size=1536 --test --test-concurrency=1 \
  tests/planetary-native-regions-v2.test.mjs
```

`export-catalogue-v1.mjs` régénère les tables et le JSON depuis les données du jeu. Le rapport natif contient les empreintes des sources utilisées et les cas réellement parcourus. Le rapport artistique décrit la taille de fenêtre, les dimensions d’emploi et les captures inspectées.

## Carte et accès à une reconnaissance

Depuis une campagne de QA distincte, acquérir le vaisseau par le parcours du chantier, ouvrir le pont puis la carte. Vérifier le refus avec une coque uniquement débloquée, puis avec la mauvaise coque sélectionnée. Rejoindre Oseris, approcher Oseris-II et balayer son orbite. Le dossier doit maintenant autoriser le choix de voie. L’ouverture du dossier seul ne doit modifier ni l’inventaire ni les visites.

Répéter l’approche après un long temps actif contrôlé : le marqueur, le radar et le pilote automatique doivent suivre le même ID. La position ancienne doit refuser le départ. Masquer l’onglet puis revenir : aucun rattrapage du temps absent ne doit déplacer le corps.

## Terrain, sauvegarde et retour

Confirmer une voie et vérifier que le journal possède un run avant la descente. Préparer l’abri puis rejoindre l’indice. Pour la voie haute, utiliser la grimpe et maintenir le saut pour quitter le support ; un saut bref conserve la hauteur courte du contrôleur existant.

Mettre en pause, conserver la sortie, puis la rouvrir : même corps, voie, temps de départ, configuration de terrain, position et observations. Consommer de l’énergie avant un checkpoint et vérifier son maintien après reprise. Une identité de run étrangère ou des munitions invalides doivent refuser le décodage.

Après les deux scans, revenir à la balise et embarquer. Le rapport doit être reçu une fois et la sortie active doit disparaître seulement après confirmation de l’écriture. Les compteurs de missions historiques, l’honneur et les marques restent ceux de la campagne d’entrée.

## Faune V3 : observer, blesser et retrouver

1. Ouvrir une reconnaissance avec un départ V3 confirmé. Vérifier un seul individu dont l’identité est liée à la région ; sa voie basse et sa voie haute doivent désigner le même animal. Les 120 identités régionales réutilisent uniquement le Charognard interplanétaire et la Tique à spores voyageuse.
2. Avant la halte de surface ou le seuil intérieur, tenter un scan : l’animal encore inactif ne doit pas être enregistré. Accomplir ensuite réellement l’objectif préalable.
3. À portée, placer un obstacle solide entre le chasseur et l’animal vivant. La touche `V` ne doit pas inscrire une observation à travers cet obstacle. Revenir à vue, attendre la récupération et scanner : le relevé vivant consomme l’énergie réelle et conserve son instant natif. Un cadavre ou un animal trop haut ou trop éloigné ne satisfait pas cette observation.
4. Vérifier les deux orientations, les poses de déplacement et le contact au sol. Porter un coup natif sans tuer l’animal, constater la baisse de santé et la pose de blessure, puis suspendre avec un checkpoint confirmé.
5. Recharger complètement la page et reprendre. L’individu, l’espèce, le rapport de santé et l’observation doivent rester identiques. Un refus de confirmation ne doit jamais ouvrir une scène à partir d’un départ non enregistré.
6. Interrompre la sortie et confirmer son vrai rapport. Le carnet conserve la blessure et l’observation, sans créditer une extraction ni une cache. Repartir par l’autre voie et retrouver le même individu ; un animal tué dans un autre scénario doit rester mort.
7. Vérifier séparément une extraction avec relevés et navette, en évitant le combat si souhaité : observer ou combattre la faune n’est jamais un objectif imposé pour sortir.

Le banc automatique déclare sa préparation : rang Blooded initial, vrais réducteurs de vaisseau et de scan orbital, placements géométriques explicites du joueur et mur temporaire retiré avant le checkpoint. Il n’injecte ni santé de l’animal, ni observation, ni objectif, ni résultat. Les touches, dégâts, snapshots et écritures sont réels. Ce banc isolé ne certifie pas le parcours complet des menus GameClient.

Le nouveau passage du 11 décembre a réussi les **56 contrôles**, sans erreur JavaScript, sans ressource manquante et sans modification des sources pendant son exécution. Les dix captures ont été relues ; les vues `01-obstacle` montrent désormais le chasseur, le mur et l’animal. Les vues `04-reprise` montrent la pause et le rapport démontre les valeurs de santé restaurées. Les 138 chemins manquants et les captures de mur décalées appartiennent au passage historique du 10 décembre, conservé inchangé. Voir [Faune régionale V3](FAUNE_REGIONALE_V3.md) pour la préparation déclarée, les mesures et les empreintes.

## Refus d’écriture

Faire échouer la confirmation de lecture après une écriture réussie dans un stockage de test. Vérifier que la candidature conservée ne peut pas être remplacée par une horloge ou un autre résultat. Réessayer la même opération : si les octets sont déjà présents, les relire et les confirmer sans deuxième départ ni deuxième rapport. Si une autre session a écrit entre-temps, conserver le refus et ne pas écraser cette campagne.

Faire échouer un checkpoint pendant la scène : la physique et l’horloge doivent se suspendre. Reprendre, suspendre, abandonner, modifier le sac, programmer un leurre et donner un ordre restent bloqués tant que le checkpoint n’est pas confirmé ; le bouton de réessai visible en haut conserve cette même scène. Échap/Start/B ne doivent pas contourner le refus. Plusieurs images, une perte de focus et la fin du chargement des assets ne doivent pas modifier le candidat ni relancer l’écriture en boucle. Répéter avec le tout premier checkpoint : le briefing affiche le réessai et garde ses boutons de départ désactivés jusqu’à confirmation. Un échec du rapport garde le même rapport à l’écran.

## Import et changement de campagne

Importer explicitement une archive plus ancienne du même propriétaire uniquement après fermeture confirmée de la sortie et de ses écritures. L’horloge doit prendre le temps de l’archive, sans conserver l’ancien ancrage monotone. Changer de propriétaire doit réinitialiser tous les ancrages de session ; aucun checkpoint d’un propriétaire précédent ne doit être envoyé après le remplacement.

## Images

Examiner les 26 cadres à 160, 44 et 32 pixels sur le fond réel de la carte. Préserver les anneaux de Nacre, les détails distinctifs des continents et les anciens portraits. Provoquer une erreur de chargement : l’image historique ou le symbole du type doit rester disponible, sans erreur JavaScript. Les accessoires de terrain doivent charger l’atlas entier aux dimensions déclarées et respecter les contacts au sol définis par leurs pivots.

Pour la faune V3, charger les deux PNG originaux de 1536 × 192. Vérifier les six cellules de 256 × 192, leur pivot commun `(128, 185)`, le miroir natif et l’absence de changement d’échelle entre poses. Une identité inconnue ou une image invalide ne doit pas emprunter un sprite humain. Aucun nouveau PNG ou modèle n’est compté pour les 120 individus ni pour une variation de couleur.

Ces recettes décrivent le contrôle attendu. Leur présence dans ce document ne constitue pas un résultat d’exécution ; consulter les rapports et le suivi pour la couverture obtenue.

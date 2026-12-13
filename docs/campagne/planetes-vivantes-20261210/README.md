# Planètes vivantes — état qualifié du 11 décembre 2026

Ce lot reprend la demande « État des planètes » : étoffer les destinations, faire évoluer lentement leurs positions pendant le jeu, relier la carte à leurs conditions d’approche et développer de vraies reconnaissances locales.

Le registre courant contient **92 corps dans 18 systèmes et 7 secteurs**. Il distingue **48 planètes** — huit chasses historiques et quarante mondes de reconnaissance —, **20 lunes**, **13 stations**, **5 ceintures**, **4 géantes gazeuses** et **2 anomalies**. Ces nombres sont calculés dans le catalogue. Une palette, une saison, un effet ou une autre illumination ne crée pas de corps supplémentaire.

La suite V3 raccorde **deux espèces voyageuses existantes à 120 individus régionaux persistants**. Les 240 voies conservent le même animal entre les approches basse et haute de chaque région. Observation, blessure et mort appartiennent au véritable acteur natif et restent lisibles lors d’une revisite.

La **V4 conserve ces 120 animaux et ajoute dix contacts persistants sur huit sites de quatre mondes**, soit 130 identités régionales et un à trois acteurs par scène. Elle réutilise quatre profils V8 existants, sans nouveau PNG. Les sorties V1/V2/V3 engagées gardent leur contrat jusqu'à clôture ; les nouveaux départs des journaux clos utilisent V4. Les habitants neutres et Vardos III/VII ne reçoivent aucune incursion supplémentaire.

La reprise suivante raccorde les **dépôts régionaux de doses scellées** : chargement réellement débité à bord, six places par camp, dépôt et retrait depuis l’abri, reprise et stock partagé entre les deux voies. Les doses portées reviennent par extraction ; un abandon ou une défaite conserve uniquement les réserves laissées au camp. Ce raccord et sa qualification sont décrits dans [la fiche des dépôts](DEPOTS_REGIONAUX_V1.md).

La suite permet la **recharge des outils Wolf au camp** : une dose déposée rend une charge à l’outil correspondant réellement porté, après confirmation de la sauvegarde. Le panneau présente les charges et les motifs de refus ; la scène reprend son checkpoint en pause uniquement après ce service. Les ressources, les pannes de confirmation et les limites sont décrites dans [Recharge au camp V1](RECHARGE_AU_CAMP_V1.md).

La nouvelle **réserve de Medicomp** permet de laisser une charge réellement portée
au camp puis de la reprendre, y compris lors d’une visite par l’autre voie.
Elle partage les six places avec les doses Wolf. Le soin utilise ensuite la
commande, les phases et les interruptions déjà présentes dans le moteur. La
[fiche médicale](RESERVE_MEDICALE_V1.md) précise la migration du dépôt et la
dotation habituelle renouvelée à chaque nouveau départ ; le [suivi](SUIVI_IMPLEMENTATION.md)
identifie séparément les vérifications de cette tranche.

## Qualification V4 acquise — base du service médical

Le source correctif **[`d1224cc4a2b20de44df9972c663fe23a199b0552`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/d1224cc4a2b20de44df9972c663fe23a199b0552)** est publié et qualifié sur son propre checkout. Son parent `d0029e98` conserve ses échecs historiques ; la base recharge `26786298` n'est pas le source de cette validation V4.

| Contrôle sur d122 | Résultat acquis le 11 décembre 2026 |
| --- | --- |
| Régressions planétaires | **513 tests dans 28 suites**, tous réussis ; 513 cas JUnit concordants |
| Navigateur faune V3 | **56 contrôles**, 10 captures |
| Navigateur cargo régional | **106 contrôles**, 9 captures |
| Navigateur recharge Wolf | **111 contrôles**, 7 captures |
| Navigateur rencontres V4 | **110 contrôles**, **4 cas et 19 PNG** |
| TypeScript global et vraie production Next | **PASS**, avec smoke HTTP, dans le job raccords indiqué ci-dessous |

Le [run planétaire 48798758118, job 150030802477](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48798758118/job/150030802477) a entièrement réussi. Le [job raccords 150030799432 du run 48798757627](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48798757627/job/150030799432) a réussi le typage de toute l'application, la construction Next de production, le smoke HTTP et ses parcours GameClient propres. Ces parcours ne transforment pas le banc V4 isolé en exploration exhaustive des menus ou de la campagne.

La V4 ne signale aucune erreur JavaScript, console, ressource manquante ou crash ; ses quatre cas partagent 889 empreintes sources stables. Les **cinq vues d'observation montrent les acteurs**. Les **cinq vues de blessure sont masquées par la pause** : la santé réelle et la frame de blessure sont établies par les contrôles natifs et `drawImage`, pas par ces cinq PNG. Les quatre carnets mobiles et la vue du dépôt sont lisibles. Le cargo historique conserve **un 404 console générique sans URL**, non attribué ; aucun « zéro console » global n'est revendiqué.

Les **240 compositions de voie** contrôlées par le domaine ne constituent pas 240 parcours V4 joués. Les préparations de campagne et les placements géométriques du banc restent déclarés ; ses retours sont des abandons, tandis que les extractions physiques sont testées séparément par le moteur natif. Aucune approbation artistique humaine ni fidélité **1:1** n'est attribuée.

L'[admission documentaire séparée](../../qa/current-integration-20261208/README.md), parent de ces notes, conserve le candidat exact `f739700652af448b152dece71ab013bcd3fee52a65495f3e4c8e3c5d18563514` et les preuves CI. Le contrôle officiel `--check` a ensuite réussi sur la tête documentaire `52666602`, dans le [run raccords 48811746162](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48811746162), avec les runs [capsules 48811745771](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48811745771) et [intérieur 48811747458](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48811747458) également réussis. Ces succès qualifient cette base antérieure, pas automatiquement le nouveau service médical. La [PR #322](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/322) reste **en brouillon, sans fusion ni déploiement**.

## Lire le chantier

La [fiche des rencontres régionales V4](RENCONTRES_REGIONALES_V4.md) décrit les sites, les identités, les migrations et la portée des preuves acquises. Le [correctif de qualification](CORRECTION_CI_V4_20261211.md) conserve le diagnostic d002, les types affinés et la réponse favicon du harnais. Les essais locaux et les anciennes bases restent des historiques datés dans le [suivi](SUIVI_IMPLEMENTATION.md).

| Document | Usage |
| --- | --- |
| [Bible planétaire](BIBLE_PLANETES_VIVANTES.md) | Conception complète, temps, terrain, écologie, civilisation, retours et ambitions de développement |
| [Catalogue et identités](CATALOGUE_ET_IDENTITES.md) | Les 92 corps, leurs parents, systèmes, secteurs, rôles, terrains et visuels |
| [Catalogue JSON](catalogue-planetaire-v1.json) | Export reproductible des données réellement consommées |
| [Régions et camps V2](REGIONS_ET_CAMPS_V2.md) | Les trois régions par monde, leurs accès et la logistique du camp |
| [Catalogue régional JSON](catalogue-regions-v2.json) | Les 120 régions et les géométries de leurs 240 voies |
| [Faune régionale V3](FAUNE_REGIONALE_V3.md) | Deux espèces, individus stables, scans vivants, combat, persistance et preuve du rendu |
| [Rencontres régionales V4](RENCONTRES_REGIONALES_V4.md) | Contacts ordonnés, sites hostiles, migrations et qualification distante acquise sur d122 |
| [Dépôts régionaux V1](DEPOTS_REGIONAUX_V1.md) | Doses possédées, chargement, accès physique, transferts confirmés et retour à bord |
| [Recharge au camp V1](RECHARGE_AU_CAMP_V1.md) | Consommation d’une dose régionale, charge native, capacité, confirmation et reprise de la scène |
| [Réserve médicale V1](RESERVE_MEDICALE_V1.md) | Dépôt et reprise de charges Medicomp portées, six places partagées et soin natif |
| [Reprise locale du 11 décembre](v3/reprise-20261211/README.md) | Journaux locaux, ressources restaurées et limites historiques |
| [Validation distante du 11 décembre](v3/VALIDATION_DISTANTE_20261211.md) | Source V3 publiée, typage, build Next, inventaire officiel et contrôles suivants |
| [Preuves après admission](v3/PROUVES_APRES_ADMISSION_20261211.md) | Build Next, capsules et parcours Wolf/arrivée requalifié sur la fixture corrigée |
| [Suivi d’implémentation](SUIVI_IMPLEMENTATION.md) | Ce qui est raccordé, ce qui a été exécuté et les limites restantes |
| [Recettes et preuves](RECETTES.md) | Commandes de tests et parcours de vérification |
| [Images et sprites](ART_ET_SPRITES.md) | Atlas, cadres, pivots, sources, fallback et revue à l’échelle réelle |
| [Provenance](origine-et-canon/PROVENANCE.md) | Créations originales, conservation des identités et limites de fidélité |

## Parcours en campagne

1. Utiliser un vaisseau réellement obtenu au chantier et disponible en vol. La sélection d’une coque dans la flotte ne constitue pas un reçu d’acquisition.
2. Rejoindre le système par les routes existantes. Neuf liaisons supplémentaires relient les six systèmes ajoutés ; les quinze routes historiques conservent leurs coûts et distances minimales.
3. Dans la carte du système, approcher le corps à sa position présente et effectuer son balayage. Le dossier donne les trois régions, leurs conditions d’accès, les relevés, camps et kits disponibles.
4. Choisir une région ouverte, sa voie basse ou haute, une arrivée, éventuellement un kit et des doses possédées à transporter. Le départ et le débit du chargement sont enregistrés avant l’ouverture de la scène. Les quarante mondes utilisent douze familles de terrain et quatre accessoires de reconnaissance.
5. Se rendre à l’insertion, reconnaître ou installer l’abri, scanner l’indice et le repère, récupérer la cache encore présente, revenir à la balise puis embarquer. La voie haute demande une véritable grimpe. Les intérieurs exigent l’entrée et le retour par le même porche, avant la navette extérieure.
6. Après la halte ou le franchissement du seuil, observer à vue les contacts actifs avec le scan, les contourner ou les affronter. Leur observation et leur combat restent facultatifs pour le relevé et l’extraction. Un obstacle bloque l’observation ; un acteur mort ne fournit pas de nouvelle observation.
7. La pause permet de suspendre et reprendre la même sortie, avec position, état physique, blessures des contacts, observations et cargo. Près de l’abri d’un camp établi et vérifié, elle donne accès à son dépôt de traçage, de dissolvant et de Medicomp. Une dose Wolf déposée peut recharger l’outil correspondant porté ; une charge médicale peut quitter ou rejoindre le Medicomp dans sa capacité actuelle. Le transfert, la recharge et le rapport restent présents jusqu’à confirmation de leur enregistrement.
8. Un retour réussi ouvre la région suivante et crédite une seule fois la cache de cette région. Un camp établi permet une arrivée plus proche lors des revisites ; les deux voies partagent ses réserves, ses installations et les mêmes individus locaux. Un retrait peut conserver une observation et une blessure sans valider l’extraction.

Ces reconnaissances remplissent leur propre carnet. Leurs missions adaptatrices ne versent pas les récompenses des huit chasses historiques. Les relais annexes ajoutés à la carte n’obtiennent pas automatiquement un intérieur ni une boutique ; les six ports opérationnels historiques restent identifiés par leurs protocoles existants.

## Temps partagé

L’horloge mémorise uniquement le temps de jeu actif de la campagne. Les périodes stellaires vont de 12 à 72 heures actives ; les satellites suivent leur parent avec leurs propres périodes. Les jours locaux et les saisons ont des paramètres de jeu déclarés. La fermeture du navigateur, la perte de focus, la pause et une longue interruption entre deux images ne produisent aucun rattrapage hors ligne.

Carte, anneaux, pilote automatique, radar, balayage, reconnaissance de station, amarrage et accès au sol lisent la même projection. Un rapport de station conserve son instant d’observation afin de rester valide après le déplacement de la station. Les conditions de surface sont figées au départ d’une reconnaissance pour garantir une reprise identique ; une nouvelle visite peut proposer un autre éclairage, un autre vent et une autre phase de danger.

## Portée intégrée et historique des qualifications — 10 et 11 décembre 2026

Le code raccorde le catalogue, les orbites, les routes et les reconnaissances au jeu existant. La suite V2 porte le terrain à **120 régions paramétrées et 240 voies**, dont **40 intérieurs**. La V3 réutilise les planches du Charognard interplanétaire et de la Tique à spores voyageuse, sans nouveau PNG, sans transplantation d’espèce endémique et sans multiplier les identités visuelles par couleur.

Les paragraphes suivants conservent les résultats de leurs anciennes sources. Ils ne s’additionnent pas aux 513 tests de d122 ci-dessus.

La [reprise V3 du 11 décembre](v3/reprise-20261211/README.md) a produit **52 tests ciblés réussis, 56 contrôles navigateur réussis et un lint réussi sur 13 fichiers**. Le navigateur ne signale **aucune erreur JavaScript, aucune ressource manquante et aucune modification des sources pendant son passage**. Ses dix captures ont été relues : les vues de mur montrent désormais le chasseur, l’obstacle et l’animal. Les 136 images restaurées sont les octets exacts de la base publiée D ; aucune image de production n’a été créée ou retouchée pour cette reprise.

Les neuf scénarios natifs V3 comprennent sept extractions physiques représentatives ; ils ne constituent pas 240 traversées avec la faune. Le [bilan historique du 10 décembre](v3/regressions/validation-summary-v3.json) conserve les revalidations de **83 tests natifs V1, 245 tests natifs V2 et 28 contrôles de contrats**. Son ancien rapport navigateur, avec 138 ressources manquantes, reste inchangé et distinct du nouveau passage. La correction du checkout de la CI médicale est documentée séparément, avec **47 tests locaux réussis** dans la [note CI](v3/CI_REPRISE_20261211.md).

Les qualifications restent attachées à leurs sources. V1 `b07e940` a passé typage et build ; le premier source V2 `ea096803` conserve son échec historique. Le source corrigé S2 `70d8f6f5` a ensuite passé le typage complet et le build. La base **D `d390d16e99d6abdd9d750ed6e2830df5ee2c6b22`** a également passé ses jobs officiels d’inventaire, de typage/build et de recettes, dont les étapes ont été relues. Ces succès V2 ne qualifient pas le source V3.

**Le typage complet V3 et le build de production Next avaient ensuite réussi sur GitHub.** Le [bilan distant du 11 décembre](v3/VALIDATION_DISTANTE_20261211.md) rattache les 451 tests planétaires, les 56 contrôles navigateur et les parcours médicaux à la source publiée `8b231da0`. L’admission documentaire `e50e7439` a ensuite passé le contrôle officiel d’inventaire, le typage/lint, les régressions, le vrai build Next et la recette navigateur du [job capsules 149646022690](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48685204524/job/149646022690).

Les tentatives locales du 10 et du 11 décembre gardent leurs résultats historiques : arrêt mémoire, puis `SIGKILL` sans diagnostic après 56,53 secondes avec un heap de 3 584 Mio. Le succès distant ultérieur ne réécrit pas ces rapports. Le banc faune utilise les vrais composants dans une campagne de contrôle isolée ; il ne certifie pas tout le parcours GameClient, tous les équipements ou une validation artistique humaine. La source V3 et son admission sont publiées ; aucune fusion ni aucun déploiement n’est attesté.

Le contrôle Wolf/arrivée avait révélé une image planétaire existante omise par sa liste de ressources. Le correctif `71c55f15` ajoute uniquement `planetary-new-worlds-a-v1.png` à la fixture, qui passe de 390 à 391 chemins. Le [nouveau passage distant](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48688656435/job/149658046979) réussit sur ce commit public : **522 tests et 32 contrôles navigateur**, aucune exception, aucune ressource manquante et checkout propre. Il vérifie le vrai GameClient via Vite, notamment la reprise de la descente après rechargement et un seul transfert vers la chasse. Ses [preuves](v3/PROUVES_APRES_ADMISSION_20261211.md) distinguent cette réussite, le build Next séparé et la tentative locale arrêtée par un plantage de Chromium.

La recharge au camp possède ses [preuves locales distinctes](camp-reload-v1/validation-20261211/README.md) : **10 tests de domaine** avec réutilisation native de la charge, et **111 contrôles navigateur** couvrant les deux pannes de confirmation, les capacités, le mobile et la reprise. Ces contrôles locaux utilisaient un hôte de campagne isolé. Leurs nouveaux passages sur d122 et la qualification TypeScript/Next sont identifiés dans l'état courant ci-dessus ; l'admission d'inventaire reste séparée.

## Suite de production encore ouverte

Les villes, populations, réserves, quêtes longues, complexes souterrains à plusieurs étages, montures, économies locales et conséquences de guerre décrits dans la bible forment la suite de production. Les camps proposent l’insertion, la reconnaissance, le dépôt de doses scellées, la recharge confirmée des outils Wolf et la réserve de Medicomp portée. Les objets libres, les trophées, les réparations, un personnel soignant, une économie médicale finie et le commerce local restent à raccorder à ces régions.

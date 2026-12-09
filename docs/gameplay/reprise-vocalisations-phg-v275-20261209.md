# Reprise des vocalisations et arsenal Predator PHG — V275

Travail du 9 décembre 2026, repris sur le commit publié `290284a2580baf1058cb027208977b5da9cd9639` de la PR #291. Cette base contient le raccord de jeu V274 issu de la PR #267. Le présent lot prolonge ce travail par des dispositifs physiques, leur programmation sonore, les comportements manquants de l'arsenal Predator de PHG et une optimisation du rendu The Isles.

## Utilisation en chasse

Équiper **Leurre audio** ou **Piège de chasse**, puis ouvrir **Pause → Programmer les pièges**. Le raccourci « Programmer les pièges » des commandes d'équipement ouvre le même menu. Les deux équipements possèdent des réglages indépendants.

1. Choisir la voix mémorisée : cliquetis, rugissement ou capture Congo déjà acquise. Les captures non acquises restent verrouillées.
2. Choisir le déclenchement : proximité d'une proie, fin de l'armement, ou appels répétés espacés.
3. Choisir le déploiement : lancer, poser au sol, ou fixer au corps pour le leurre sonore.
4. Reprendre et utiliser la commande habituelle de l'emplacement d'équipement. Le lancer suit le point visé ; une pose exige un appui proche et accessible.

Le dispositif emporte une copie du programme. Une modification ultérieure concerne les prochains déploiements. Le mode « appels répétés » permet d'attirer une patrouille avant son approche ; le piège de capture conserve une seule prise, même si un appel était déjà en cours.

La fixation au corps exige une carcasse réelle de la chasse, accessible à moins de 88 unités, de son côté des obstacles. Une proie protégée, une prise appartenant à un compagnon, une carcasse portée ou un corps déjà équipé sont refusés. Aucun coût n'est débité pour un placement refusé. Un corps déplacé emporte son émetteur ; sa disparition retire le dispositif et arrête son canal.

## Comportements physiques et sonores

- Vol en arc, collision balayée, chute vers un support réel et armement silencieux. Les dispositifs ne restent pas suspendus à mi-hauteur après une collision latérale.
- Déclenchement soumis à la portée, à la présence d'une proie vivante et aux obstacles. Les compagnons ne figurent pas dans les cibles hostiles.
- Bruit destiné à l'IA et lecture audible émis à la position du dispositif. La lecture ne déclenche ni vocalisation ni animation de la face du joueur.
- Canaux sur le bus audio de la campagne, avec distance, panoramique et atténuation par les obstacles. Pause, décès, page masquée, suppression et démontage arrêtent les lectures.
- Identité du son, numéros d'impulsion, positions et horloges conservés dans le checkpoint. La file transitoire des lectures n'est jamais sérialisée. Les identifiants en double et les horloges situées après celle de la chasse sont refusés.
- Une reprise pendant la chute après un appel reste valide : le numéro d'impulsion est conservé, les durées continuent à diminuer et aucun extrait passé n'est rejoué.
- Douze dispositifs physiques maximum. La durée d'attente et les distances sont des réglages de La Longue Chasse, pas des valeurs canoniques attribuées à PHG.

Les trois MP3 Congo sont des copies exactes des enregistrements déjà présents dans le jeu. Leur disponibilité est dérivée du journal validé du contrat `T-CT-07A`. Les préréglages Yautja utilisent le système vocal natif. Le test navigateur a observé le rugissement sous sa synthèse de secours et les voix Congo sous forme d'enregistrements.

Le provider `HuntFieldAudioProviderV275` permet aux hôtes de chasse imbriqués dans la campagne d'utiliser ces mêmes services : chasse principale, Réserve, Badlands, abordage et opérations de clans. Chaque HuntCanvas reste propriétaire de ses canaux. Le transport réseau de The Isles est distinct et n'est pas modifié par ce provider.

## Deux équipements corrigés pendant l'audit

**Détecteur de mouvement.** Le capteur est désormais lancé, entre dans sa phase d'armement puis observe depuis sa propre position. Une impulsion ne relève que des proies vivantes en mouvement dans un champ dégagé. Le biomask affiche une position échantillonnée pendant deux secondes. Ce relevé n'accorde pas l'analyse permanente ni ses bénéfices d'honneur.

**Net Gun.** La commande crée un projectile physique à portée limitée. Le premier obstacle ou la première cible l'intercepte. Un tir manqué ne crée aucun filet à distance. Le maillage apparaît en vol puis sur la victime, interrompt ses attaques et persiste avec sa durée lors d'une reprise. Les cibles Apex résistent davantage.

## Arsenal PHG

L'inventaire détaillé couvre vingt armes et huit catégories d'équipements Predator ; certaines variantes partagent leur famille. Les armes Fireteam sont hors de ce périmètre. Voir [l'audit et les contrats de combat](phg-arsenal-v275.md).

Les corrections principales portent sur les chargeurs et tirs immédiats du canon portatif et de l'Œil de Râ, le Trident lançable et récupérable en un exemplaire, le Crossbolt guidé, la traction du fouet-chaîne Oni depuis son boîtier de poignet, les séquences Alpha Sickle/Elder Sword, les combos lourds, la fente des doubles épées Exalted, l'appui au sol requis par Jotun et les brûlures du Wrist Launcher et de l'épée de Father.

Cinq nouveaux modèles ont une identité sélectionnable et un PNG distinct : Alpha Sickle, Elder Sword, Crossbolt PHG, Wrist Launcher et chaîne Oni repliée. Leurs cinq aperçus WebP, palettes de référence et pigments étendus sont également raccordés. Le registre de combat dérivé contient désormais 231 armes. La correction conserve à l'identique les 250 aperçus historiques et les 237 palettes précédentes ; les preuves de préservation figurent dans `checks/ci-assets-correction.json`. Le builder intègre une source additive vérifiée ; les pivots, attaches et bouches de tir appartiennent au catalogue. Voir [provenance et calage des cinq modèles](phg-art-v275-20261209.md).

## Reprise The Isles

Le rendu évite de transférer une texture d'optiques lumineuses lorsque le shader ne peut pas l'utiliser. Le retour en camouflage avec vision normale recharge la texture de l'image courante. Sur la recette WebGL ciblée, douze comparaisons RGBA sont identiques ; les transferts optiques passent de 22 à 10 et les transferts corporels restent à 24.

Cette preuve emploie des motifs Canvas déclarés pour contrôler les ressources graphiques. Elle n'est ni une mesure de FPS, ni une validation artistique du personnage. Les deux contrôles de fraîcheur réseau V274 des voix et flashs restent ouverts. Voir [la preuve Three/WebGL et ses limites](isles-optics-upload-v275-20261209.md).

## Validation et limites

Les tests de simulation, de contact, de sauvegarde et de mécanique de combat utilisent les modules réels. Les scénarios natifs appellent les fonctions de HuntCanvas et les fabriques de mission ; ils ne se limitent pas à la présence de chaînes de caractères.

La passe fonctionnelle archivée avec le premier commit a réussi **302 tests sur 302 dans 27 fichiers**, sans échec, annulation ni test ignoré. Les empreintes des sources sont restées identiques pendant l'exécution. La commande exacte, les empreintes et le journal natif sont conservés dans `checks/tests.json` et `checks/tests.log`. Les décomptes par domaine ci-dessous sont inclus dans cette passe ; ils ne s'ajoutent pas aux 302 tests.

Après correction des dérivés d'assets, une passe élargie a confirmé les mêmes 302 tests fonctionnels et huit autres contrôles. Trois contrôles historiques ont échoué localement faute de leurs entrées dans le checkout partiel (reçus accessoires/support et anciens PNG). Le journal et la classification exacte restent conservés dans `checks/extended-local-tests.json` ; ces résultats ne sont pas transformés en succès. Les workflows GitHub avec les entrées complètes vérifient ces trois périmètres.

- `node scripts/test-phg-mimicry-v275.mjs` : 62 tests ciblés, dont douze scénarios natifs.
- Les neuf suites d'arsenal documentées dans l'audit : 117 tests ; vingt-neuf contrôles supplémentaires de visée et de poignet.
- Les cinq suites de continuité The Isles : 59 tests.
- La recette montée de HuntCanvas : six parcours d'interface, de commandes et d'audio ; écran mobile de 390 px sans débordement horizontal.
- Le catalogue et le provider disposent de leurs propres vérifications, y compris un montage React réel et dix calages d'armes sous Chromium.

Les rapports consolidés sont conservés dans `production/phg-mimicry-arsenal-20261209/`. La vérification TypeScript finale a réussi : **17 modules contrôlés en syntaxe et en sémantique avec `strict: true`, zéro diagnostic et aucune cible incomplète**. GameClient est contrôlé en syntaxe uniquement et son provider possède une recette séparée. Le contrôle utilise des checkpoints liés aux empreintes des sources pour reprendre les groupes interrompus par la limite mémoire. Une compilation globale de l'ensemble du dépôt n'est pas revendiquée.

Les cinq illustrations restent `generated-unvalidated` et `not-certified-1-to-1`. Les références Elder et Wrist Launcher sont partielles ; la chaîne déployée Oni est un effet de simulation, sans nouveau sprite d'animation certifié. La recette de pause a utilisé les assets natifs présents et les vrais fichiers audio, avec 115 assets secondaires absents dans le checkout local. Elle valide l'interface et les comportements observés, sans certifier tous les décors ou toutes les variantes du personnage.

Le choix préalable d'une capture dans un piège et la pose sur cadavre sont des adaptations demandées pour La Longue Chasse. L'entretien avec l'équipe son de *Predators* documente la fonction d'appât de la voix de Cuchillo ; il n'établit pas l'existence d'un menu PHG identique. Les sources primaires sont référencées dans l'audit de l'arsenal.

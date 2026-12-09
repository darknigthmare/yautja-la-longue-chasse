# SPACE-13 — Carte spatiale tactique : radar orbital et échelle cohérente

**Yautja — La Longue Chasse · PR #269 · suite de « Améliorer carte spatiale 2 ».**

État : code et tests sur la branche, pas de fusion ni publication. Le résultat des tests/CI doit être constaté sur un commit réellement exécuté.

## Contenu développé

La carte contenait déjà les routes interstellaires V159, les sites de chasse V4/V5, les stations accostables V6, les signaux V175 et les contacts mobiles V3. Ces informations restaient dispersées entre plusieurs panneaux. SPACE-13 les rend visibles dans un radar opérationnel relié à la carte jouable.

Le nouveau registre **galaxyOperationalRadarV4.ts** ne crée aucune planète, proie, station, équipage, événement ou butin. Ses coordonnées proviennent exclusivement du registre de corps stellaires, des positions des étapes de signaux déjà écrites et des vrais sites rattachés à ces corps.

### Catégories et accès

- **Chasses physiques** : terrain 2D et abordages réellement définis dans les contrats existants, menace et type affichés.
- **Archives de biomask** : simulations de morphologie et crânes ; aucune victime historique du film n'est ressuscitée.
- **Ports réels** : six stations avec nombre de salles, statut du relevé 0–3 et époque requise. L'approche ne crée pas de droit de dockage.
- **Réserve** : mondes du système Kaail explicitement enregistré comme réserve. Les autres mondes restent dans leur atlas sans coordonnées inventées.
- **Présence armée** : corps ayant déjà des populations, dangers ou signaux militaires documentés ; ne prétend pas ajouter tous les mondes ClanWars V96 à la carte galactique.
- **Signaux et anomalies** : véritables points de lecture orbitale ; aucun Engineer supposé confirmé sans preuve.

Le panneau **GalaxyOperationalRadarV4.tsx** permet de filtrer, rechercher et tracer une approche depuis la vue système. Seul l'autopilote préexistant est appelé ; les vrais propriétaires des scans, stations, chasses, voyages et récompenses continuent d'appliquer les règles de portée, de chronologie, de possession du navire et de progression. Aucune action de carte n'accorde gratuitement un accès, un trophée ou une coque.

### Tailles des vaisseaux

Le module **galaxyShipScaleV4.ts** lit le rôle de catalogue : capsules et chasseurs petits, scouts intermédiaires, transports et Clan Ships plus grands. Le calcul se base sur le zoom du joueur, le niveau de la carte et la largeur réelle du viewport. Les symboles sont bornés entre 17–75 px pour la coque personnelle et 17–61 px pour un contact, avec un plafond mobile inférieur. **Ce sont des tailles symboliques de cartographie, pas des dimensions astronomiques ou des sprites de films validés 1:1.**

Les anciennes poses 2D orthographiques, la physique de vol, les hitboxes et la portée d'interaction ne changent pas. Les nœuds de vrais ports, réserves et zones armées reçoivent une distinction de contour discrète, sans cacher la planète.

### Époques

Le radar utilise seulement l'année réellement confirmée de la campagne, jamais l'horloge du PC ni un filtre d'affichage. Les stations humaines restent verrouillées hors de leur époque ; les vaisseaux Engineer restent de rares signatures non confirmées dans le système de trafic V2/V3, sans apparition garantie ou coque canonique inventée.

## QA déposée

- **tests/galaxy-operational-radar-v4.test.mjs** : vrais corps/systèmes, contrat physique vs archive, six ports, année compatible ou non, réserve Kaail, signaux, zéro coordonnée de ClanWars créée.
- **tests/galaxy-ship-scale-v4.test.mjs** : toutes les coques du catalogue à différents zooms et formats, ordre de taille capsules/scouts/mothership, liaison à la vraie vue de dessus du vaisseau et aux contacts.
- **npm run test:space-map:v4** : tests ci-dessus et régressions balayage, atlas et chasses déjà présentes.
- **.github/workflows/space-map-v4.yml** : job GitHub Actions ciblé pour tests Node, génération de types Next, TypeScript et lint des nouveaux éléments.

Les tests ne sont pas déclarés réussis avant la lecture d'un job CI terminé sur le commit testé. Les modifications concurrentes peuvent entraîner des annulations/rejouements. La limite de build Vercel n'est pas une preuve de défaut du code.

## Priorités encore ouvertes

1. **Flottes spatiales entièrement autonomes** : IA de groupe, patrouilles complexes, escortes, tirs, dégâts de coque, poursuites et retraite. Les contacts d'ambiance V3 restent des observations, pas des abordages sur clic.
2. **Abordages humains/USCM de la bonne époque** : véritables équipages et intérieurs propres aux films, sprites UHD et animations ; un marqueur radar ne vaut pas mission déjà produite.
3. **Engineer extrêmement rares** : sources précises, silhouettes documentées et rencontre physique contrôlée avant d'ajouter un Juggernaut réel.
4. **Réserves et ClanWars** : raccord explicite des mondes procéduraux V96 aux vrais corps stellaires, seulement lorsque la géographie et le lore sont réellement établis.
5. **Proies des crânes et missions de chasse** : corps modulaires complets originaux pour les espèces anonymes, ecology/IA et trophées physiques validés, art source 1:1 pour les espèces identifiées.
6. **Stations et coques officielles** : véritables intérieurs 2D/2,5D et assets séparés par film, pas des décors génériques rebaptisés.
7. **Recette visuelle et manette** : radar, filtres, zoom, approche, station, chasse à 390×844, 1440×900, 16:9 et ultrawide.

**Règle de livraison :** un dossier ou un test écrit ne prouve ni un build validé ni la fidélité artistique 1:1.

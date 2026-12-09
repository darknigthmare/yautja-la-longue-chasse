# SPACE-02 — La Longue Chasse : atlas vivant, trafic, échelle et théâtres interstellaires

**PR #269 — tranche de code V2 et feuille de route, sans fusion ni publication.** Inspiration de lisibilité, balayage et exploration de Mass Effect 2/3, mais architecture, visuels, chronologie et logique d'honneur propres à Yautja.

## 1. Audit et réel contenu du code V2

| Domaine | Intégration dans la PR | Limite |
| --- | --- | --- |
| Échelle | Coque top-down réduite de 70–116 px à 35–58 px, stage plus grand ; zoom 1–1,75 centré sur le vaisseau, vue générale ; positions d'orbites et de nœuds conservées | Contrôle mobile/PC/manette à confirmer |
| Navires Yautja | Trafic déterministe par système, classes du catalogue réel : chasseurs, grande coque de Clan Ship occasionnelle, échos renégats, approche au pilote automatique et lecture optique de proximité | Les navires ambiants ne sont **pas** des IA de flotte, de propriété ou d'abordage |
| Contact d'abordage réel | Vrais contacts V159/V1 en attente, bouton « Aborder / Défendre » appelle directement le moteur ShipBoardingV1. Pas de nouveau combat fictif, résultat non sauvegardé gardé contre une reprise | Aucun nouvel équipage humain créé |
| ClanWars | **30 planètes** WAR_PLANETS_V96 dans un atlas stratégique avec recherche, pagination et ouverture du véritable ClanWarPanelV85 | Pas de position astronomique inventée ; orbites et routes à créer après source vérifiée |
| Réserves | **10 expéditions** : 4 anciennes V66/V104/V107/V108, 2 V109, 4 Grand Hunt ; ouverture du dossier qui possède réellement sauvegarde, mode et droits | Pas d'écrasement de checkpoint par une simple consultation |
| Stations | **6 stations** existantes du galaxyRegistry localisables dans leurs systèmes, avec vrais dossiers et descriptions | Intérieurs, accostage, marchands et combat supplémentaires non créés |
| Chronologie | Observations civiles humaines possibles uniquement pendant une époque confirmée 2090–2385 ; USCM 2170–2204 ; signature ancienne Engineer entre 2093 et 2104, 1/64 par système et campagne | Bornes techniques **proposées**, non un calendrier officiel ; aucun contact humain/Engineer sans époque réelle |
| Sauvegarde | Reste sur V159, V175 et les propriétaires des modes ; identifiants de registre et contraintes du vaisseau préservés | Pas de flotte persistante ni de nouvelle économie |
| Art | Réemploi des masters top-down natifs du shipCatalogue ; symboles neutres pour coques humaines/Engineer sans master validé | Aucune nouvelle fidélité visuelle 1:1 certifiée |

**Fichiers** : systems/interstellarTrafficV2.ts ; InterstellarAtlasV2.tsx et .module.css ; GalaxyMapPanel.tsx ; GalaxyStrategicV1.module.css ; GameClient.tsx ; tests/interstellar-atlas-v2.test.mjs. Aucune apparition d'une coque historique unique ne doit être décidée par un tirage aléatoire : les noms de patrouille sont génériques et originaux.

### Contrat de chronologie

La date du PC n'est jamais la date du jeu. Sans voyage Warp actif et daté, une carte classique ne peut pas faire apparaître arbitrairement l'USCM ou Engineer. La branche Tantalus 2204 est la seule période future explicite réutilisée par GameClient dans cette tranche ; les années 2093, 2104, 2179 restent dans l'archive tant qu'une quête jouable n'autorise pas leur matérialisation.

- **2093** : Prometheus/LV-223, Engineer et traces biologiques ; ne jamais déclarer une planète fictive lieu de présence canonique.
- **2104** : Covenant, navigation humaine civile et Engineer possibles selon la mission, mais pas de patrouilles USCM tardives artificielles.
- **2122** : Nostromo, transport commercial ; pas d'USS Sulaco d'une autre époque.
- **2179** : époque de Aliens, USCM et la classe Conestoga sont adaptées ; l'USS Sulaco est une identité unique, pas un modèle commun de spawn.
- **2204** : Tantalus Reach dans la branche Warp du jeu ; ne pas en conclure que toutes les routes interstellaires principales ont basculé en 2204.
- **Enginéers** : contact exceptionnel, « Signature inconnue » avant preuve, pas de capture ni de récompense automatique ; la forme en fer à cheval ne suffit pas à identifier une origine.

## 2. Catalogue des manquants à produire

| Lot | Gameplay et art à produire | Dépendances impératives |
| --- | --- | --- |
| SPACE-03 — Flottes | Instancier les vrais vaisseaux NPC avec ID, clan/maison, patrouille entre systèmes, pilote et carburant, orientation, accélération/freinage, évitement des corps, rencontres à portée | Propriétaire de coque V89/V161, routes V159, sauvegardes transactionnelles |
| SPACE-04 — Actions navales | Scanner multi-paliers, décodage de transpondeur, appeler, escorter, négocier, poursuivre, fuir, aborder, récupération / extraction ; ressources de vaisseau sans duplication | 36 incidents V6, signaux V175 et vraie économie, justice, contrats |
| SPACE-05 — Guerre de clans | Placer par preuve les **30 planètes V96** dans un graphe de systèmes, jonctions de routes, blocus, renforts, missions de prise de planète, RTS et Outer Ops | Ne pas inventer l'astronomie ; synchronisation du propriétaire des guerres |
| SPACE-06 — Réserves | Spatialisations, capsules de descente, variantes de faune, chasses Elite, boss, extraction, cartes au sol multi-niveaux et véritable lien avec le monde natal | Modes V66–V109 + Grand Hunt, générateur et rangs |
| SPACE-07 — Clan Ships Yautja | Équipages persistants, amarrage, mondes-hubs, recrutement rare avec mission de loyauté, forgerons, marchands, réparation, modules de coque, vaisseaux de chasse accueillis | Statuts/consentement, droits collectifs Clan Ship, achat individuel réellement confirmé |
| SPACE-08 — Humains USCM | Modèles 2D complets des vaisseaux, dropships et navettes ; versions pièces séparées, canons/portes/sas/pivots, animation et SFX ; marines, techniciens, medics ; comportements et missions d'abordage offensif/défensif | Époque et œuvre/source exactes, continuité non mélangée, gameplay physique ShipBoardingV1 et HuntCanvas |
| SPACE-09 — Stations | Stations Yautja, humaines/Weyland-Yutani, aliens et stations abandonnées ; intérieur 2D/2,5D, gravité/atmosphère, contrôles d'accès, PNJ, marchandage, missions et défense de sas | Identité astronomique authored, présence selon époque et faction, état propre |
| SPACE-10 — Engineer | Rare rencontre cosmique, analyse à plusieurs étapes, éventuellement traque et repli, coquille visuelle documentée, technologies dangereuses, absence de « loot gratuit » | Rare + année + secteur + scène source ou création originale explicitée |
| SPACE-11 — Dangers et événements | Épaves, mines, débris, cargos, balises perdues, détresses, attaques Bad Blood, escouades Enforcer sur mandat, quarantaines, xénomorphes seulement si conditions biologiques vraies, chasse spatiale et événements honorables | Règles d'honneur : non-combattants, vaincus désarmés, exilés distincts des Bad Blood |
| SPACE-12 — Expéditions et contenu | Quêtes longues à étapes, explorations, scans, anomalies, frégates de clan, chasseurs rivaux, révélations de biomasks mémoire, butins uniques, quêtes loyauté et décor de station | Histoires originelles cohérentes, pas de faux NPC de franchise ressuscités |
| SPACE-13 — Finition | Sprites 1:1 par référence (top, côté, face, dos, modules séparés), animations sur nombreuses frames, VFX/SFX, gameplay des canons/projections, zoom adaptatif, manette et mobile | Revue visuelle humaine et parcours navigateur, pas de « 1:1 » déclaré avec un simple fallback |

### Cartographie de contenu et ownership

- **Flotte** : des classes de vaisseau ne sont pas des coques possédées ; une silhouette connue ou un clanship visible ne devient jamais propriété par observation.
- **Route** : seul le journal V159 et son poste W3-S18 peuvent lancer un voyage et faire progresser incidents/escortes.
- **Contact** : seul le contact V1 validé du voyage peut demander l'abordage ; aucune observation en arrière-plan ne peut créer un combat non scripté.
- **ClanWars** : un front V96 ne devient pas planète habitable du joueur simplement parce qu'il est visible dans l'atlas stratégique.
- **Réserve** : ouverture via le dossier existant avec sa vraie autorisation, et checkpoint conservé jusqu'à une action explicite.
- **Justice** : Bad Blood réclame sa vraie déclaration ; Enforcer reste un mandat, pas un alignement ; accusé/exilé ≠ Bad Blood.

## 3. Protocole de validation

1. Vérifier la réduction du vaisseau (35–58 px), la lisibilité de l'atlas étendu, le zoom centré sur la position du vaisseau et l'alignement des orbites/cibles/radar quand l'écran change de format.
2. Sur les **12 systèmes du registre**, tester le trafic déterministe ; contrôles clavier/manette ; approche d'une patrouille Yautja sans récompense fantôme et sans possibilité de la capturer arbitrairement.
3. Déclencher un vrai contact V159, lancer le bouton direct du moteur d'abordage puis vérifier les protections d'un rapport de combat non sauvegardé.
4. Parcourir les 30 fronts ClanWars, lancer la véritable guerre ; parcourir les 10 réserves et rouvrir le dossier sans écraser un checkpoint ; localiser les six stations.
5. Contrôler que 1719, 1942 et une époque inconnue n'affichent aucun USCM/Engineer, que 2179 et 2204 sont seulement des fenêtres d'époque, que les Engineer restent rares et anonymes.
6. Rechargement de sauvegarde, sortie de Warp, perte de focus, onglets concurrents, accès sans vaisseau, écran mobile réduit et performance.
7. Ne déclarer vert que ce qui a réellement été exécuté : tests Node, typecheck, lint, capture navigateur, vérification 1:1 et Vercel sont des preuves séparées.

**Statut** : code de navigation + atlas + vrais contacts d'abordage V1 raccordés ; flotte NPC, nouveaux équipages USCM, vaisseaux Engineer 1:1, intérieurs et missions supplémentaires restent en backlog. Ne pas les cocher comme livrés.

## 6. Archive exhaustive des coques

L'onglet « Flottes Yautja » parcourt désormais le SHIP_CATALOGUE complet, paginé et filtrable, et réutilise les vues de dessus via shipTopAssetPath. Les identités historiques uniques ne sont pas introduites comme des PNJ quelconques : seuls les contacts de trafic anonymes V2 et les véritables contacts de route V1 sont susceptibles de se matérialiser dans une partie. Les coques non sélectionnables restent signalées comme fiches patrimoniales, sans faux droit de propriété.

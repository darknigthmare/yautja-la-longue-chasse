# SPACE-06 — Proies inconnues, intérieurs d’abordage, stations et économie

**État : code et tests ajoutés à la PR #269, non fusionnée et non déployée.** Cette étape prolonge SPACE-04 et SPACE-05 ; elle ne certifie pas de nouveaux sprites cinématographiques 1:1 ni de tests passés sans un build réel.

## Anatomie des crânes inconnus : ce qui est réellement rendu

Le catalogue des 23 crânes visibles dans les œuvres continue à distinguer `confirmed`, `likely`, `unidentified` et `crossover` ; parmi les 23, 19 disposent d’une chasse d’étude analogue originale V8. Les sources de référence et leurs limites sont documentées dans `trophees-origine-cranes-et-abordages-v5.md`.

`app/game/trophyWallCreatureV6.ts` réalise un moteur de dessin d'organismes **originaux en 2D** à partir d’une morphologie correspondant à la silhouette du crâne : volume anatomique principal, abdomen, jointures des membres avant/arrière, plusieurs jambes selon espèce, queue multi-segment, cou articulé, crâne avec yeux/dôme/cornes, mandibule et griffes. Le profil `trophyWallCreatureRigV6` spécifie proportions, 2/4/6 membres, cuirasse, signature lumineuse et pivots. Le renderer anime : respiration/repos, marche, attaque avec mâchoire ouverte, douleur et pose de mort. La source de vérité des collisions, du combat, de l'IA, du placement du trophée et des objets reste la hitbox `HuntCanvas`, pas une forme dessinée artificiellement.

Ces corps sont activés **seulement pour les crânes `unidentified`/`likely`** dans les chasses d’étude SPACE-04 ; un Xénomorphe identifié garde la route des sprites V8 du jeu. L'extension est optionnelle `HuntCustomLevelV1.skullAnalogueV6`, strictement validée et intégrée au fingerprint des checkpoints. Les vieux checkpoints restent identiques lorsqu'elle est absente.

Il s'agit de **créations originales** — pas d’une génération photographique de ce que le film ne montre jamais, et pas d’assets `.png`/`.webp` 1:1. La fidélité 1:1, si demandée, est possible pour la forme du crâne visible ; le corps d’une espèce jamais révélée ne possède pas de référence canonique complète.

## IA et équipages d'abordage

`app/game/systems/shipBoardingCrewV6.ts` raccorde les trois coques supplémentaires de SPACE-05 à de véritables **entités d'écologie V8** et à leurs sprites/comportements préexistants : escorte coloniale = marines fictifs armés + chef lourd ; récupération synthétique = drones sentinelles + construction de guerre ; rôdeur de parias = Yautja Bad Blood traqueurs occultés + duelliste. Les `enemyWaves` voient leur vitesse et dégâts réellement modifiés, et les boss changent leurs types d'attaques (`burst`, `projectile`, `melee`, `area`, `charge`, `plasma`, `disc`) et leur mouvement. Les identités historiques uniques sont exclues.

Les trois classes de SPACE-05 déjà existantes gardent leur contenu et leurs résultats d’abordage. Toutes les rencontres restent sous `ShipBoardingV1`/`HuntCanvas`, sans deuxième simulateur d’IA. **À ne pas surinterpréter** : les comportements tactiques individuels spécifiques à chaque soldat et les animations de troupe entièrement nouvelles restent à produire.

## Vrais effets de pont : ascenseurs et dépressurisation

`huntCustomLevelV1.ts` propose deux primitives validées, `ship-gravlift` et `vacuum-leak` :

- **Gravlift** : zone verticale de 180–600 pixels ; poussée 200–1000 pixels/seconde, cycles, montée avec `liftSpeed` de la physique native, plateformes et échelles réelles du niveau. Pas de téléportation invisible.
- **Fuite atmosphérique** : force orientée et perte d'intégrité tant que la zone de pression est active ; dalle de réparation réelle située après la fuite ; son ouverture inscrit définitivement `openedAt[breachId]`, neutralise dégâts/poussée, supprime les particules, et annonce la réparation en combat.

`shipBoardingInteriorsV5.ts` place ces nouveaux éléments dans les vrais ponts d’ingénierie et les galeries, en respectant spawn/zone de boss. Les `sealed-door` d’origine restent réellement collisionnantes et déclenchées par une dalle ; l'ensemble est peint par `huntTerrainPrimitivesDrawV1.ts`. `spaceHuntPlayableV4.ts` transmet désormais `level.terrain` à l’instance de mission, ce qui corrige le problème où une rencontre pouvait afficher un sas sans récupérer sa physique.

Cette version ne simule **pas encore** un compartimentage multi-atmosphère thermodynamique, des combinaisons spatiales, une grille électrique en panne, un verrouillage de sas bidirectionnel ou des ascenseurs étagés avec cabines physiques et arrêt par étage. Ces systèmes ne doivent pas être considérés livrés.

## Les six stations réellement accessibles depuis la carte

`app/game/systems/spaceStationPortV6.ts` réutilise exactement les six stations du `GALAXY_SYSTEM_REGISTRY` et leurs trois relevés V3. Il ajoute un registre propriétaire V159 optionnel, validation stricte des sessions et achats, vrai navire possédé, bonne étoile, approche orbitale, période confirmée pour installations humaines, accostage, navigation entre salles adjacentes et désamarrage. Un voyage, balayage ou départ de chasse est interdit lorsque la station est accostée ; le pilotage de carte est également suspendu.

| Station | Salles autorisées | Boutique | Époque |
| --- | --- | --- | --- |
| Relais du Pèlerin | Sas, coursive, marché, archive, hangar | Oui, équipements du jeu | Station neutre |
| Plateforme des Veilleurs | Sas, coursive, archive, ingénierie | Non | 2090–2385 confirmée |
| Cité orbitale d’Acheron | Sas, hall, archive, ingénierie, observatoire | Non | 2090–2385 confirmée |
| Sanctuaire de Harde | Sas, hall, archives de faune, galerie protégée | Non | Installation de clan |
| Chantier Vardos | Sas, coursive, ingénierie, registre des coques | Non | Zone contestée |
| Phare du Pulsar | Sas, balise, archive | Non | Non habité |

L'interface `SpaceStationPortV6.tsx` affiche chaque salle via une **vue graphique 2,5D stylisée** et des transitions sémantiques entre pièces, avec historique de visite sauvegardé. Elle n’est pas un monde 2,5D physique avec collisions de marche libre ; il faut encore créer le level design et les acteurs/vues 1:1 propres aux stations officielles.

## Économie sans déverrouillage fictif ni doublon

Vérification du gameplay existant : netgun et snare, comme les autres gears, sont déjà déverrouillés par l’honneur et les missions. Les « vendre » une seconde fois aurait créé une boutique de faux nouveaux objets. Le comptoir du Pèlerin vend donc maintenant **les vrais paliers d’amélioration de l’armurerie** pour les `GearId` préexistants (motion-sensor, audio-decoy, netgun, snare), en appliquant exactement leurs `GEAR.upgradeCosts` de **150 puis 350 marques**, sous réserve d’avoir déverrouillé l’objet et de ne pas être au niveau 2.

Le contrôleur station consigne `purchaseId`, `stationId`, `shipId`, `gearId`, `level`, `cost` en séquence stricte, refuse une reprise du même palier ou un faux prix. `GameClient` réutilise **`quoteUpgrade` + `purchaseUpgrade`** du moteur d'armurerie et enregistre le nouvel inventaire, le retrait des marques et le reçu V159 **dans une seule écriture durable**. Si l’écriture échoue ou que le prix/niveau diffère, le joueur ne reçoit pas l’amélioration. Les autres stations n'ont pas de marché imaginaire.

Restent non livrés : achat de nouvelles armes à source/crafter, réparation et carburant réels, échange de spécimens, marchands PNJ à animation, flux de stock par époque, butins sur vaisseaux, coûts de quai, quêtes de commerce multi-étapes, économie de guerre spatiale. Ils requièrent raccords au propriétaire des sauvegardes déjà en place, jamais une deuxième monnaie.

## Tests ajoutés / validations à effectuer

- `tests/ship-atmosphere-crews-v6.test.mjs` : géométrie des six coques et deux directions, dégâts/poussée/correctif de fuite, gravlift, vraie IA V8, passage d’une mission spatiale à son terrain physique.
- `tests/space-station-port-v6.test.mjs` : six graphes de salles, autorisation de coque/année, portée, navigation, désamarrage, interdiction de route/scans, 2 paliers armurerie exacts, receipts anti-replay et import de sauvegarde.
- `tests/skull-alien-rigs-v6.test.mjs` : rigs anatomiques de chaque crâne, rendu articulé en mouvements variés, sécurité des identifications et validation du fingerprint des chasses.
- Les tests V4/V5/ShipBoarding de la PR doivent également être rejoués. Scripts à exécuter sur un clone fonctionnel : `node --test --test-concurrency=1 tests/ship-atmosphere-crews-v6.test.mjs tests/space-station-port-v6.test.mjs tests/skull-alien-rigs-v6.test.mjs tests/ship-boarding-interiors-v5.test.mjs tests/space-hunts-v4.test.mjs` puis `npm run typecheck`, `npm run lint`, `npm run build`.

### État de QA honnête

Modifications écrites dans la PR, données/schémas/liaisons revus statiquement. **Aucun test ou build exécuté et déclaré vert dans cette réponse.** Les checks GitHub doivent valider l'ensemble, et Vercel renvoie encore une limite de build. Ce travail ne démontre donc ni rendu 1:1 certifié ni mise en production.

## Éléments qui manquent réellement

1. Sprites 1:1 des **crânes de film** sur toutes les perspectives + pièces composantes. Pour les espèces inconnues : approbation des corps entièrement originaux et génération de vrais atlas PNG/UHD multiframe ; les rigs vectoriels V6 sont fonctionnels, mais ce ne sont pas des sprites livrés 1:1.
2. Intérieurs des **vaisseaux officiels** scène par scène, avec plans d'étages, vrais sas/ponts multiples et niveaux 2D/2,5D selon des images sources. Le kit V22 et les nouvelles salles V5/V6 sont génériques originaux.
3. Équipages de chaque film/jeu/comic, IA d'escouade individuelle, annonces et voix, automates, PNJ civils neutres, sauvetages, PNJ marchands avec dialogues, animations de comportements complets.
4. Ascenseurs avec cabine mobile, portes, arrêts multi-étages et sécurité des transitions, fonctionnement lorsque le vaisseau est détérioré.
5. Pression compartimentée, oxygène/combinaisons, portes étanches, feu, acoustique, gravité fluctuante, dégâts des conduites et contrôle du système de survie.
6. Stations physiquement visitables en 2,5D (marche libre, collisions, PNJ, interactions, magasins et réparations), art cinématique 1:1 propre à chaque base.
7. Économie complète des stations et abordages, stocks contrôlés, paiements, réparations, propriété et conséquences de clan, crédits uniques, récompenses honorifiques sans exploit de duplication.

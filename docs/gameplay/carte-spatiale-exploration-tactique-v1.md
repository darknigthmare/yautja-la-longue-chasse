# Carte spatiale — exploration tactique Yautja, tranche V1 (PR #269)

**État : code ajouté sur la branche de PR, sans merge ni déploiement.** Inspiré dans le rythme de navigation de *Mass Effect 2* (carte multi-échelle, choix d'itinéraires, sondes) et de *Mass Effect 3* (balayage actif, signature détectable), **sans copier l'interface, les visuels, les races ni l'économie de ces jeux**. Le modèle canonique reste *La Longue Chasse* : clans, honneur, chasse, missions, vaisseaux personnels, Clan Ships, Bad Blood et voies Enforcer.

## 1. Audit et décision d'architecture

| Propriétaire existant | Déjà présent avant cette tranche | Décision |
| --- | --- | --- |
| app/game/GalaxyMapPanel.tsx | Atlas hiérarchique galaxie → secteur → système → corps → contrat, sprites de coque vus du dessus, pilotage libre/autopilote, pad et clavier | Conserver le pilotage et les cibles ; enrichir uniquement les couches d'information |
| app/game/galaxyRegistry.ts et galaxyNavigation.ts | Douze systèmes authored, corps, anomalies, orbites et placements | Uniquement référencer les IDs existants ; aucune planète fictive déclarée jouable |
| app/game/systems/spaceRoutesV159.ts | Quinze liaisons et quatre familles de routes, incidents V6, voyages par étapes, état sauvegardé et validation stricte | Ajouter le journal de scan comme propriété **optionnelle du même carnet** ; ne pas créer un second moteur de voyage |
| app/game/SpaceRoutesPanelV159.tsx | Itinéraire, navigation, accords de passage W3-S18 et gestion des incidents | Le nouvel écran **prévisualise** les trajets ; ce panneau reste le seul acteur qui engage une route |
| app/game/systems/orbitalSignalsV175.ts | Vrais signaux à plusieurs gestes, reçus par coque et contrôle de portée | Le balayage indique leur découverte ; seul leur contrôleur existant enregistre le relevé accompli |
| app/game/systems/shipReceiptV161.ts et spacePersonalShipV159 | Propriété réelle du vaisseau, interdiction pendant l'amarrage et un trajet | Interdire les scans sans coque réellement acquise, sur mauvaise coque, hors du système réellement visité, lors d'un voyage ou à bord du Clan Ship |

### Livré en code

1. **Réseau lisible** : des traits relient les secteurs et systèmes effectivement associés par le graphe V159. Code couleur : route de clan, humaine, sauvage et interdite. Les regroupements intersectoriels ne créent pas de nouvelles routes exploitables. Le sens narratif des routes reste Yautja, pas un réseau de relais importé.
2. **Itinéraire inspectable** : indique le trajet V159 calculé entre le système réel du vaisseau et le système ciblé : relais, catégorie et nombre d'étapes **de base**, avant événements. La carte ne déclenche pas de voyage et ne contourne pas l'autorisation W3-S18.
3. **Balayage local** : bouton actif dans une carte système, émission centrée sur la position de vol, portée corrigée pour le format de la fenêtre. Les entités affinées sont exclusivement les corps de l'atlas et les balises V175 proches. Le signal est affiché avant et après afin de préserver les contrats et interactions existants.
4. **Journal de reconnaissance persistant** : champ optionnel galaxySurveys dans V159, entrée par système, nombre d'impulsions, signature d'émission, IDs de corps et de signaux déjà affinés. Les sauvegardes V159 plus anciennes sont lisibles sans migration destructive ; lecture stricte des reçus et refus des IDs inventés.
5. **Signature d'émission** : impulsion +16 sur les couloirs ordinaires, +32 pour un système voisin d'une liaison interdite ; plafond 100 ; l'option « silence radar » retire 40. Ces chiffres sont des **propositions de game design**, non des caractéristiques de la franchise. La jauge limite provisoirement le spam de scans. **Elle ne déclenche pas encore de poursuite ennemie**, faute de système de menace IA dédié : ne pas afficher de fausse interception.
6. **HUD** : progression de reconnaissance par système, impulsions, exposition, marqueurs « Scan affiné », légende de réseau et état du vaisseau réellement enregistré ; styles de plateau tactique pour clavier, tablette et affichage réduit, animations désactivables via préférences de réduction du mouvement.

### Ce que cette tranche NE livre PAS

Aucune extraction réelle de minerai, de carburant, de matériaux ou de crédits ; aucun gameplay de sonde récupérable ; aucune flotte hostile générée ; aucun affrontement spatial supplémentaire ; aucun système de camouflage/réputation modifié ; aucune nouvelle mission, planète, planète secrète, ressource ou récompense arbitraire. L'analogie avec la détection ennemie de *ME3* est pour l'instant **une jauge de signature et un état de reconnaissance**, pas une IA de traque.

Il ne faut pas certifier « comme Mass Effect 1:1 » ni prétendre avoir exécuté une recette navigateur à partir des seuls fichiers commités.

## 2. Contrats gameplay/sauvegarde

- Le scanner est pur et déterministe : entrée = journal, système, position (en pourcentage de carte), format et coût ; sortie = reçu + nouveaux IDs.
- L'hôte propriétaire du carnet de route rejette toute mutation quand le carnet est invalide/futur, si la coque est indisponible, si le joueur consulte une destination distante ou si le vaisseau traverse déjà une route.
- Les relevés V175 gardent leur validation séquentielle « analyser → aligner → récupérer / transmettre ». **Une découverte par radar n'est pas une récupération**.
- Le scan n'écrit que le carnet de route ; les circuits de ressources, réparation, achats, loyauté et honneur ne sont pas modifiés.
- Toute ancienne sauvegarde sans galaxySurveys reste valide. Une nouvelle sauvegarde possédant ce champ doit conserver les limites de taille, IDs du registre et plafonds d'exposition au rechargement. Un carnet impossible reste inchangé/refusé plutôt que réinitialisé.

## 3. Scène de recette voulue

1. Charger une chasse ayant déverrouillé le vaisseau par le **vrai reçu du chantier** et non par le simple visuel d'une coque ; afficher la carte galaxie puis secteur.
2. Vérifier les quatre styles de routes visibles selon la réalité du graphe ; sélectionner un système éloigné et lire l'itinéraire, sans téléportation ni trajet engagé implicitement.
3. Ouvrir le système actuel, déplacer la coque au clavier puis à la manette ; cliquer « Émettre un balayage ». La vague émane de la coque et les IDs voisins deviennent affinés. Relancer au même endroit : compteur +1, aucun doublon.
4. Continuer jusqu'à saturation de signature ; vérifier le refus puis utiliser « Silence radar », confirmer que les découvertes restent ; vérifier l'état après rechargement de sauvegarde.
5. Ouvrir un autre système *sans y voyager* : balayage refusé, état inchangé. Vérifier aussi mauvaise coque, Clan Ship amarré, mission suspendue et trajet engagé.
6. Relever un signal V175 en respectant les trois gestes et leurs distances, y compris après un scan. Départ vers un système distant toujours via le panneau de route et ses accords de passage, aucune dérivation.
7. Naviguer en mobile et manette ; vérifier contrastes, boutons atteignables, mise au point, retour des contrôles après perte de focus, réduction des animations et absence d'erreur console.

## 4. Feuille de route suivante — sans faux positifs de « livré »

| Lot | Exigences / intégrations | Préconditions |
| --- | --- | --- |
| SPACE-02 | Cartes denses : brume de guerre, scan multi-paliers, variétés d'anomalies, sondes réellement récupérables par quête, scans de carcasses et débris | Registres source, sprites 2D et scénario validés |
| SPACE-03 | Contre-détection par patrouilles Bad Blood, chasseurs rivaux et flottes de clan ; compteur de signature, furtivité réelle, échappée, poursuite et conséquences persistantes | IA de navigation, statut de faction et carte de justice **réels** |
| SPACE-04 | Gestion d'énergie, munitions, ravitaillement, dégâts de coque, capacités de scanner selon modules **par coque** | S'appuyer sur le chantier naval V89, inventaire et économie existants |
| SPACE-05 | Scan de surface des mondes, cartographie par latitude/biome, atterrissages et descentes, chasse Elite et proies rares, zones instanciées | Liaison explicite au générateur planétaire et aux cartes jouables, aucun contrat fantôme |
| SPACE-06 | Routes de clan dynamiques, escortes, blocus, convois, escarmouches, zones contrôlées et missions ClanWars:RTS/Outer Ops | Réutilisation des vraies unités, journaux de conflit et commandes |
| SPACE-07 | Clan Ship comme porte-avions/hub spatial : pont holo, personnel, chasseurs embarqués, ateliers, escadrilles, déploiement d'acolytes selon droits | Alignement avec livrables #269 et progression/consentement des recrues |
| SPACE-08 | Identités spatiales de la franchise et DLC, vrais environnements et vaisseaux avec vues 2D complètes, modules articulés, VFX/SFX | Provenance, cohérence d'époque et validation artistique **distincte** de l'intégration technique |
| SPACE-09 | Optimisation mobile/desktop, autosauvegardes, QoL (filtres, épingles, zoom lisible, recherche, marqueurs personnels, bruitages diégétiques) | Performances observées, parcours E2E et accessibilité |

Pour SPACE-03 : une déclaration bad-blood ne vaut pas tous les états judiciaires ; Enforcer correspond à un **mandat**, non à une nouvelle valeur d'alignement. Le risque, les accès et les prix doivent provenir des vrais états du monde, pas de la proximité d'une simple route teintée de rouge.

## 5. Fichiers et vérification

- app/game/systems/galaxySurveyV1.ts : modèle de découverte et lecture défensive du journal.
- app/game/systems/spaceRoutesV159.ts : actions et sauvegarde sur l'autorité existante.
- app/game/GalaxyMapPanel.tsx : HUD, balayage et tracé des liaisons.
- app/game/GalaxyStrategicV1.module.css : rendu et responsive.
- tests/galaxy-survey-v1.test.mjs : cas de découverte/duplicats, persistance, compatibilité, permissions, exposition et entrées falsifiées.

**Commandes prévues en checkout local/CI** (non présumées réussies) :

~~~bash
node --experimental-strip-types --test --test-concurrency=1 tests/galaxy-survey-v1.test.mjs tests/space-routes-v159.test.mjs
npm run typecheck
npm run lint
~~~

**Blocage possible de recette distante :** un quota Vercel ne démontre ni échec ni réussite du build. Les checks GitHub et la recette manette/navigateur restent des vérifications séparées.

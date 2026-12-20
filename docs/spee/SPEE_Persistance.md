# SPEE V0.13 — Persistance multiplanétaire
Statut : conception, aucun runtime exécuté. 17 décembre 2026.

## 1. Autorité et compatibilité
La campagne existante reste propriétaire du personnage, inventaire et progression. SPEE possède les positions, états de monde et voyages. Les archives indépendantes de Guerre des clans, The Isles et DLC restent isolées jusqu'à validation d'un adaptateur explicite. Yautja Base est documentaire et ne modifie jamais une sauvegarde. Réutiliser les mécanismes de journalisation et de verrouillage décrits dans le README et docs/clan-war-planets-v96.md ; vérifier leur implémentation réelle avant extension.

## 2. Contrats proposés
- WorldKey : profileId, continuityId, bodyId, epochId, worldInstanceId.
- WorldManifest : schemaVersion, generatorVersion, seed, sourceSnapshotHash, worldKey, revision, gameTime.
- EntityState : stableId, type, ownerId, position, frameId, revision, status, lastSimulatedTick.
- TileDelta : tileId, baseVersion, modifiedEntities, removedIds, persistentDecals, repairEvents.
- TravelTransaction : transactionId, source, destination, actorId, cargoIds, phase, revision.
- Event : eventId, tick, sequence, type, affectedIds, payloadVersion, causationId.
Les coordonnées globales restent en double précision ; les positions locales de rendu ne sont jamais la seule position sauvegardée. Les identifiants sont stables et ne dépendent pas de l'ordre de chargement.

## 3. Sauvegarde différentielle
Le terrain et les objets non modifiés sont régénérés à partir de la graine et de la version épinglée. Les modifications sont stockées par tuile. Les objets déplacés entre tuiles ont un propriétaire unique dans un index global. Les suppressions persistantes utilisent des tombstones. Les événements importants sont journalisés, puis compactés en instantanés ; conserver les preuves de propriété et les événements non résolus. Ne jamais effacer les sauvegardes pour libérer un cache graphique.

## 4. Transactions de voyage
États : prepared → committed → arrived → finalized, ou cancelled avant commit. Préparer destination et collision, enregistrer l'intention, réserver les objets transférés, valider une transaction atomique dans le domaine propriétaire, puis matérialiser la destination. Si plusieurs magasins sont nécessaires, utiliser un journal de reprise et opérations idempotentes plutôt que promettre une atomicité inter-magasin. Après interruption, réconcilier selon transactionId ; aucune duplication de trophée, compagnon ou vaisseau. Une destination indisponible conserve un point de reprise sûr. Un seul acteur jouable actif par profil.

## 5. Temps et simulation hors écran
Horloge de jeu monotone, indépendante des changements de fuseau et d'heure système. Par défaut le temps avance pendant la partie, pas pendant la fermeture du jeu. Option de progression hors ligne plafonnée, désactivée initialement, sans perte irréversible de compagnon en l'absence du joueur. Calculer les événements selon leur échéance, avec ordre stable tick/sequence. Simulation locale détaillée ; région distante agrégée par cohortes ; galaxie par événements. Les agents nommés gardent leur identité. Les cohortes ne doivent ni dupliquer ni effacer les agents promus au niveau détaillé. Les stocks, populations et ressources restent bornés et non négatifs. Un rattrapage long est découpé en tâches annulables ; aucun blocage de l'interface.

## 6. Exemple de retour après trente jours ingame
Jour 0 : départ de The Isles, vaisseau stationné ailleurs, compagnon au chenil, contrat ouvert. Jour 7 : livraison prévue et météo évoluée. Jour 15 : population agrégée modifiée, réparation fictive achevée. Jour 30 : retour ; recharger les tuiles modifiées, réconcilier événements, matérialiser les PNJ utiles. Les trophées déposés, blessures et relations restent cohérents. Les événements ne sont pas rejoués deux fois après rechargement. Les contrats à durée limitée affichent leur échéance avant départ.

## 7. Stockage et migrations
IndexedDB pour les données structurées ; OPFS facultatif pour blobs volumineux si disponible. Séparer cache évictable et sauvegarde durable. Vérifier quota, erreurs d'écriture, intégrité, propriétaire et version. Prévoir export portable avec manifeste et empreintes SHA-256 ; une empreinte détecte la corruption mais ne constitue pas une signature. Import avec aperçu, sauvegarde préalable et confirmation ; aucune écriture destructive si version future inconnue. Migrer sur copie, tester puis basculer le pointeur actif. Conserver l'ancienne version du générateur ou un snapshot de base pour les régions modifiées. Verrou par profil, contrôle de révision et fencing pour onglets concurrents ; en cas de conflit, refuser l'écriture obsolète. Cloud facultatif, jamais supposé présent ; conflits explicites et aucune fusion aveugle des inventaires.

## 8. Lots et critères d'acceptation
| ID | Lot | Critère |
|---|---|---|
| SAVE-01 | Audit des domaines | Propriétaires et formats existants cartographiés |
| SAVE-02 | Identifiants | Aucun doublon après changement de tuile |
| SAVE-03 | Horloge | Rejeu déterministe malgré changement d'heure système |
| SAVE-04 | Deltas | Terrain modifié restauré après éviction du cache |
| SAVE-05 | Transactions | Coupure à chaque phase sans perte ni duplication |
| SAVE-06 | Simulation distante | Retour après 30 jours cohérent et borné |
| SAVE-07 | Cohortes | Conservation des agents nommés et effectifs |
| SAVE-08 | Migration | Ancienne sauvegarde intacte en cas d'échec |
| SAVE-09 | Concurrence | Écriture obsolète refusée entre deux onglets |
| SAVE-10 | Export/import | Aller-retour portable et corruption détectée |
| SAVE-11 | Quotas | Échec explicite sans effacement de progression |
| SAVE-12 | Continuités | Aucun transfert involontaire entre DLC et campagne |
| SAVE-13 | QA | Tests de panne, reprise, captures ingame et rapport mesuré |

## 9. Prompt complémentaire Astra
Avant toute modification, consulter les deux dépôts, branches et PR, bible et Excel ; épingler les commits. Identifier les propriétaires réels des données et réutiliser les adaptateurs existants. Implémenter d'abord un trajet aller-retour sur une seule planète avec transaction persistante, puis injecter une panne à chaque phase. Ajouter la simulation distante et les deltas seulement après validation des invariants. Tester les anciennes sauvegardes, quotas, onglets concurrents, versions futures, changements de générateur et isolation des DLC. Ne pas modifier le gameplay historique pour faire passer les tests. Documenter les résultats réels, captures 16:9 et limites ; mettre à jour le classeur existant sans écraser ses feuilles. Ne déclarer aucune intégration avant exécution du parcours réel.

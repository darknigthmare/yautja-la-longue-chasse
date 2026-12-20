# SPEE V0.8 — Optimisation et streaming planétaire
Statut : conception, aucun benchmark exécuté. 17 décembre 2026.

## 1. Architecture
Séparer simulation, rendu et acquisition des données. Le registre galactique reste autoritaire pour les identités. Un coordinateur de scènes possède le cycle de vie des ressources ; une seule scène 3D active par défaut. React gère les menus, pas les mises à jour de chaque objet par frame. Comparer CesiumJS et un renderer Three.js/WebGPU sur une tranche verticale avant de choisir ; éviter deux contextes GPU actifs sans preuve de nécessité. WebGL2 constitue un repli à qualifier, et le mode stratégique 2D reste accessible.

## 2. Coordonnées et tuiles
Utiliser ECEF en double précision pour la Terre, référentiel local ENU pour le gameplay, coordonnées relatives à la caméra sur GPU. Pour les mondes fictifs, rayon et référentiel propres au corps. Cube-sphere/quadtree pour le terrain procédural ; adaptateur 3D Tiles pour données compatibles. Clé de cache : bodyId, epoch, datasetVersion, generatorVersion, face, level, x, y, layer. Les voisins doivent partager les échantillons de bord ; stitching ou skirts empêchent les fissures. Tester pôles, antimeridien, changement de face et changement d'origine pendant le vol. Les collisions restent dans le repère local et les vitesses sont conservées lors du recentrage.

## 3. Ordonnanceur
États : absent, demandé, téléchargé, décodé, prêt CPU, prêt GPU, actif, éviction. Annulation par génération de requête ; un résultat ancien ne peut réactiver une tuile obsolète. Priorité : terrain de sécurité et collisions, parents de secours, trajectoire imminente, champ visible, détails, arrière-plan. Prévoir un corridor selon vitesse, accélération et incertitude de direction. Distance minimale = vitesse × délai p95 de bout en bout + marge de freinage et de virage. Le délai comprend réseau, décompression, génération, upload GPU. À 1 800 km/h et 4 s, anticipation minimale 2 km avant marge. Si les données critiques ne sont pas prêtes, limiter la vitesse ou suspendre la descente avec une transition diégétique ; jamais traverser un sol absent.

## 4. LOD et rendu
Choisir le LOD par erreur projetée en pixels, non seulement par altitude. Hystérésis et fondu entre niveaux ; conserver le parent jusqu'à disponibilité des enfants. Occlusion conservatrice, frustum culling, horizon culling sphérique. Instancing pour végétation et accessoires ; HLOD pour quartiers, imposteurs pour agents distants. Textures KTX2/Basis si compatible, meshes compressés après mesure du coût de décodage. Ombres en cascades limitées, nuages volumétriques optionnels, résolution dynamique avec temporisation. Les intérieurs sont des cellules indépendantes chargées à proximité des accès. Les effets plasma, camouflage et visions partagent les budgets sans multiplier les passes inutiles.

## 5. Budgets initiaux (hypothèses à mesurer)
| Profil | FPS cible | Frame p95 | Cache RAM CPU | Ressources GPU estimées | Cache disque |
|---|---:|---:|---:|---:|---:|
| Mobile | 30 | 33,3 ms | 256 Mio | 192 Mio | 512 Mio |
| PC standard | 60 | 16,7 ms | 768 Mio | 512 Mio | 2 Gio |
| PC ultra | 60 | 16,7 ms | 1536 Mio | 1536 Mio | 8 Gio |
Ces budgets concernent le sous-système SPEE, pas toute la mémoire du navigateur. Les quotas disque sont plafonnés par les capacités réelles et le consentement utilisateur. La VRAM n'est pas directement mesurable de manière portable : comptabiliser les allocations estimées et détecter les pertes de contexte. Réduire les détails avant dépassement ; réserver les ressources critiques. Limiter les uploads GPU par frame (objectif initial 2 ms PC, 3 ms mobile), mesurer plutôt que supposer.

## 6. Workers et IA
Pool de workers borné selon matériel ; transférer ArrayBuffer plutôt que copier. Décoder, générer terrain et préparer navigation hors thread principal. Pas de dépendance obligatoire à SharedArrayBuffer sans qualification COOP/COEP. Simulation proche à pas fixe, moyenne fréquence réduite, lointaine agrégée par événements. Exemple initial : 32 agents détaillés mobile, 96 PC ; ajuster après profiling. Les PNJ importants conservent identité et état, les groupes statistiques ne doivent pas créer de doublons lors de leur matérialisation. Interpolation du rendu indépendante du tick. Plafonner le rattrapage après pause.

## 7. Résilience
Cache IndexedDB/OPFS selon support ; manifestes immuables, empreintes, LRU pondéré, quotas, purge explicite. Séparer cache jetable et sauvegardes. Réseau absent : parents et données locales disponibles, message de limitation, aucune invention de géographie réelle. Perte GPU : suspendre proprement, restaurer ressources ou revenir à la carte stratégique. Annuler requêtes lors d'un changement de planète. Pas de clés fournisseur privées dans le client. Tester reprises, onglets concurrents, mises à jour de datasets et sauvegardes anciennes.

## 8. Recettes et mesures
| ID | Critère d'acceptation proposé |
|---|---|
| OPT-01 | Comparatif renderer sur même trajet et mêmes assets, décision motivée |
| OPT-02 | Aucun saut de position au changement d'origine ; erreur locale cible < 5 cm |
| OPT-03 | Aucune fissure visible aux frontières de tuiles, pôles et faces |
| OPT-04 | Descente orbitale et retour, aucune collision manquante |
| OPT-05 | Réseau lent, interruption et reprise sans corruption |
| OPT-06 | Virage rapide : annulation des demandes inutiles, aucune tuile obsolète active |
| OPT-07 | Profilage p50/p95/p99 frame, CPU/GPU, temps de décodage et upload |
| OPT-08 | 30 minutes de vol : mémoire stabilisée, aucune croissance non bornée |
| OPT-09 | Changement de planète répété : ressources libérées |
| OPT-10 | Simulation hors écran : identités et effectifs conservés |
| OPT-11 | WebGL2, WebGPU si disponible, mobile et PC ; repli 2D testé |
| OPT-12 | Régressions campagne, guerre des clans, The Isles, inventaire et sauvegarde |
| OPT-13 | Captures et vidéo ingame 16:9, mesures et commit associés |

Protocole : même trajet et graine, cache froid puis chaud, trois répétitions, résolution et matériel consignés. Scénarios : orbite, rentrée, survol urbain fictif, forêt, intérieur, retour, réseau dégradé. Rapporter FPS médian et 1% low, frame p95/p99, longues tâches >50 ms, latence tuiles, octets réseau, allocations et erreurs. Ne pas annoncer 60 FPS sans mesures. Priorité P0 OPT-01/02/03/04/05, P1 OPT-06/07/08/09/10/11, P0 régressions avant fusion, P2 qualification visuelle.

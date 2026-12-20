# SPEE V0.9 — The Isles : intégration planétaire

Statut : conception uniquement, 17 décembre 2026. Aucun changement runtime.

## 1. Sources et préconditions
Derniers commits retournés : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189 (fusion PR #350). Le titre de la PR mentionne The Isles, chenil, mandats et retour du chasseur ; son diff n'a pas été inspecté dans cette passe. Avant implémentation, inventorier les cartes, routes, missions, sauvegardes, règles de progression, assets et tests réels. Ne pas déduire leur existence d'un titre.

## 2. Géographie
Archipel fictif ajouté comme couche versionnée à la Terre WGS84. Choisir une emprise océanique sans écraser d'île réelle, après vérification de la bible. Conserver les identifiants existants ; table de correspondance entre coordonnées locales et géographiques. Définir altitude, bathymétrie, littoral, marées, plages, récifs, grottes, falaises, forêts et zones construites. Les cinq îles du schéma de conversation sont purement illustratives, pas un nombre imposé. Préserver la topologie des cartes jouables ; si leur échelle diffère, documenter le raccord plutôt que déformer silencieusement le contenu.

## 3. Accès et parcours
Carte spatiale > Terre > orbite > approche > insertion > exploration > extraction > retour orbital. Entrées alternatives : menu historique, contrat de clan, navigation maritime, vaisseau personnel. Un adaptateur de destination résout planetId, regionId, mapId, modeId, instanceId et position. Vérifier les droits d'accès avant transfert ; ne jamais débloquer une mission par simple survol. L'entrée rapide reste facultative. Le retour doit fonctionner même si le réseau est indisponible : conserver une zone sûre et proposer une reprise.

## 4. Déplacements et environnement
Marche, escalade, nage, plongée, montures, embarcations, skiffs et vaisseaux selon capacités existantes. Collision et profondeur avant décoration. Transitions plage/eau/grotte cohérentes ; animation d'entrée et sortie, flottabilité, visibilité sous-marine, météo et vagues. Les véhicules restent des entités persistantes ; inventaire et passagers ne sont pas dupliqués lors du changement de mode. Prévoir des points de retour sûrs et des options de voyage rapide après découverte.

## 5. Monde vivant et gameplay
Réutiliser les profils humains fictifs et faune de V0.6. Répartir villages, camps fictifs, ruines, installations scientifiques fictives et habitats selon la géographie. Aucun habitant réel ni plan intérieur privé réel. Les routines, migrations, ressources et événements évoluent à distance via simulation agrégée. Les rencontres détaillées s'activent près du joueur. Conserver le code d'honneur et les règles de chasse propres au mode ; les civils ne constituent pas automatiquement des proies admissibles. Les mandats, chenil, compagnons et trophées utilisent les services existants après audit. Ne pas attribuer automatiquement les récompenses d'un exercice à la campagne.

## 6. Persistance et transitions
Transaction de transfert : préparer destination et collision, valider profil et inventaire, écrire journal, suspendre source, activer destination, confirmer, nettoyer journal. En cas d'échec revenir à la dernière source confirmée. Un identifiant de transaction empêche les doubles récompenses. Conserver état du vaisseau, compagnons, équipement, dégâts, objets déposés, missions et horloge dans leur domaine autorisé. Si les sauvegardes historiques sont isolées, préserver cette isolation jusqu'à migration explicitement validée. Les caches géographiques sont jetables ; les états de jeu ne le sont pas.

## 7. Streaming et rendu
Précharger l'emprise de destination et les tuiles voisines selon vitesse, direction, délai p95 et marge de freinage. Priorité au terrain, collisions, eau, navigation, puis décor et textures. Utiliser une couche océanique continue et des tuiles de relief compatibles aux frontières. LOD des îles à l'horizon, instancing végétal, HLOD bâtiments, simulation hors écran. Les intérieurs sont chargés à la demande. Prévoir repli sur terrain simplifié, sans autoriser traversée d'une collision absente. Les vues 2D/2.5D existantes restent disponibles.

## 8. Lots et critères d'acceptation
| ID | Travail | Acceptation |
|---|---|---|
| ISL-01 | Audit runtime et PR350 | Inventaire sourcé des IDs, cartes, saves et tests |
| ISL-02 | Emprise géographique | Aucun chevauchement avec terre réelle ; provenance explicite |
| ISL-03 | Adaptateur coordonnées | Aller-retour local/global testé, échelle documentée |
| ISL-04 | Entrées menu et orbite | Même destination autorisée, aucune mission débloquée illicitement |
| ISL-05 | Largage et atterrissage | Collision prête avant activation du joueur |
| ISL-06 | Navigation maritime | Traversée continue, profondeur et reprise correctes |
| ISL-07 | Véhicules et montures | Identités et passagers conservés |
| ISL-08 | PNJ et faune | Pas de duplication lors des changements de LOD |
| ISL-09 | Mandats et chenil | Réutilisation des contrats existants, régressions passantes |
| ISL-10 | Sauvegardes | Coupure à chaque étape de transfert sans perte ni duplication |
| ISL-11 | Streaming | Trajet complet mesuré, absence de trous de collision |
| ISL-12 | QA visuelle | Captures ingame 16:9, perspectives et échelles contrôlées |

## 9. Recette verticale
Choisir une carte existante après audit. Démarrer depuis le vaisseau, sélectionner la Terre et l'archipel, effectuer une descente, débarquer, accomplir un objectif fictif, traverser une zone côtière, sauvegarder, relancer, extraire et retrouver le vaisseau. Répéter via entrée menu ; comparer les états autorisés. Tester interruption réseau, perte GPU, destination indisponible, annulation et changement de perspective. Mesurer p95/p99 des temps d'image et mémoire ; ne pas annoncer 60 FPS sans mesure. Captures avant/après et journal des limitations.

## 10. Prompt complémentaire Astra
Actualiser les deux dépôts et épingler leurs commits. Lire la PR #350, les branches ouvertes pertinentes, la bible et le classeur avant de coder. Retrouver l'ébauche Terre. Réutiliser les identifiants et contrats existants ; produire un adaptateur derrière un feature flag, puis une tranche verticale jouable. Ne pas remplacer le mode The Isles ni fusionner ses sauvegardes sans preuve de compatibilité. Exécuter les tests existants et les recettes ISL. Documenter les sources visuelles multiples, distinguer canon, original et approximation. Mettre à jour bible, Excel et registre de preuves ; signaler chaque blocage. Ne publier qu'avec autorisation applicable.

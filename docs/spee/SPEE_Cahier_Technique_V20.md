# SPEE V2.0 — Cahier des charges technique et plan de livraison
17 décembre 2026. Statut : conception, non implémenté.

## Autorité et périmètre
Les annexes V0.x et V1.x restent normatives pour leur domaine, sauf contradiction explicite avec ce document. En cas de conflit, préserver les données et le comportement du jeu existant, signaler le conflit et demander arbitrage si nécessaire. Les propositions de noms, budgets et fréquences ne sont pas des faits canoniques. Le modèle Astra souhaité est une préférence de reprise, non une garantie de disponibilité.

## Baseline GitHub
- Base : `32018b8d4240b2ec550cffc3c40d43a3d111c01f`.
- Jeu : `d9d23e0ecc69d9c695de9da8afa4c85cd1298189`.
- Derniers commits retournés le 17/12/2026; revérifier branches, HEAD et état local au démarrage. Aucun changement publié par cette passe.
- Base documentaire : snapshot-v1, dataset_sha256, adaptateur hors ligne; ne jamais écraser les stats ou saves locales.

## Jalons et critères de sortie
### P00 — Audit
Dépendance de livraison : aucune. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Cloner les deux dépôts, épingler SHA, inventorier Bible, Excel, LFS, branches et tests; rechercher ébauche Terre.
- Acceptation : Inventaire sourcé et conflits explicités; aucune absence déduite d’une recherche vide.
- État : à implémenter / à vérifier.

### P01 — Socle
Dépendance de livraison : P00. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Adaptateurs locaux, IDs stables, horloge, événements, feature flag.
- Acceptation : Sauvegarde historique intacte; export Base hors ligne validé.
- État : à implémenter / à vérifier.

### P02 — Globe
Dépendance de livraison : P01. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : WGS84/ECEF/ENU, séparation carte normalisée et espace physique.
- Acceptation : Aller-retour coordonnées, pôles, antiméridien et origine flottante testés.
- État : à implémenter / à vérifier.

### P03 — Terrain
Dépendance de livraison : P02. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Tuiles déterministes, cache, workers, annulation et fallback.
- Acceptation : Aucun trou traversable; budgets mesurés; licences documentées.
- État : à implémenter / à vérifier.

### P04 — Vol
Dépendance de livraison : P03. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Pilotage assisté et manuel, atmosphère, transitions et préchargement.
- Acceptation : Approche et retour en orbite reproductibles; reprise après interruption.
- État : à implémenter / à vérifier.

### P05 — Atterrissage
Dépendance de livraison : P04. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Contact terrain, sortie, référentiel vaisseau et transfert atomique.
- Acceptation : Aucune duplication de personnage, véhicule ou inventaire.
- État : à implémenter / à vérifier.

### P06 — Yautja
Dépendance de livraison : P05. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Jungle Hunter puis Super Predator, locomotion, FPS/TPS et équipement.
- Acceptation : Correspondances ID, collisions et vues validées; références multiples.
- État : à implémenter / à vérifier.

### P07 — The Isles
Dépendance de livraison : P06. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Zone côtière fictive, raccordement aux missions existantes.
- Acceptation : Boucle complète chasse/extraction/sauvegarde; coordonnées validées par utilisateur.
- État : à implémenter / à vérifier.

### P08 — Villes
Dépendance de livraison : P07. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Empreintes, volumes, architecture et intérieurs fictifs.
- Acceptation : Pas de chevauchement invalide; accès et étages cohérents.
- État : à implémenter / à vérifier.

### P09 — IA
Dépendance de livraison : P08. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Perception, mémoire, activités, simulation agrégée.
- Acceptation : Pas d’omniscience; conservation des identités et populations.
- État : à implémenter / à vérifier.

### P10 — Missions
Dépendance de livraison : P09. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Graphe, préconditions, récompenses idempotentes.
- Acceptation : Missions réalisables, pas de double récompense après reprise.
- État : à implémenter / à vérifier.

### P11 — Planètes
Dépendance de livraison : P10. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Génération par seed et profils existants, continuités séparées.
- Acceptation : Même version/seed produit même monde; missions historiques préservées.
- État : à implémenter / à vérifier.

### P12 — Véhicules
Dépendance de livraison : P11. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Modules, équipages, hangars, combat fictif et réparations.
- Acceptation : État des véhicules conservé entre modes et sauvegardes.
- État : à implémenter / à vérifier.

### P13 — QA
Dépendance de livraison : P12. Des travaux indépendants peuvent être parallélisés après audit des interfaces.
- Travail : Profilage, accessibilité, régressions et preuves ingame.
- Acceptation : Rapport mesuré sur appareils cibles; aucun échec critique ouvert.
- État : à implémenter / à vérifier.

## Matrice de tests transversale
| ID | Cas | Résultat attendu |
|---|---|---|
| QA-01 | Ancienne sauvegarde chargée avec SPEE désactivé | Aucun changement de progression |
| QA-02 | ECEF vers ENU et retour | Erreur locale cible <= 1 cm sur cas de test, à confirmer |
| QA-03 | Changement d’origine pendant déplacement | Pas de saut visible ni modification de vitesse |
| QA-04 | Réseau interrompu pendant streaming | Fallback sûr, annulation, reprise sans blocage |
| QA-05 | Crash à chaque phase de transfert | Un seul propriétaire de l’inventaire et du véhicule |
| QA-06 | Changement FPS/TPS et retour 2D | Identité, équipement et état identiques |
| QA-07 | Super Predator et Jungle Hunter | Collisions et points d’attache adaptés |
| QA-08 | Génération d’une tuile deux fois | Hash identique à version et seed égales |
| QA-09 | Passage simulation proche/distante | Conservation des entités uniques |
| QA-10 | Rechargement après récompense | Aucune duplication |
| QA-11 | Perte de contexte GPU | Reprise ou retour sûr au mode existant |
| QA-12 | Sources géographiques absentes | Données synthétiques signalées, pas de prétention 1:1 |
| QA-13 | Régression campagne, PIT, guerre des clans | Tests historiques passent |
| QA-14 | Contrôle visuel multi-angle | Rapport par asset, écarts et sources |
| QA-15 | Parcours complet espace-sol-espace | Capture vidéo et sauvegarde reproductible |

## Budgets et risques
Cibles initiales non mesurées : 60 FPS desktop (16,7 ms/image), 30 FPS profil réduit (33,3 ms/image). Mesurer p50/p95/p99, mémoire CPU/GPU, débit streaming, temps de démarrage et temps de compilation. Tester WebGL2 et WebGPU avant choix définitif. Aucun budget ne vaut garantie de performance. Priorité : stabilité et lisibilité avant densité. Risques critiques : précision spatiale, droits de redistribution, croissance des assets, régressions sauvegarde, données géographiques lacunaires, coût de génération. Atténuation : tuiles bornées, quotas, LOD, manifestes, migrations réversibles, feature flag, données fictives explicites.

## Workflow de développement
1. Actualiser les deux dépôts et comparer les SHA à la baseline.
2. Lire les annexes concernées et la Bible/Excel existants. Établir la matrice présent/partiel/manquant/inconnu, avec chemin et preuve.
3. Créer une branche par lot cohérent; ne pas modifier main directement. Vérifier les PR ouvertes et éviter les conflits.
4. Ajouter tests unitaires, intégration et parcours ingame; lancer les commandes réellement disponibles dans package.json (Node 24 déclaré à la baseline).
5. Documenter les résultats exacts, captures, écarts et blocages. Ne jamais déclarer un test passé sans exécution.
6. Préparer PR avec diff, risques, migration, rollback et provenance des assets. Publication selon autorisation applicable.

## Définition de terminé
Code raccordé et accessible depuis le jeu; tests exécutés et résultats conservés; sauvegardes compatibles; preuves visuelles; sources et licences documentées; aucun doublon d’identité; Bible et Excel synchronisés; rollback testé. Un document seul ne satisfait pas cette définition.

## Premier prototype
Hangar du clan -> vaisseau personnel -> orbite -> descente -> zone côtière fictive -> sortie -> exploration et contrat fictif -> retour -> décollage -> sauvegarde/reprise. Automatisation facultative. Pas de reproduction de l’intérieur de bâtiments privés réels. Prioriser un petit parcours stable avant couverture mondiale.

## Blocages ouverts
Audit exhaustif des deux dépôts et de l’Excel; ébauche Terre non localisée; emplacement The Isles non arbitré; licences des sources et assets; choix moteur graphique; performances et compatibilité runtime non testées; aucun asset 3D certifié ni moteur SPEE livré par cette passe.

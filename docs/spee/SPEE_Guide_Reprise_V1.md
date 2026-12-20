# SPEE V1.0 — Guide de reprise et arbitrages
17 décembre 2026 — conception uniquement.

## Autorité documentaire
Lire ce guide en premier, puis la Bible, le Prompt Astra et la Roadmap. Les annexes spécialisées détaillent les lots. En cas de conflit, préserver les contrats du runtime existant et faire valider les arbitrages. Les anciens avenants restent historiques. Aucun choix de moteur n'est définitif.

## Révisions observées
- Yautja_Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f
- La Longue Chasse : d9d23e0ecc69d9c695de9da8afa4c85cd1298189
Derniers commits retournés, inchangés depuis V0.15. Avant chaque lot, vérifier les branches par défaut, PR ouvertes, différences depuis ces SHA, puis épingler les nouvelles révisions. Ne pas traiter une recherche vide comme preuve d'absence.

## Ordre de réalisation et portes de validation
| Porte | Livrable | Condition de passage |
|---|---|---|
| G0 | Audit code, bible, Excel, licences | Inventaire sourcé, ébauche Terre retrouvée ou absence documentée, baseline tests |
| G1 | Socle géospatial et adaptateur | Coordonnées réversibles, IDs stables, feature flag désactivable, sauvegardes intactes |
| G2 | Globe et zone côtière fictive de test | Tuiles et collisions stables, provenance et fallback hors ligne |
| G3 | Vol orbital et descente | Pilotage manuel et automatique, terrain prêt avant arrivée, retour en orbite |
| G4 | Chasseur modulaire et boucle de chasse | Équipement conservé, animation, interaction, extraction et reprise |
| G5 | The Isles | Entrée menu et orbite compatibles, géographie existante préservée, aucun transfert de gains non autorisé |
| G6 | Extension Terre et autres mondes | Profils régionaux, licences, streaming mesuré, génération reproductible |
| G7 | Systèmes avancés | Maritime, économie, factions, histoire, persistance, accessibilité et QA |

## Tranche verticale de référence
Créer un terrain côtier fictif et un appareil de test explicitement original. Départ depuis un hangar, passage cockpit, orbite, sélection du terrain, descente, atterrissage, sortie, déplacement et interaction avec une cible de test fictive, retour au vaisseau, décollage et sauvegarde. Répéter par pod et voyage rapide. Vérifier la reprise après interruption à chaque transition. Ensuite seulement utiliser une zone géographique réelle avec données autorisées, puis The Isles. Marseille est une candidate et non une décision définitive.

## Contrats transversaux
- Identité documentaire distincte de l'identité runtime et de l'instance sauvegardée. Une pièce incompatible avec un gabarit nécessite un asset dédié ; aucune déformation arbitraire.
- Coordonnées physiques en double précision côté simulation, origine locale côté rendu. Ne pas interpréter les coordonnées normalisées de la carte existante comme des mètres.
- LOD terrain et LOD objet utilisent des conventions distinctes : documenter le sens dans chaque API. Les collisions restent indépendantes du niveau visuel.
- Une seule autorité pour inventaire et progression ; transfert atomique et idempotent entre modes compatibles. Archives indépendantes préservées.
- Sources ouvertes versionnées, attribution, licences par couche. Aucun scraping de Google Maps ni import de données privées. Populations et intérieurs synthétiques ; scénarios sensibles fictifs.
- Fidélité 1:1 seulement si références et mesures suffisantes ; parties inconnues étiquetées originales. Ne pas confondre canon, licence, fan et création du projet.

## Recette de livraison
Pour chaque lot : SHA de départ, fichiers touchés, décisions, tests exécutés et résultats, captures ingame 16:9 réelles si disponibles, mesures p50/p95/p99 et matériel, limites, rollback, mise à jour Bible et Excel. Une capture conceptuelle ne constitue pas une preuve runtime. Les objectifs 30 FPS mobile / 60 FPS PC restent à mesurer. Aucun déploiement ou fusion automatique sans autorisation applicable.

## Questions ouvertes prioritaires
Ébauche Terre dans Yautja Base ; inventaire complet PR #350 et branches ; classeur Excel réel ; versions Node divergentes ; moteur 3D compatible avec React/Canvas ; droits des fournisseurs ; position de The Isles ; couverture des assets et références ; budget matériel et réseau. Ne pas masquer ces inconnues.

## Reprise après V1.0
La conception initiale est terminée, pas le jeu. Prochaine passe documentaire : matrice de traçabilité réelle des fichiers et IDs, puis spécification détaillée du prototype G0–G4. Ne pas commencer le code tant que l'utilisateur maintient la phase textuelle.

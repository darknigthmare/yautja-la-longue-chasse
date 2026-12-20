# SPEE V3.0 — Consolidation et contrat du prototype

Date : 17 décembre 2026. Statut : spécification, pas implémentation.
Révisions retournées par GitHub : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Recontrôler les branches et commits avant toute intervention.

## Autorité des documents
Les annexes V1 à V2.9 restent applicables. Cette consolidation fixe l'ordre de livraison, pas de nouvelles vérités canoniques. En cas de conflit, conserver les contrats existants vérifiés, documenter la décision et demander arbitrage si elle modifie le gameplay. Yautja Base fournit les identités et sources ; le jeu reste propriétaire des statistiques, sauvegardes et règles locales. Ne jamais inventer une référence ou certifier une fidélité non vérifiée.

## Graphe de livraison
| Gate | Dépendances | Livrable | Acceptation proposée |
|---|---|---|---|
| G00 | aucune | Audit des deux dépôts, Excel, bible, licences, branches et tests | Inventaire des chemins réels, versions et écarts ; baseline reproductible |
| G01 | G00 | Adaptateurs et feature flag SPEE | Mode historique inchangé ; sauvegarde de test migrée sans perte |
| G02 | G01 | Globe et coordonnées | Aller-retour géodésique testé, pôles et antiméridien inclus |
| G03 | G02 | Terrain, streaming et collisions | Tuiles jointives ; parent conservé jusqu'à disponibilité des enfants |
| G04 | G03 | Vol orbital et atmosphère | Descente continue, repli sûr si données indisponibles |
| G05 | G04 | Atterrissage, sortie, retour | Transfert atomique, même identité, aucune duplication |
| G06 | G05 | Jungle Hunter modulaire | FPS/TPS et 2D synchronisés ; références multiangles et pivots validés |
| G07 | G06 | The Isles vertical slice | Zone fictive, biome, bâtiment, PNJ, mission et extraction |
| G08 | G07 | Persistance et QA | Rechargement à chaque étape ; état et inventaire identiques |
| G09 | G08 | World Studio minimal | Édition de point d'intérêt, annulation, validation et export réimportable |
| G10 | G08 | Extensions | Villes, océans, autres mondes, combat spatial, audio avancé selon annexes |

## Scénario de référence
Créer un profil de test séparé. Depuis le hub de clan, sélectionner la Terre sur la carte existante, passer au globe, choisir un point de The Isles dont la position aura été approuvée. Piloter vers la surface, atterrir sur une zone autorisée, sortir du vaisseau, passer FPS/TPS, explorer un bâtiment fictif et accomplir une mission originale de reconnaissance. Revenir au même appareil, décoller et rejoindre l'orbite. Recharger à chaque transition et vérifier l'identité, les objets, la mission, la météo et la position. Répéter avec interruption du réseau et perte du contexte GPU. Aucun combat ni modèle canonique non validé n'est requis pour le premier test technique.

## Critères mesurables candidats
- Coordonnées : erreur aller-retour inférieure à 1 cm en double précision pour les points de test hors singularités ; tester séparément pôles et altitude.
- Rendu : 60 FPS cible desktop, 30 FPS profil réduit ; enregistrer p50/p95/p99 des temps de frame, matériel, résolution et scénario. Ne pas annoncer ces résultats avant mesure.
- Streaming : aucune disparition de terrain sous le joueur ; conserver le parent ou suspendre la progression en sécurité. Tester à 28 000 km/h et horizon 15 s, soit 116,67 km théoriques, sans exiger une résolution maximale sur tout le corridor.
- Persistance : une seule entité joueur et un seul vaisseau par identité ; récompenses idempotentes ; sauvegarde antérieure conservée jusqu'au commit validé.
- Fidélité : captures avant/profil/dos et FPS/TPS, dimensions et références annotées ; aucun placeholder déclaré final.
- Régression : exécuter les scripts réellement disponibles après audit, documenter les échecs préexistants et nouveaux séparément.

## Risques et décisions ouvertes
| Risque | Réponse |
|---|---|
| Données géographiques non licenciées | Registre de provenance et blocage de publication |
| GPU navigateur insuffisant | Profil réduit, prototype mesuré avant choix définitif |
| Échelle astronomique et précision | Double précision logique, repères locaux, carte distincte |
| Sauvegardes historiques | Adaptateur, migration sur copie, rollback |
| Identités en conflit | Mapping stable et rapport de déduplication, aucune fusion silencieuse |
| Position de The Isles inconnue | Paramètre provisoire fictif, validation avant publication |
| Assets 1:1 absents | Placeholder marqué, références et droits avant production |
| Scope excessif | Gates G00–G08 avant extension ; pas de réécriture globale |

## Contrat de reprise
1. Rechercher les derniers commits et PR des deux dépôts, lire les fichiers réels et l'Excel. Ne pas supposer que les chemins proposés existent.
2. Produire un rapport d'écart et une décision d'architecture comparant les candidats de rendu/physique sur un spike mesuré.
3. Créer une branche isolée et un feature flag désactivé par défaut ; préserver les modes existants.
4. Livrer un gate à la fois, tests et captures réelles à l'appui. Toute PR doit préciser sources, fichiers, commandes, résultats, limites et rollback.
5. Mettre à jour la bible, le registre Excel et les références Yautja Base sans écraser les données locales. Ne pas publier de ressources non autorisées.
6. Arrêter la progression si un gate critique échoue ; corriger ou documenter un arbitrage explicite.

## État de livraison
Trois cycles documentaires terminés selon le périmètre prévu. Aucun code modifié, aucun test runtime ni asset 3D produit dans cette passe. Audit Excel, ébauche Terre, licences, page dev, choix moteur et performances ouverts. Prochaine étape recommandée : G00 puis spike G01/G02, ou approfondissement documentaire ciblé des blocages si le développement doit attendre.

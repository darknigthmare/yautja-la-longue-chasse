# SPEE V0.11 — Exploration maritime et sous-marine
Statut : conception, aucun runtime ni benchmark exécuté. 17 décembre 2026.

## Vision et périmètre
Une surface liquide est un environnement navigable, non une texture. Le trajet orbite → atmosphère → surface → immersion → fond → extraction doit conserver le personnage, le véhicule et la mission. Le mode rapide reste disponible. Les appareils non certifiés submersibles restent en surface ou utilisent un véhicule dédié. Les capacités aquatiques Yautja non attestées sont des adaptations originales, pas du canon.

## Données et provenance
GEBCO et ETOPO : relief global ; EMODnet : Europe ; SHOM : France selon produit ; OSM : littoral et ports ; Copernicus Marine : champs océaniques. Vérifier licence, résolution, date, référentiel vertical, droits de redistribution et attribution avant import. Aucun téléchargement ni contrôle de licence effectué ici. Chaque tuile porte source, version, résolution, datum, qualité et indicateur synthétique. Ne pas inférer les intérieurs de sites réels ou reproduire des infrastructures sensibles : employer des installations fictives. Les données manquantes sont générées avec une graine stable. Le fond mondial n'est pas garanti 1:1 au niveau du plongeur.

## Contrat géométrique
Utiliser WGS84/ECEF pour Terre, repère tangent local pour physique. Convertir les altitudes orthométriques et profondeurs au référentiel choisi ; niveau marin moyen distinct des marées. Masque terre/eau cohérent entre tuiles, fleuves et lacs à altitude propre. Éviter les falaises artificielles aux raccords de jeux de données. Le fond simplifié collisionnable reste disponible avant les détails. Les grottes utilisent des volumes locaux distincts du heightfield ; aucune entrée générée sans espace navigable. Pour les autres planètes, rayon, gravité et liquide viennent du profil PLAN.

## Physique et contrôle
Pression absolue approximative p=p_surface+rho*g*profondeur ; sur Terre environ 1 bar supplémentaire par 10 m d'eau de mer. La densité et la gravité sont paramétrables. Flottabilité rho*g*volume déplacé ; traînée dépend de la vitesse relative au courant. Simulation arcade assistée par défaut, expert facultatif. Nage, plongée, remontée, maintien de profondeur, marche sur fond avec équipement adapté. Limites de pression, énergie, respiration et température selon équipement ; avertissements graduels et retour assisté. Ne pas transformer les valeurs de jeu en conseils de plongée réelle. Les liquides extraterrestres ont propriétés et compatibilités propres.

## Rendu et audio
Surface avec vagues, écume, sillage et réflexion adaptative ; transition caméra au niveau de l'eau avec hystérésis pour éviter clignotements. Sous l'eau : absorption spectrale, diffusion, turbidité, caustiques peu profondes, particules, éclairage local et obscurité abyssale. Audio filtré, bulles, moteurs, faune, coque sous contrainte ; sous-titres et indicateurs accessibles. Les visions biomask sont adaptées au milieu ; ne pas supposer que la vision thermique traverse l'eau. Sonar fictif et capteurs dédiés avec portée limitée, provenance à vérifier. Références de gameplay : Subnautica, Below Zero, exploration maritime de Black Flag ; ne pas copier les assets.

## Véhicules et équipements
Embarcation, skiff compatible, capsule flottante, submersible individuel, transport sous-marin, drone d'exploration, combinaison étanche, éclairage, capteur acoustique, propulseur et balise de récupération : candidats originaux à dédupliquer dans Yautja Base. Chaque modèle a enveloppe de pression, autonomie, capacité, animation entrée/sortie, collision, états endommagés et compatibilité avec hangar. Un vaisseau spatial n'est pas automatiquement amphibie. Conserver IDs, inventaire et dégâts lors du changement de milieu. Si un véhicule est abandonné, sa position et son état restent enregistrés.

## Biomes et gameplay
Littoral, estuaire, récif, forêt de kelp, plateau continental, pleine eau, canyon, sources hydrothermales, abyssal, fosse hadale, grotte et lac. Profils de faune par profondeur, température, salinité, lumière et ressources. Les animaux distants sont agrégés ; les individus suivis conservent leur identité. Missions fictives : recherche d'épave, récupération de trophée ancien, sauvetage de compagnon, exploration de ruine, observation de faune, enquête sur balise perdue. The Isles : récifs et traversées entre îles, grottes et épaves originales, mêmes sauvegardes selon contrat ISL. Les lieux canoniques exigent références multiples et continuité identifiée.

## Streaming et persistance
Quadtree/cube-sphere commun avec GEO/PLAN ; tuiles bathymétriques et maillage de surface indépendants. Précharger couloir de navigation selon vitesse, profondeur, délai p95 et marge de freinage ; annuler demandes obsolètes. Priorité collisions, volume d'eau, issue sûre, puis détails visuels. Budgets OPT partagés, pas additionnés. Dégrader particules, reflets et faune décorative avant la physique. En panne réseau, conserver terrain sûr et proposer retour ou arrêt assisté. Sauvegarder bodyId, epochId, coordonnées, datum, profondeur, véhicule, état de survie, inventaire, mission, seed/version et deltas. Écriture transactionnelle ; reprise valide la collision et l'état du véhicule, sans duplication d'objets.

## Lots et critères d'acceptation
| ID | Priorité | Livraison et preuve |
|---|---|---|
| MAR-01 | P0 | Audit sources, licences et IDs existants ; manifeste traçable |
| MAR-02 | P0 | Conversion datum et raccord côte/fond ; tests de continuité |
| MAR-03 | P0 | Volume liquide et collision de secours ; aucune traversée du fond |
| MAR-04 | P1 | Nage, flottabilité et pression ; tests à plusieurs gravités |
| MAR-05 | P1 | Transition surface/immersion sans clignotement caméra |
| MAR-06 | P1 | Rendu et audio sous-marins avec profil mobile |
| MAR-07 | P1 | Véhicule submersible original ou sourcé ; entrée/sortie et dégâts |
| MAR-08 | P2 | Biomes et faune ; stabilité de graine et population |
| MAR-09 | P2 | Grottes et épaves fictives ; accès et sortie vérifiés |
| MAR-10 | P1 | Raccord The Isles ; trajet aller-retour et sauvegarde |
| MAR-11 | P1 | Streaming prédictif ; panne réseau et budgets mesurés |
| MAR-12 | P1 | Persistance ; reprise interrompue sans duplication |
| MAR-13 | P2 | Liquides extraterrestres et compatibilités équipement |
| MAR-14 | P0 | QA, preuves 16:9, Excel et bible ; statut réel de chaque lot |

## Tranche verticale recommandée
Zone côtière fictive de The Isles : survol, amerrissage d'un appareil compatible, transfert vers submersible, plongée sur récif, récupération d'un objet, retour, décollage et sauvegarde. Tester cache froid/chaud, perte réseau, perte contexte GPU, changement de perspective, reprise après interruption, faible autonomie, profondeur limite, 30 minutes de navigation. Mesurer temps de frame p50/p95/p99, RAM, ressources GPU estimées, latence tuiles et collisions manquantes. Objectifs OPT 30/60 FPS, non mesurés. Produire captures réelles seulement après implémentation.

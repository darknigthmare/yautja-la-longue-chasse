# SPEE V7.4 — Exploration aquatique immersive

Statut : conception, aucun code ni test runtime. Sources vérifiées : Yautja Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Registre natif : app/game/data/islesSouterrainsV2.json. Compléments : Hydrologie V42, Maritime, Gravité V23, Pilotage V71.

## Compatibilité native
Conserver wadeMax 0.6, swimMax 1.4, wadeMoveFactor 0.75, swimMoveFactor 0.5 dans le mode historique ; ne pas interpréter swimMax comme limite physiologique. Égouts 4–9 m sous surface, inondation maximale 2.5 m ; karst 6–40 m, inondation maximale 3 m ; parking 1.8 m, mine 3 m, galerie 2 m, service 1.5 m ; bunker et lave 0. Pluie 0.4, orage 0.8, tempête 1 : coefficients natifs, formule à vérifier. Les exclusions marais et mangroves/récifs concernent la génération de souterrains V2, pas l'interdiction de nager. Préserver les liens verdant-caves et egouts-downtown.

## Gameplay proposé
États : sec, gué, nage surface, immersion, plongée, remontée, sortie, véhicule, urgence. Transitions avec hystérésis, animation, contrôle de collision et même identité. Nage FPS/TPS, propulsion selon équipement, orientation libre, sortie sur rive ou échelle, embarquement physique. Pas de capacité respiratoire canonique inventée : profils par morphologie et équipement, autonomie configurable à valider. Biomask : visibilité, étanchéité, sonar éventuel original explicitement marqué, dommage et alertes. Pas de vision thermique à travers toute la masse d'eau. Courants, flottabilité, traînée, vagues, turbidité, réfraction, acoustique, particules, caustiques selon milieu. Pression hydrostatique p=p0+rho*g*h pour liquide homogène ; profil variable intégré si nécessaire. Sur Terre, eau de mer 1025 kg/m³, g=9.81, environ 1 bar supplémentaire par 10 m ; limites d'équipement fictives non fixées. Liquides extraterrestres : densité, viscosité, toxicité, température, compatibilité chimique indépendantes. Pas de nage automatique dans la lave.

## Contrat candidat
AquaticState : entityId, worldKey, fluidId, depthM, velocity, locomotion, oxygenReserve, suitIntegrity, pressurePa, vehicleId, tick. FluidProfile : id, density, viscosity, surfacePressure, temperature, opticalAttenuation, acousticProfile, hazardTags. DiveEquipment : definitionId, instanceId, compatibleFluids, pressureRating, breathingMode, damageState. Les seuils restent des données de gameplay sourcées ou originales, non des affirmations physiologiques. Le moteur de simulation reste autoritaire ; les effets graphiques ne changent pas les collisions.

## Contenu et production
P0 The Shallows : plage, lagon, récif, raie, requin, tortue, sortie sur rive ; rechercher modèles dédiés avant production. P1 Verdant fleuve et grottes, Calder égouts inondés ; conserver accès et identités. P2 Pelagos-M (mission ocean-leviathan) et Thalassa-8 (reconnaissance distincte), épaves, véhicules submersibles et mégafaune. Aucun accès orbital-only transformé en mission. Les habitats aquatiques ne rendent pas automatiquement toute faune chassable. Les compagnons incompatibles restent en sécurité à bord ou sur rive selon règles existantes.

## Streaming et sauvegarde
Précharger bathymétrie et collisions avant immersion, volumes de fluide et sorties ; conserver état de pression, dégâts, équipement, position, véhicule et faune. Reprise à mi-plongée sans duplication de véhicule ni remise à zéro de l'autonomie. Rendu par LOD indépendant de la simulation. Budget expérimental : 30/60 FPS selon profil, à mesurer ; pas de promesse de performance. Audio : filtrage air/eau, coque, radio ; aucune propagation directe dans le vide. Accessibilité : réduction distorsion, alertes visuelles et sonores, assistance remontée facultative.

## Critères ouverts
- AQU-01 : préserver les valeurs natives et tests historiques.
- AQU-02 : transition rive/eau sans téléportation.
- AQU-03 : immersion FPS/TPS cohérente.
- AQU-04 : profondeur et pression calculées dans le bon référentiel.
- AQU-05 : flottabilité et courants par fluide.
- AQU-06 : autonomie et dégâts persistants.
- AQU-07 : biomask compatible et alertes.
- AQU-08 : collisions prêtes avant déplacement.
- AQU-09 : sortie et remontée accessibles.
- AQU-10 : faune et habitats sans substitutions finales incompatibles.
- AQU-11 : véhicule unique et embarquement physique.
- AQU-12 : audio et visibilité par milieu.
- AQU-13 : reprise de sauvegarde en immersion.
- AQU-14 : mesures de performance et captures multivues.
- AQU-15 : droits, provenance, Excel et Bible actualisés.

Blocages : Excel non inspecté, fichiers 3D non audités exhaustivement, physiologie Yautja et capacités sous-marines à sourcer, aucune capture SPEE ni test exécuté. Priorités et contrats proposés. Suite V7.5 : chasse, pistage et analyse des proies.

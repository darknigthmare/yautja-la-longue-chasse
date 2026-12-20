# SPEE V5.5 — Bâtiments et intérieurs visitables

Statut : spécification, non implémentée. Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Derniers commits retournés inchangés.

## Socle natif
Source : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/app/game/data/islesSouterrainsV2.json

| ID | Profondeur m | Lumière | Chaleur | Inondation max m | Liaison max m |
|---|---|---|---|---|---|
| egouts | 4–9 | .05 | .2 | 2.5 | 4500 |
| parking | 3–12 | .4 | .2 | 1.8 | 1200 |
| mine | 15–60 | .03 | .3 | 3 | 3000 |
| galerie | 4–14 | .1 | .35 | 2 | 3000 |
| karst | 6–40 | 0 | .1 | 3 | 3000 |
| bunker | 8–25 | .2 | .2 | 0 | 2500 |
| service | 3–10 | .15 | .3 | 1.5 | 3000 |
| laves | 5–30 | .12 | .9 | 0 | 4000 |

Stamps city/town/suburb → egouts ; mall/stadium/racetrack/parking → parking ; industrial/port/refinery → galerie ; airport/construction/fair/waterpark/geothermal → service ; military-base/prison/polar-station/quarantine-wall/argos-camp → bunker. Respecter les exceptions de zone (2.6 null, 3.2 laves, 4.10 service, 6.9 egouts, I.2 bunker). Pas de réseau automatique marais/mangroves et récifs. Les valeurs sont déclaratives, pas des mesures runtime. Ne pas réinterpréter la chaleur normalisée comme des degrés.

## Générateur
1. Importer empreinte, identifiant, orientation, altitude, source et droits ; ne pas déduire un plan intérieur réel d'une façade. Les intérieurs de bâtiments réels non documentés sont fictifs, sans données privées.
2. Définir enveloppe, niveaux, noyau vertical, pièces, portes, ouvertures et volumes techniques ; résoudre les contraintes de circulation avant le décor. Les pièces ne se chevauchent pas, les escaliers et ascenseurs rejoignent des niveaux valides.
3. Générer architecture par culture et époque : humain résidentiel, commercial, industriel, militaire, médical, agricole, transport ; Yautja forge, repaire, citadelle, chenil, trophées ; Ingénieurs installations attestées ; ruche organique avec passages compatibles. Amengi, Arcturiens, Drukathi : profils inconnus à documenter, extensions originales séparées.
4. Ajouter mobilier, matériaux, éclairage, ventilation, alimentation électrique, eau et acoustique ; accès et permissions distincts de la collision. Les bâtiments historiques documentés utilisent des plans verrouillés, complétés uniquement avec provenance.
5. Produire GLB par modules, collisions simplifiées, navmesh par étage et liens verticaux, volumes de visibilité, sockets de préhension et d'escalade. Les portes et fenêtres ont des états indépendants. Les gabarits Yautja et humains sont testés séparément ; aucune traversée forcée si incompatibilité.
6. Streaming : façade distante, enveloppe proche, étage courant et étages adjacents anticipés, pièces visibles, collision prête avant passage. Une porte ne téléporte pas sauf transition native explicitement conservée. Ascenseur : cabine et occupant dans un référentiel mobile.

## Contrats candidats
```ts
interface BuildingRecord { id:string; worldKey:string; footprint:number[][]; baseHeightM:number; sourceRef:string; continuity:string; seed:string; generatorVersion:string; floorIds:string[] }
interface FloorRecord { id:string; buildingId:string; elevationM:number; roomIds:string[]; portalIds:string[] }
interface Portal { id:string; from:string; to:string; widthM:number; heightM:number; kind:'door'|'stairs'|'lift'|'hatch'|'window'; accessPolicyId:string }
interface BuildingDelta { id:string; buildingId:string; revision:number; portalStates:Record<string,string>; utilityStates:Record<string,string>; removedObjectIds:string[] }
```
Les états sont des deltas versionnés, transactionnels et idempotents ; le rendu n'est pas la source de vérité. Les modifications d'un mur invalident collision, visibilité, acoustique et navigation. Réseau électrique fictif : panne locale, éclairage de secours, ascenseurs et équipements selon leur alimentation ; pas de panne globale arbitraire. Ventilation : connectivité et pression abstraites, sans simulation CFD obligatoire. Eau : réutiliser V4.2 et les règles natives, ne pas inventer une formule de crue.

## Prototype et priorités
P0 : bâtiment fictif côtier à Verdant, deux niveaux, toit, porte, escalier, sortie, sauvegarde et retour au vaisseau. P1 : Calder, immeuble à plusieurs étages et liaison égouts/métro native ; tester ascenseur, panne, pluie, collision et morphologies. P2 : Steelwater, Ember, bunker, grottes, puis forge Yautja et bâtiments DLC documentés. P3 : génération de quartiers complets et infrastructures de civilisations originales. Budgets candidats : un bâtiment détaillé actif, étages adjacents préchargés, maximum mesuré plutôt qu'imposé ; profils PC 60 FPS et mobile 30 FPS à vérifier.

## Critères d'acceptation (tous ouverts)
- BLD-01 : Identifiants natifs et exceptions conservés — ouvert.
- BLD-02 : Empreinte et hauteur cohérentes avec les sources — ouvert.
- BLD-03 : Plans documentés distincts des intérieurs inventés — ouvert.
- BLD-04 : Pièces sans chevauchement ni sortie inaccessible — ouvert.
- BLD-05 : Portes et escaliers raccordés aux collisions — ouvert.
- BLD-06 : Ascenseur conserve occupant et état — ouvert.
- BLD-07 : Gabarits distincts sans clipping bloquant — ouvert.
- BLD-08 : Toit et sous-sol raccordés au terrain — ouvert.
- BLD-09 : Inondation respecte le profil natif — ouvert.
- BLD-10 : Panne et restauration électrique persistantes — ouvert.
- BLD-11 : Destruction invalide navigation et collisions — ouvert.
- BLD-12 : Streaming ne laisse pas tomber le joueur — ouvert.
- BLD-13 : Sauvegarde/rechargement sans duplication — ouvert.
- BLD-14 : Tests de performance PC/mobile mesurés — ouvert.
- BLD-15 : Captures multivues et provenance/licences validées — ouvert.

## Limites
Excel non relu, plans et assets non inventoriés exhaustivement, aucun test ni modèle produit. Les choix de génération et de priorité sont proposés. Prochaine passe V5.6 : vaisseaux et véhicules.

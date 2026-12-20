# SPEE V5.6 — Production des vaisseaux et véhicules modulaires

Statut : spécification, non implémentée. Base 32018b8d, jeu d9d23e0e, vérifiés le 18 décembre 2026. Source native : package.json au commit d9d23e0e. Les scripts ships:audit, ship-interior:export, ship-interior:audit, ship-interior:v22:prepare/export/audit, test:space:v7 à v14 et test:space-map:v14 sont déclarés, non exécutés. Reprendre V17, V37, V38 et V51. Excel non inspecté.

## Identité et production
Un identifiant de catalogue stable par véhicule, une instance persistante par exemplaire. Séparer continuité, variante fonctionnelle, skin, représentation et état. Importer les liens Base sans modifier les statistiques natives. Vérifier les assets existants avant création. Références candidates : Predator 1987, Predator 2, AVP, AVPR, Prey, Badlands, Aliens, Prometheus, Covenant, PHG. Ne pas fusionner les designs de continuités différentes. Mesurer les proportions sur plusieurs vues, marquer chaque dimension comme attestée, estimée ou inconnue. Les intérieurs non visibles sont des reconstructions originales, jamais certifiées 1:1.

## Contrats candidats
```ts
interface VehicleDefinition { id: string; sourceRef: string; continuity: string; representationIds: string[]; dimensionsM: [number,number,number] | null; dimensionEvidence: string; modules: ModuleDefinition[]; portals: PortalDefinition[]; }
interface ModuleDefinition { id: string; parentId: string | null; socket: string; meshId: string; colliderId: string; animationIds: string[]; }
interface PortalDefinition { id: string; fromRoom: string; toRoom: string; clearanceM: [number,number]; pressureBoundary: boolean; }
interface VehicleInstance { id: string; definitionId: string; worldKey: string; poseId: string; moduleStates: Record<string,string>; occupants: string[]; cargoIds: string[]; }
```
Contrats à adapter aux types natifs. Aucun second inventaire autoritaire.

## Pipeline
1. Inventaire par ID et hash, références multiangles, droits et dimensions.
2. Modèle maître métrique GLB, axe et pivot documentés, matériaux PBR, textures KTX2 candidates.
3. Modules indépendants : coque, moteurs, articulations, trains, rampes, sas, cockpit, sièges, armes, capteurs, camouflage, soutes. Variantes de dégâts et LOD sans changer les sockets.
4. Plan intérieur : graphe pièces/portes/ascenseurs, volumes de pression, dégagements pour morphologies, raccord exact des ouvertures extérieures. Contrôler intersections et épaisseur de coque. Pas de pièces impossibles à loger sans exception explicitement documentée.
5. Colliders simplifiés, navigation, sièges et points d'interaction. Véhicules terrestres : roues/chenilles, suspension, pente ; aquatiques : flottabilité et tirant d'eau ; aériens : enveloppe de vol ; spatiaux : référentiel local mobile, propulsion et contrôle. Ne pas imposer une physique commune à toutes les classes.
6. Export des sprites dédiés aux vues natives ; préserver leurs originaux. Raccord des couleurs et dommages via ID partagé.

## Transitions et persistance
Cockpit et passagers utilisent le référentiel du véhicule. Entrée et sortie transactionnelles, contrôle de disponibilité du sol/collider, transfert unique de l'autorité du mouvement. Sauvegarder siège, pièce, position locale, véhicule, cargo et état des modules. Retour après rechargement sans duplication. Éjection facultative seulement si équipement et environnement compatibles ; capsule et véhicule distincts. En cas de perte du véhicule, appliquer les règles natives de campagne, prévenir le joueur, ne pas recréer gratuitement l'instance. Les exercices RTS restent isolés.

## Prototype P0
Réutiliser le vaisseau de clan et ses intérieurs V21/V22 comme référence, vérifier les fichiers et dimensions. Un cockpit, un sas, une rampe et une zone de stockage raccordés au modèle extérieur. Parcours : vaisseau en orbite -> cockpit -> approche The Isles/Verdant -> atterrissage -> sortie -> retour -> décollage. Recharger à chaque transition. Tester un véhicule terrestre original de The Isles ensuite, puis capsule, véhicule aquatique et autres vaisseaux documentés. Les dimensions et capacités non attestées restent candidates.

## Critères ouverts
| ID | Validation attendue |
|---|---|
| VHC-01 | Identité stable et provenance |
| VHC-02 | Audit des assets existants avant création |
| VHC-03 | Silhouette multiangle et échelle documentées |
| VHC-04 | Intérieur compatible avec enveloppe extérieure |
| VHC-05 | Pivots et sockets stables entre LOD |
| VHC-06 | Collisions et dégagements par morphologie |
| VHC-07 | Cockpit et sièges sans duplication |
| VHC-08 | Atterrissage et sortie sur sol chargé |
| VHC-09 | Retour au même véhicule après sauvegarde |
| VHC-10 | Pression et sas raccordés aux règles natives |
| VHC-11 | Dégâts et réparations persistants |
| VHC-12 | Éjection et capsule selon compatibilité |
| VHC-13 | Synchronisation des représentations 2D/3D |
| VHC-14 | Tests natifs et budgets PC/mobile mesurés |
| VHC-15 | Aucun transfert non autorisé depuis RTS |

Tous ouverts. Aucun modèle, benchmark ou test runtime réalisé. Choix de formats et prototype proposés. Prochaine passe V5.7 : animations, IK et locomotion.

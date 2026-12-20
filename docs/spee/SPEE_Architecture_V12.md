# SPEE V1.2 — Architecture logicielle
Statut : spécification proposée, non implémentée. 17 décembre 2026.

## Frontières et responsabilités
Le référentiel Yautja Base fournit provenance et correspondances, jamais les statistiques de combat. Le jeu actuel reste propriétaire des inventaires, missions, progression et sauvegardes. SPEE possède les coordonnées physiques, les tuiles et la simulation 3D. Un adaptateur transactionnel arbitre les transferts. Le rendu ne modifie jamais directement la sauvegarde. Les workers produisent des données transférables, sans accès direct aux objets UI.

## Arborescence candidate
Sous app/game/spee : core (identités, horloge, événements), coordinates (repères), universe (catalogue physique), terrain (cube-sphere), streaming (priorités, cache), atmosphere, ocean, vehicles, characters, simulation, renderer, persistence, adapters, ui, diagnostics. Confirmer les conventions du dépôt avant création. Les modules métier ne dépendent ni de React ni de WebGPU. Le renderer consomme un snapshot immuable et expose ses capacités. Le backend WebGL2 peut dégrader les effets sans changer les règles du jeu.

## Contrats TypeScript proposés
```ts
type Vec3 = readonly [number, number, number];
type Frame = 'body-fixed' | 'body-inertial' | 'system-inertial';
interface Pose { frame: Frame; anchorId: string; positionM: Vec3; orientation: readonly [number,number,number,number]; velocityMps: Vec3; tick: number }
interface WorldKey { bodyId: string; continuityId: string; epochId: string; generatorVersion: string; seed: string }
interface TileKey { world: WorldKey; face: 0|1|2|3|4|5; level: number; x: number; y: number; layer: string; datasetVersion: string }
interface AssetLink { localId: string; referenceIds: readonly string[]; variantId: string; rigId?: string; provenance: string }
interface Transfer { transactionId: string; expectedRevision: number; sourceMode: string; targetMode: string; entityId: string; destination: Pose; world: WorldKey }
interface DomainEvent { eventId: string; tick: number; schemaVersion: number; entityId: string; kind: string; payload: unknown }
```
Validation runtime obligatoire : nombres finis, quaternion normalisé, tick entier non négatif, indices de tuiles dans [0,2^level), identifiants non vides et références résolues. Les unités sont explicites, radians pour calcul interne et degrés uniquement aux frontières documentées. Ne pas convertir les coordonnées normalisées de galaxyRegistry en mètres sans profil physique.

## Coordonnées et temps
Terre : WGS84 ECEF en float64, repère ENU local, datum vertical explicite. Autres mondes : ellipsoïde ou sphère paramétrée, rotation et repère inertiel documentés. Le GPU reçoit des coordonnées relatives à la caméra en float32. Recentrage atomique de la caméra, collisions, particules et audio ; aucune modification des coordonnées sauvegardées. L'horloge de jeu existante reste autorité ; simulation fixe candidate à 30 Hz, interpolation visuelle indépendante, rattrapage borné. Aucun temps mural implicite.

## Streaming et cycle de vie
Demandée → téléchargée/générée → décodée → prête CPU → prête GPU → active → évincée. Priorité à la collision proche et au corridor prédit ; annulation par génération de requête ; résultat obsolète ignoré. Une tuile parent reste visible jusqu'à disponibilité des enfants. Cache CPU/GPU séparé avec budget mesuré. Les workers utilisent messages versionnés, ArrayBuffer transférables et files bornées. Aucun secret GitHub dans le navigateur.

## Transactions et événements
Préparer le transfert, vérifier la révision, réserver les ressources, enregistrer l'intention, activer la destination, valider une seule fois. En cas d'échec restaurer la source. Journal idempotent par transactionId ; pas de double récompense ni duplication d'objet. Les événements critiques sont persistés ; télémétrie et animation restent éphémères. Les DLC et modes indépendants conservent leurs namespaces. Les snapshots sont versionnés, contrôlés et migrés sur copie.

## Tests et critères d'acceptation
- ARCH-01 : inventaire des modules réels et graphe de dépendances, aucune boucle métier/rendu.
- ARCH-02 : adaptateur Base hors ligne, snapshot épinglé et SHA vérifié ; ID inconnu toléré.
- ARCH-03 : aller-retour géodésique et passage de repère sans saut visible ; tests pôles et antiméridien.
- ARCH-04 : simulation déterministe pour même graine et tick ; comparer deux exécutions.
- ARCH-05 : annulation et ordre inversé des résultats workers sans activation obsolète.
- ARCH-06 : transfert interrompu à chaque étape ; reprise sans perte ni duplication.
- ARCH-07 : perte de contexte GPU ; restauration ou retour au mode existant.
- ARCH-08 : régression des sauvegardes, The Isles, carte galactique, PIT et guerre des clans.
- ARCH-09 : profilage CPU/GPU, mémoire et latence sur matériel réel ; aucune promesse FPS sans mesure.
- ARCH-10 : prototype orbite-sol-retour, capture 16:9 et journal des preuves.

## Décisions ouvertes
Choix bibliothèque 3D, moteur physique, format des tuiles, stratégie de stockage et fréquence de simulation à valider par prototype. Ne pas ajouter de dépendance lourde avant comparaison. Audit Excel, branches et ébauche Terre toujours ouvert. Aucun code ni test exécuté dans cette passe documentaire.

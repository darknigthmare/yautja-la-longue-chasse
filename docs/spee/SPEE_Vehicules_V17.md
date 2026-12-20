# SPEE V1.7 — Combat spatial et véhicules

Statut : spécification candidate, aucun code ni asset produit. 17 décembre 2026. Commits retournés : Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Réutiliser les annexes V0.3, V0.5, V0.11, V0.12, V0.13 et V1.2.

## Identités et provenance
Réutiliser les IDs locaux et les correspondances snapshot-v1. Capsule 1987 `yautja-film-drop-pod-1987`, vaisseau mère `yautja-film-mothership-1987`, vaisseau P2 `yautja-film-ship-p2` : références partielles, pas de dimensions certifiées. Blade Fighter NECA : distinguer fonctions du jouet et capacités diégétiques. Les appareils Apex originaux ne deviennent pas canoniques. Comparer plans, silhouettes, cockpit et animations à plusieurs sources avant validation. Les données manquantes sont explicitement originales.

## Boucle jouable
Hangar → embarquement → contrôle manuel ou assisté → rencontre spatiale fictive → résolution (évitement, dialogue, combat arcade) → réparation ou amarrage → retour. Garder la carte actuelle et les missions 2D disponibles. Les transitions FPS/TPS ne changent ni la pose physique ni le propriétaire du véhicule. Les gros vaisseaux disposent d'un poste de commandement, pas nécessairement d'un pilotage de chasseur.

## Modèle de simulation
Un véhicule possède un référentiel, une pose en double précision, une masse, un profil de propulsion et des capacités par milieu. Simulation fixe avec interpolation visuelle, limites d'accélération configurables. Assistance au vol optionnelle, pas de promesse de physique orbitale réaliste pour les technologies fictives. Les collisions sont résolues dans un référentiel local. Les changements de milieu contrôlent la compatibilité (vide, atmosphère, sol, liquide). Les dégâts arcade sont associés à des composants abstraits : coque, énergie, propulsion, capteurs, bouclier si attesté, modules de service. Aucun transfert automatique des stats de figurines.

## Contrats candidats
```ts
type VehicleMedium = 'vacuum' | 'air' | 'ground' | 'water';
interface VehicleState { id: string; definitionId: string; ownerId: string; frameId: string; energy: number; revision: number; componentHealth: Record<string, number>; occupantIds: string[]; cargoIds: string[]; }
interface VehicleTransfer { transactionId: string; actorId: string; fromVehicleId: string | null; toVehicleId: string | null; expectedRevision: number; }
```
Réutiliser Pose et WorldKey de V1.2 ; ne pas créer un second registre d'inventaire. Valider les références, capacités, valeurs finies et bornes avant écriture. Une transaction d'embarquement est atomique et idempotente ; en cas d'échec, l'état antérieur est conservé.

## Équipages et hangars
Pilote, navigateur, technicien, soigneur et responsable du hangar sont des rôles candidats, non une hiérarchie canonique. Les PNJ occupent des sièges et compartiments identifiés ; les compagnons gardent leur identité. Amarrage par points d'attache compatibles, vérification des volumes et des portes. Abordages limités aux scènes fictives et règles du jeu, avec transitions de pression et accès validés. Évacuation vers un emplacement sûr en cas de perte du véhicule ; conséquences et pertes annoncées selon les règles de difficulté. Les véhicules transportés gardent leur inventaire et leur état.

## Customisation
Modules indépendants : coque, cockpit, propulseurs, capteurs, équipements, peinture, glyphes, accessoires. Chaque montage vérifie sockets, gabarit, masse et capacités. Variantes de couleur séparées des nouveaux modèles. Synchroniser représentations 2D/3D par AssetLink. Les modifications affectant une silhouette canonique sont des variantes originales. Réparation via services existants, coût et temps configurables, pas de duplication de ressources.

## Lots et recettes
- VEH-01 — Identités : IDs existants préservés, ambiguïtés signalées.
- VEH-02 — Pilotage : Même pose après changement de caméra.
- VEH-03 — Combat arcade : Résolution déterministe et sans récompense dupliquée.
- VEH-04 — Composants : Dégâts bornés et effets cohérents.
- VEH-05 — Amarrage : Volumes compatibles et état restauré après annulation.
- VEH-06 — Équipages : Occupants uniques après transfert.
- VEH-07 — Hangars : Véhicules transportés persistants.
- VEH-08 — Abordages fictifs : Transitions validées et récupération en cas d’échec.
- VEH-09 — Multimilieu : Refus explicite des milieux incompatibles.
- VEH-10 — Customisation : Sockets et variantes validés.
- VEH-11 — Réparation : Transaction atomique, inventaire conservé.
- VEH-12 — Trafic distant : Identité stable entre agrégat et rendu.
- VEH-13 — QA : Parcours complet, captures 16:9 et mesures réelles.

## Blocages
Audit exhaustif des scripts ships:audit, intérieurs V21/V22, tests space et Excel non réalisé. Aucun benchmark ni capture SPEE. Choix de classes, composants et contrats à confirmer. Prochaine passe V1.8 : missions dynamiques.

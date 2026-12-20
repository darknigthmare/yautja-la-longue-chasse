# SPEE V2.3 — Gravité, physique et collisions
17 décembre 2026 — spécification candidate, non implémentée.

## Révisions
Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Derniers commits retournés inchangés. Aucun nouvel audit de fichiers ni test runtime. Lire V0.3, V1.2, V2.1 et V2.2 avant implémentation.

## 1. Référentiels
SI, ECEF double précision et ENU local. Gravité centrale a = -GM r / |r|³ hors corps ; modèle intérieur distinct si nécessaire. Pour Terre, modèle ellipsoïdal et gravité locale approximée au premier prototype. Ne pas déduire GM des rayons normalisés de la carte actuelle. Séparer accélération gravitationnelle et accélération ressentie. En orbite, la microgravité résulte de la chute libre, non de l’absence de gravité. Les champs artificiels sont des volumes fictionnels versionnés, avec priorité explicite et transition bornée. Aucun champ canonique sans référence.

## 2. Contrats candidats
```ts
type Vec3 = readonly [number, number, number];
interface GravitySample { frameId: string; accelerationMps2: Vec3; sourceId: string; tick: number }
interface PhysicsBody { entityId: string; massKg: number; colliderId: string; frameId: string; velocityMps: Vec3; mode: 'dynamic'|'kinematic'|'static' }
interface GravityVolume { id: string; frameId: string; priority: number; accelerationMps2: Vec3; blendWidthM: number }
interface Contact { a: string; b: string; normal: Vec3; impulseNs: number; tick: number }
```
Réutiliser Pose et WorldKey de V1.2 ; ne pas créer de seconde autorité de sauvegarde. Valider unités, valeurs finies, masse positive et référentiels. Les événements de contact ne sont pas des transactions de récompense.

## 3. Simulation
Pas fixe candidat 1/60 s, interpolation visuelle, maximum de sous-pas borné ; ralentir la simulation plutôt que spirale de rattrapage. CCD pour objets rapides ; broadphase locale, narrowphase selon formes. Tester Rapier/WASM et alternatives sur navigateur et desktop avant choix. Déterminisme interplateforme non garanti : sauvegarder états autoritaires et événements. Les tuiles non chargées ne deviennent jamais un sol invisible ; retenir la dernière surface sûre ou interrompre la transition. Les colliders doivent être prêts avant le rendu interactif. Origine flottante atomique incluant joints, vitesses, caches de contacts, audio et caméra.

## 4. Locomotion et morphologies
Capsule et volumes articulés par gabarit, pieds alignés à la normale locale, IK limitée, marche sur pente et marches calibrées. Jungle Hunter étalon puis Super Predator. Pas de réduction de taille pour franchir une porte. Bond balistique idéal h=v²/(2g), durée 2v/g à hauteur identique ; en microgravité utiliser propulsion et inertie, pas cette formule. Assistance de réception, animation adaptée, limites gameplay explicites. Dégâts de chute liés à vitesse relative de contact et équipement ; pas de seuil universel canonique. Tester escalade, Predkour, nage, montures, prothèses et transitions FPS/TPS.

## 5. Vaisseaux et EVA
Repère local mobile : conserver vitesse tangentielle et rotation du parent à la sortie, transformer pose et vitesse lors du changement de repère. Un seul propriétaire physique. Gravité artificielle configurable par compartiment, bottes magnétiques fictionnelles si équipement compatible. EVA avec commandes 6 axes, assistance de stabilisation, autonomie et retour assisté. Dépressurisation stylisée dans compartiments fictifs, sans modèle d’ingénierie réel. Arrimage par contraintes validées, aucun téléport non documenté. Test sortie puis retour à un appareil mobile.

## 6. Liquides et contacts
Flottabilité selon volume immergé et densité, traînée relative au courant, transition air/eau avec hystérésis. Matériaux de contact : friction, restitution, bruit, traces. Colliders simplifiés indépendants du mesh visuel ; collision terrain stable lors du changement LOD. Dégâts et débris plafonnés ; persister uniquement les changements significatifs. Les objets distants passent en simulation agrégée, pas de physique rigide globale.

## 7. Lots et critères de sortie
| ID | Travail | Acceptation |
|---|---|---|
| PHY-01 | Audit runtime | Inventaire des contrôleurs et tests existants |
| PHY-02 | Gravité | Accélération analytique vérifiée sur trois mondes |
| PHY-03 | Repères | Aller-retour pose/vitesse sans perte significative |
| PHY-04 | Pas fixe | Même scénario à 30/60/120 FPS dans tolérance documentée |
| PHY-05 | Collisions | Pas de traversée au régime de vitesse validé |
| PHY-06 | Terrain | Aucune chute au raccord LOD ou tuile absente |
| PHY-07 | Morphologies | Deux gabarits franchissent uniquement les passages compatibles |
| PHY-08 | Bonds | Courbes analytiques puis animations validées |
| PHY-09 | EVA | Sortie et retour sans duplication ni saut de vitesse |
| PHY-10 | Gravité artificielle | Transition stable entre compartiments |
| PHY-11 | Liquides | Flottabilité et transitions cohérentes |
| PHY-12 | Persistance | Reprise après interruption sans duplication |
| PHY-13 | Profilage | Mesures CPU et mémoire sur profils cibles |
| PHY-14 | QA | Captures et rapport de parcours complet |

## 8. Références et décisions ouvertes
PHG pour bonds et morphologies, AVP pour locomotion FPS, Star Citizen et Space Engineers pour ergonomie EVA ; références externes à collecter et dater, pas d’assets copiés. Choix moteur, seuils de collision, gravité des mondes fictifs, budgets et tolérances à valider. Excel et ébauche Terre non audités. Aucun code ni asset produit. Prochaine passe V2.4 : biomes avancés.

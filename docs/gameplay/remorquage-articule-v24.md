# V24 — Remorquage articulé Yautja : emprise, chocs et état d'attelage

**Yautja — La Longue Chasse** · prototype original de jeu, PR #269 · décembre 2026.

**État :** code V24 et tests ajoutés sur la branche de travail. Ne pas présenter ces silhouettes SVG ni le modèle 2D déterministe comme une reconstitution des mécaniques ou des véhicules de Predator à l'identique. La véritable validation CI, la QA navigateur, les assets et animations UHD 1:1 restent à confirmer.

## Continuité du clan et de la récupération V23

La V24 ne débloque aucune coque et ne crée pas de récompense. Le départ exige **toujours** le droit de récupération accordé par le maître des Forges d'origine, le trophée témoin, un rang Blooded, l'accès régulier au clan, le Trophy Carrier personnel, son état de réparation et sa réserve énergétique. La carcasse est **un transport ordinaire original du fan-game**, jamais celui d'un personnage cinématographique, d'un Yautja vivant, d'un héritier reconnu ou d'un clan allié. Le joueur récupère un bien sans propriétaire attesté par une *coutume propre au clan du jeu*, non par une « loi universelle du Codex Yautja ».

La fin de mission reste également inchangée : **restitution définitive** au clan sans châssis/XP/argent fictifs, ou **réimmatriculation privée payante** de 210 Marques, véhicule reçu à 20 % de condition et 5 % d'énergie, nécessitant réparations et recharge séparées.

## Problème de V23

Le porteur de trophées mesure 3,4 m de long dans le catalogue original du jeu ; la moto endommagée mesure 4,2 m. V23 affichait un remorquage **à l'extérieur** du porteur et réduisait l'accélération, la vitesse, le braquage et le freinage sous 150 kg, mais les contacts de la remorque avec les obstacles n'étaient pas séparés de ceux de son tracteur. Le dessin suivait la direction de la machine, au lieu de conserver son propre angle de lacet en virage.

## Mécanique intégrée V24

| Élément | Règle dans le moteur |
| --- | --- |
| Préparation | Le châssis du porteur et ses droits/provenance sont validés par les transactions V23 |
| Arrimage | Au deuxième repère de la route `derelict-haul`, immobilisation et capacité de charge native de 150 kg |
| Position | Point d'attelage situé derrière le porteur, centre de la carcasse en arrière du pivot |
| Articulation | `towV24.heading` suit `vehicleHeading` avec vitesse angulaire maximale **1,35 rad/s**, sans téléportation de l'angle |
| Emprise de remorque | Rectangle orienté **118 × 50 unités de piste**, indépendamment du point central de la machine |
| Collision | Projections SAT avec les boîtes de terrain/roches, limites extérieures et enveloppes des convois PNJ |
| Blocage | Si la remorque rencontre un obstacle, le tracteur stoppe sa translation, sans ajouter artificiellement des kilomètres |
| Dégâts | `towV24.integrity` diminue lors des chocs à vitesse suffisante ; la coque porteuse et le compteur d'impacts restent également affectés |
| Accomplissement | Le rapatriement ne peut être reconnu si l'intégrité de la remorque est inférieure à **35 %** |
| UI | Attelage SVG articulé, carcasse plus longue que le porteur, indication visuelle d'état de la remorque |
| Sauvegarde | `MobilityCourseState.towV24` facultatif, disponible sur la route V23 après chargement ; preuve d'intégrité conservée dans `recovered.towIntegrityV24` lorsque disponible |
| Compatibilité | Anciennes sauvegardes V1/V20/V21/V22 et parcours V23 sans `towV24` restent lisibles. Un parcours V23 chargé hérité initialisera son attelage au prochain pas moteur. |

**Équilibrage original proposé :** longueur 118 unités, largeur 50, position du crochet 52 unités derrière le conducteur, distance crochet-centre 87 unités, vitesse de pivot 1,35 rad/s et seuil de 35 % d'intégrité. Ce sont des valeurs relatives au canvas 2D, **pas** des dimensions officiellement publiées dans les films ou les jeux.

Le moteur calcule la projection et ses contacts dans `app/game/systems/mobility/towRigV24.ts`, tandis que `course.ts` conserve le pas déterministe à 1/60 s et l'économie de conduite existante. Les dégâts de remorque sont **distincts** des quatre modules du porteur. Aucun nouveau `OwnedMobility` n'existe jusqu'à l'expertise et au paiement de la V23.

## À ne pas annoncer comme terminé

- La collision est une **boîte orientée 2D** : pas un corps composé à suspension indépendante, roues mobiles ou pivots 3D.
- La fidélité 1:1 des références films/comics/NECA/PHG et la production des vrais sprites restent **à faire** : porteur en plusieurs angles, châssis de remorque articulé, supports et sangles, véhicule entier endommagé, couches indépendantes, VFX et SFX.
- Pas de dégâts indépendants des roues, pas de rechange de chaînes, pas d'animation de chargement cinématique, pas de poursuites PNJ de récupération sur les routes libres.
- La V24 n'installe pas de garage de Clan Ship, n'autorise pas de transport orbital et ne crée pas de droit sur les biens des autres clans.
- Le retour sur la carte régionale géante du monde natal reste à raccorder : la route V24 est pour l'instant une zone de conduite instanciée.

## Vérification de bout en bout

- `tests/mobility-articulated-tow-v24.test.mjs` : sept cas sur géométrie indépendante, collisions du rectangle, convois, chargement, intégrité, reconnaissance de retour, lecture des sauvegardes anciennes et cohérence de la scène.
- `tests/mobility-derelict-clan-v23.test.mjs` : le parcours complet, les droits de clan, la restitution et la facture n'ont pas changé ; l'angle d'arrimage du test représente désormais un véhicule réellement orienté dans le ravin.
- `.github/workflows/yautja-vehicle-livery-v20.yml` : Node V20–V24, Next typegen, TypeScript intégral et lint ciblé du nouveau moteur.
- QA navigateur restant à mener : conduite clavier/manette avec remorque engagée, freinage au point de chargement, mur et convoi, réglage de la caméra, arrêt propre du remorquage, conflit multi-onglet, sauvegarde/reprise avec `towV24`, refus de restitution ou commission après exil.

Le système V24 n'est **pas fusionné ni déployé** par le seul fait que ces fichiers existent. La CI doit terminer sur le dernier SHA sans annulation.

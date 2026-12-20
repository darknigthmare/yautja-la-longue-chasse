# SPEE V5.7 — Animations, IK et locomotion

Statut : conception non implémentée, 18 décembre 2026. Base 32018b8d, jeu d9d23e0e. Source native : [hunterSpriteMotion.test.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/tests/hunterSpriteMotion.test.ts). Le test décrit 5/3/10 ticks pour le léger Jungle Hunter, phases indépendantes du rendu, clips orientés et postures distinctes. Tests non exécutés. Excel non inspecté. Ne pas transférer ces durées au combat 3D sans validation.

## Architecture
Simulation autoritaire à pas fixe candidat 60 Hz, rendu interpolé indépendant. Machine à états locomotion sol/air/eau/escalade/EVA/monture/véhicule, couches additive regard, respiration, visée, mandibules. Root motion proposé pour actions verrouillées, mouvement piloté par simulation pour marche et course. Une seule source de déplacement par état. Événements de contact et consommation d'objets idempotents. Les clips 2D restent indépendants et les fenêtres PIT intactes.

```ts
interface MotionClip { id: string; rigId: string; actionId: string; durationTicks: number; loop: boolean; rootPolicy: 'simulation'|'clip'; markers: {tick:number; eventId:string}[]; sourceRefs:string[]; status:'candidate'|'reviewed'|'validated'; }
interface LocomotionState { actorId:string; mode:string; actionId:string; elapsedTicks:number; gravityFrameId:string; supportId:string|null; velocityMps:[number,number,number]; }
interface ContactTarget { socketId:string; positionLocalM:[number,number,number]; normal:[number,number,number]; supportId:string; }
```

## Catalogue de mouvements
Repos, marche, course, sprint, accroupi, reptation, strafe, virage, freinage, chute, réception, saut chargé, franchissement, escalade, Predkour, nage surface/profondeur, EVA, embarquement, siège, monture, attaques, parade, esquive, visée, rechargement, masque, medicomp, trophée, vocalisations, interaction portes et échelles. Décliner par rig et équipement. Jungle Hunter étalon puis Super Predator, Feral, Upgraded, quatre bras, humains et compagnons. Ne pas appliquer un rig bipède aux quadrupèdes.

## IK et contact
Raycasts vers sol, normales filtrées, ajustement bassin borné, pieds verrouillés dans le repère du support mobile pendant appui. Résolution jambes deux os, mains sur poignées et branches, cibles accessibles selon longueur des membres. Désactiver IK si cible invalide, en chute ou hors portée; transition pondérée. Pas de correction qui traverse un collider. Pour Predkour : graphe de prises validées, trajectoire et capsule balayées, sortie sûre si branche détruite. Gravité locale et vitesse initiale déterminent trajectoire; animation suit la simulation, pas l'inverse. En EVA utiliser repère du vaisseau et points d'ancrage. Montures : synchroniser phase et selle, vérifier dégagement à la descente.

## Secondaire et équipements
Dreadlocks en chaînes contraintes avec collisions tête/épaules/armure, limites de mouvement et remise à zéro lors des téléportations autorisées. Trophées, tissus et câbles séparés. Mandibules articulées avec limites morphologiques, masque interdit si collision non résolue. Plasmacaster pivots yaw/pitch et limites, visée indépendante du torse. Prothèses : profil de mobilité et animations spécifiques, pas de simple recoloration. Événements SFX pas selon matériau, vocalisations et bruit du masque raccordés à V27. Préserver état équipement entre FPS/TPS/2D.

## Production et budget
Références multiples PHG, Concrete Jungle, films et figurines pour anatomie, mouvements filmés pour cinématique. Documenter source, continuité, timecode si disponible, droits, rig, échelle, poses clés, asymétrie. Export GLB, clips nommés, contacts et pivots vérifiés. Retarget seulement entre rigs compatibles; clips dédiés sinon. Cibles initiales expérimentales : 1 joueur IK complet, 8 PNJ proches IK simplifié, 24 animations distantes sans IK, mise à jour secondaire 30/15 Hz selon LOD; mesurer CPU/GPU, ne pas annoncer FPS. Réduire secondaire avant logique de combat.

## Prototype
Verdant : Jungle Hunter marche sur pente, grimpe sur branche, bondit, atterrit, retire masque, remonte rampe et rejoint siège. Sauvegarder/recharger à chaque transition stable. Ajouter Super Predator et compagnon quadrupède après validation. Comparer captures de face/profil/dos/FPS et contacts image par image. Pas de nouveau modèle ni test runtime dans cette passe.

## Critères ouverts
- ANIM-01 — Ticks PIT inchangés et tests natifs passants : ouvert.
- ANIM-02 — Clips et rigs identifiés sans substitution silencieuse : ouvert.
- ANIM-03 — Pas de double root motion : ouvert.
- ANIM-04 — Pieds stables sur pente et plateforme mobile : ouvert.
- ANIM-05 — Mains alignées sur prises et armes : ouvert.
- ANIM-06 — Trajectoire de bond cohérente avec gravité : ouvert.
- ANIM-07 — Predkour sans traversée de collision : ouvert.
- ANIM-08 — Transition eau/sol/EVA sûre : ouvert.
- ANIM-09 — Dreadlocks et trophées sans pénétration majeure : ouvert.
- ANIM-10 — Mandibules et biomask compatibles : ouvert.
- ANIM-11 — Plasmacaster respecte limites articulaires : ouvert.
- ANIM-12 — Monture et descente synchronisées : ouvert.
- ANIM-13 — Événements sonores et objets sans duplication : ouvert.
- ANIM-14 — Sauvegarde et changement de vue préservent identité : ouvert.
- ANIM-15 — Captures multiangles et mesures de performance archivées : ouvert.

Suite V5.8 : optimisation multiplateforme et budgets mesurés.

# SPEE V4.5 — Archéologie extraterrestre
Statut : conception, non implémentée. 17 décembre 2026.

## Sources et priorité native
- Yautja Base commit 32018b8d4240b2ec550cffc3c40d43a3d111c01f : [catalogue des lieux](https://github.com/darknigthmare/Yautja_Base/blob/32018b8d4240b2ec550cffc3c40d43a3d111c01f/catalog/location.md), titres inspectés.
- Jeu commit d9d23e0ecc69d9c695de9da8afa4c85cd1298189, inchangé. Registres antérieurement consultés : planetaryDestinationsV1.ts, islesLivingWorldV1.json, islesSouterrainsV2.json. Revalider avant implémentation.
- IDs documentaires existants : yautja-film-bouvetoya, yautja-film-pyramid-avp, yautja-game-2010-bg386, yautja-game-2010-lord-sarcophagus. Autres titres repérés : Pilot ruins (Primal Hunt), New Way Ruins (Concrete Jungle), Temple (Evolution), Pyramid corridors (AVP 2004). Ne pas fusionner des sites de continuités différentes.
- Sites natifs originaux : Acheron-Sigma (ruins-ancient-guardian), Acheron-Tau (Cour des Strates Muettes, bâtisseurs inconnus), first-city-ruins sur le monde natal. Le profil de reconnaissance ne devient pas automatiquement une chasse.
- Pistes externes à documenter : LV-223 (Prometheus), cité de Covenant, épave LV-426 (Alien), Drukathi (romans), Amengi (Alpha Predator). Ne pas attribuer une ruine à une espèce sans preuve. Arcturiens et River Ghosts : aucune architecture ancienne présumée.

## Typologie et production
Temples, tombeaux, sanctuaires, villes abandonnées, laboratoires, stations orbitales, épaves, mines, fossiles, sites de bataille, archives, monuments. Distinguer état intact, abandon, érosion, effondrement, réoccupation et restauration. Pour chaque site : plans multi-angle, échelle attestée ou estimée, matériaux, inscriptions, accès, mécanismes, éclairage, acoustique, collisions, navigation, LOD. Les parties inconnues sont des extensions originales étiquetées. Aucun asset de référence externe n'est automatiquement licencié pour redistribution.

## Génération et exploration
1. Sélectionner un site autorisé selon WorldKey et continuité ; conserver le site natif et ses accès.
2. Pour un site original seulement, dériver la graine du monde, du site et de la version du générateur. Choisir terrain stable, âge, matériau et cause d'abandon cohérents ; vérifier la topologie des salles, issues, profondeur et absence d'intersection avec routes ou eau non voulue.
3. Précharger entrée, collision et sortie avant ouverture. Les salles non visibles utilisent des proxies ; les mécanismes mobiles utilisent des états persistants, pas une régénération aléatoire.
4. Scanner, cartographier, photographier, relever inscriptions, analyser les traces et proposer des hypothèses. Une traduction incertaine ne débloque pas une certitude narrative. Les indices indispensables ont une voie alternative accessible.
5. Artefacts : distinguer observation, prélèvement autorisé, restitution, conservation et exposition. Un site sacré peut interdire le prélèvement. Pas de récompense pour profanation par défaut. Sur Terre réelle, sites sensibles et objets privés non modélisés comme cibles de pillage.
6. Retour au vaisseau : dossier holographique, musée facultatif, catalogue de provenance, réplique distincte de l'original, recherche et missions dérivées. Pas de transfert d'objet entre modes isolés sans règle explicite.

## Contrats candidats (TypeScript)
```ts
type EvidenceLevel = 'attested'|'inferred'|'unknown'|'project-original';
interface ArchaeologySite { id:string; worldKey:string; continuity:string; nativeId?:string; builderId?:string; builderEvidence:EvidenceLevel; seed:string; generatorVersion:string; entranceIds:string[]; sourceRefs:string[]; }
interface Discovery { id:string; siteId:string; evidenceIds:string[]; interpretation:string; confidence:EvidenceLevel; discoveredAtGameTick:number; }
interface ArtifactState { id:string; siteId:string; custody:'in-situ'|'carried'|'stored'|'displayed'|'returned'; revision:number; }
```
Transitions transactionnelles avec eventId unique, contrôle de révision, rollback en cas d'échec et journal de provenance. Le musée lit la même instance ; aucune copie économique. Les hypothèses sont révisables sans effacer les preuves. Les objets de quête restent protégés contre la destruction irréversible non prévue.

## Prototype après The Isles
Acheron-Tau : reconnaissance, relevé de strates, identification inconnue, retour sans combat imposé. Acheron-Sigma : préserver la mission et le gardien natifs. Puis pyramide AVP : instance de continuité historique, mécanismes documentés, pas de fusion arbitraire avec les autres temples. Le prototype initial espace-surface-espace de The Isles reste prioritaire.

## Critères d'acceptation proposés
- ARC-01 : IDs natifs préservés.
- ARC-02 : provenance et continuité par assertion.
- ARC-03 : graine stable et migration versionnée.
- ARC-04 : accès et sortie navigables.
- ARC-05 : collisions et profondeur cohérentes.
- ARC-06 : mécanismes et portes persistants.
- ARC-07 : aucune attribution d'espèce sans preuve.
- ARC-08 : traduction incertaine visible.
- ARC-09 : aucun combat forcé en reconnaissance.
- ARC-10 : artefact unique après sauvegarde/reprise.
- ARC-11 : musée sans duplication d'inventaire.
- ARC-12 : respect des restrictions et licences.
- ARC-13 : comparaison multi-angle et captures ingame.
- ARC-14 : non-régression des missions, sauvegardes et modes existants.

## Limites
Aucun code, modèle ou test runtime réalisé. Excel non inspecté directement ; sources primaires des sites rares et plans exacts à compléter. Les systèmes et contrats ci-dessus sont des propositions. Prochaine passe V4.6 : évolution biologique et écosystèmes.

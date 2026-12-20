# SPEE V4.6 — Évolution biologique et écosystèmes
Statut : spécification, non implémentée. Sources natives épinglées : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189.

## Existant
Source : app/game/data/islesLivingWorldV1.json, sections predation, migration, speciesModels. Recherche 60 m, déclenchement moyen 20 s, fuite 30 m, abandon 12 s, alimentation 40 s. Onze relations de prédateurs (listes de proies), dix espèces migratrices, cycle circulaire 48 h, rayons 300–900 m. Préserver ces paramètres en mode historique ; ne pas présenter le cercle comme une migration biologique réaliste. Les modèles de substitution sont déclarés, pas vérifiés visuellement : rhinocéros/morse → buffle, dauphin/barracuda → requin, anaconda/python → crocodile, zèbre/cheval → cerf, mouton → sanglier, hyène → loup. Vérifier fichiers et autres registres avant création. Les volumes simples ne sont pas des assets finaux.

## Identités et provenance
Séparer taxon, population, individu, stade, morphotype, caste, hybride, skin et asset. Les River Ghosts, Arcturiens, Amengi, Drukathi, Ingénieurs et Yautja ne sont pas des animaux génériques ; leur simulation sociale reste distincte. Ne pas inventer leur génome canonique. Kalisk, Rhynth, Vy’drach, chiens de chasse et Xénomorphes : conserver les assertions sourcées par œuvre ; inconnues nulles. Bud est un individu, pas automatiquement un taxon. Les dix compagnons originaux V56 gardent leurs IDs. Les huit faunes Hive Warriors sont candidates à réutilisation via Base. Aucune fusion automatique des continuités Alien/AVP.

## Génération originale
Entrées : gravité, pression, température, composition atmosphérique, lumière, salinité, ressources, relief, habitat, histoire écologique. Générer d'abord niches et bilan énergétique, puis morphologies compatibles : locomotion, nombre de membres, respiration, alimentation, perception, reproduction, thermorégulation. Les traits sont des paramètres fictifs de gameplay, pas une simulation génomique réelle. Contraintes : masse et dimensions positives, articulation viable, capacité de déplacement compatible avec terrain, coût énergétique et disponibilité de nourriture. Ne pas déduire une morphologie unique de la gravité. Générer un arbre de parenté original stable ; mutation bornée sur générations, sélection selon habitat, dérive et migration ; pas de changement arbitraire de l'individu déjà rencontré. Les variantes cosmétiques ne créent pas un nouveau taxon.

## Contrats candidats
```ts
type Taxon = { id:string; continuity:string; provenance:'licensed'|'original'|'unresolved'; sourceIds:string[]; parentId:string|null; traitSchemaVersion:number; traits:Record<string,number|null>; morphologyId:string|null; lockedTraits:string[] };
type Cohort = { id:string; taxonId:string; habitatId:string; count:number; ageBins:number[]; biomassKg:number; traitMeans:Record<string,number>; tick:number };
type Individual = { id:string; taxonId:string; cohortId:string; appearanceSeed:string; stageId:string; health:number; named:boolean };
type EcoEvent = { id:string; tick:number; cohortId:string; kind:'birth'|'death'|'migration'|'capture'|'release'; count:number; destinationId?:string };
```
Les schémas sont proposés, à adapter aux types réels. WorldKey inclut continuité, planète, époque et instance. Seed dérivé de l'identité stable, jamais de l'ordre de chargement.

## Simulation
Pas écologique distant candidat : une heure de jeu ; proche : IA native puis interpolation. Bilan N(t+1)=N(t)+naissances−décès+entrées−sorties, entiers non négatifs. Prédation bornée par proies disponibles et besoin énergétique ; éviter double comptage entre IA active et cohortes. Migration par graphe habitat et saison, capacité de passage, barrières, eau et nourriture. Réserves scénarisées gardent leurs règles ; extinction locale seulement si autorisée, aucune disparition d'une quête indispensable. Les individus nommés, capturés ou compagnons sont persistants ; extraction atomique et idempotente. Pas de reproduction ou d'évolution accélérée hors ligne par défaut. Les populations intelligentes utilisent V43, pas ce modèle de chasse.

## Xénomorphes et organismes particuliers
Graphe de stades par continuité, hôte admissible et forme résultante documentés ; ne pas généraliser la reproduction du Predalien Requiem. Variantes arcade/SNES/Extinction isolées ; formes originales explicitement étiquetées. Aucun hybride arbitraire entre espèces du lore. Les organismes symbiotiques, plantes mobiles et colonies peuvent employer un graphe de cycle de vie différent. Raccorder Alien Base si disponible.

## Production graphique
Priorité P0 : corriger substitutions The Isles, après audit de disponibilité. Références face/profil/dos, échelle, locomotion, silhouettes, matériaux, rig, collisions, animations de nage/vol/marche et sons. P1 : compagnons V56 et faune de réserves natives. P2 : espèces licenciées rares avec preuves. P3 : générateur original, pièces compatibles par morphologie ; jamais de substitution déclarée 1:1. LOD préserve silhouette ; tests de pieds au sol et de flottabilité. World Studio affiche niches, cohortes, liens trophiques, provenance et historique.

## Prototype
The Isles : Tallgrass (migration et prédation), Verdant (habitat forestier), Shallows (faune marine). Ensuite Oseris-IV/Oseris-II, Pelagos-M, Mycora-V ; ne pas transformer une reconnaissance en chasse obligatoire. Tester 30 jours de jeu accélérés en environnement isolé, comparer deux exécutions de même seed et reprise sauvegarde. Budgets candidats : 36 agents proches natifs, 1 h pour cohortes distantes, 2 ms de publication par frame à mesurer ; pas de promesse de performance.

## Acceptation
EVO-01 identité stable ; EVO-02 provenance et continuité ; EVO-03 traits canoniques verrouillés ; EVO-04 contraintes morphologiques ; EVO-05 déterminisme ; EVO-06 conservation des effectifs ; EVO-07 prédation bornée ; EVO-08 migration cohérente ; EVO-09 transition agent/cohorte sans duplication ; EVO-10 capture et libération atomiques ; EVO-11 sauvegarde/reprise ; EVO-12 protection des quêtes et populations intelligentes ; EVO-13 audit visuel multi-angle et remplacement des proxies ; EVO-14 performance mesurée et non-régression native.

## Restant
Excel non inspecté directement, inventaire exhaustif et références primaires incomplets, aucun code ni asset produit. Les mécanismes de génétique, évolution et budgets sont des propositions. Prochaine V4.7 : colonisation et expansion des factions, avec territoires natifs et continuités séparées.

# Audit approfondi NMS 09–12 — SPEE V12
Sources officielles consultées : https://www.nomanssky.com/fractal-update/ ; https://www.nomanssky.com/2023/02/no-mans-sky-fractal-update/ ; https://www.nomanssky.com/2023/06/expedition-ten-singularity/ ; https://www.nomanssky.com/2023/08/expedition-eleven-voyagers/ ; https://www.nomanssky.com/echoes-update/ ; https://www.nomanssky.com/omega-update/ ; https://www.nomanssky.com/2023/12/holiday-2023-expeditions/ .
Correspondances HUNTEXP-09 à 12. Jalons SPEE ORIGINAL, pas transcription exhaustive NMS. Norme SPEE_NORME_FIDELITE_AAA_V120.md.

## 09 Utopia — HUNTEXP-09 La nouvelle réserve
22/02/2023, reconstruction d'un système abandonné, fabrication et installation technologique limitées aux bases. Récompenses : Utopia Speeder, Fearsome Visor, drone, statue holographique, affiches.
SPEE : U01 reconnaissance; U02 choisir parcelle; U03 construire refuge; U04 alimenter atelier; U05 produire ressources; U06 établir réseau de bases; U07 valider restauration. Récompenses originales : speeder, masque, drone, mobilier. Contrat : règle de fabrication limitée à l'instance, pas à la campagne; ressources initiales suffisantes pour établir premier atelier; BaseId, droits et réseau énergétique persistants. Tester sortie de zone, panne, reprise, absence de softlock. Auditer #448/#467 et annexes construction/économie.

## 10 Singularity — HUNTEXP-10 Les synthétiques oubliés
07/06/2023, départ camp harmonique Ahei XV, enquête sur intelligence artificielle, assemblage Construct, objectif collectif et choix de tête Atlantid/Crimson. Récompenses : tenue Construct, casque, affiches, effets de propulsion, cristaux décoratifs.
SPEE : S01 découvrir camp; S02 identifier fragments; S03 analyser mémoires; S04 assembler synthétique original; S05 recherche collective ou solo; S06 choix narratif; S07 retour et archivage. Récompenses originales : compagnon synthétique, variantes visuelles et décorations. Contrat : graphe de pièces compatibles, choix exclusif versionné, aucun changement des modèles officiels Alien_Base, contribution idempotente. Tester ordre alternatif des indices, choix, reprise et récompense.

## 11 Voyagers — HUNTEXP-11 Les mondes inconnus
31/08/2023, départ sur cargo dans Oishida, exploration des extrêmes topographiques, océans, espèces, trésors et trou noir. Récompenses : HoverDroid, accessoire compagnon, effets jetpack, affiches et ornements.
SPEE : V01 départ Clan Ship; V02 découvrir monde extrême; V03 atteindre sommet; V04 atteindre profondeur accessible; V05 identifier espèce rare; V06 récupérer artefact et observer anomalie; V07 exposer découvertes dans musée holographique. Contrat : altitude référencée au datum de l'astre, profondeur relative au liquide, records comparables par catégorie et provenance; découverte unique, retour garanti. Auditer #444/#451/#455/#484 et annexes océans/codex. Ne pas confondre avec Voyagers 2025 et Corvette.

## 12 Omega — HUNTEXP-12 Le serment interclans
15/02/2024, départ Nafut Gamma, initiation aux systèmes et enquête mémorielle. Récompenses : Starborn Runner, Atlas Sceptre, Headshield, Flightpack, affiches. L'update 4.5 introduit départ depuis sauvegarde existante, provisions, pause/reprise, copies d'équipement, transfert des gains et découvertes, bilan de performance. Acquisition de dreadnought pirate et missions planétaires sont des fonctions de l'update, pas nécessairement des jalons.
SPEE : O01 préparer manifeste; O02 déployer; O03 construire refuge; O04 commercer; O05 accomplir contrat; O06 résoudre enquête et contribution; O07 bilan et retour. Contrat P0 : PrimarySaveId, RunId, manifestes entrée/sortie, copie avec nouvel InstanceId et provenance, registre de récompenses idempotent, pause sans fusion implicite, confirmation du transfert et rollback. Tester crash avant/après commit, capacité insuffisante, reprise et double clôture. PvP désactivé par défaut dans cette instance proposée. Récompenses originales : coque, sceptre cérémoniel, masque et propulsion.

## Redux
Annonce 2023 : Singularity 15–22 décembre, Voyagers 29 décembre–8 janvier. Utopia figure également dans la reprise; dates exactes non extraites ici. Omega Redux à vérifier séparément. Ne pas supposer que toutes les récompenses Redux sont identiques.
## Bilan
4 concepts existants enrichis, 28 jalons proposés, 12/23 expéditions approfondies cumulées. Aucun nouveau concept ajouté au total 1448. Listes intégrales des jalons et récompenses à vérifier. Aucun audit runtime ni fusion.

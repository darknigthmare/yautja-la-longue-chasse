# SPEE V7.0 — Dossier maître de production des assets

Statut : plan de production proposé, non exécuté. 18 décembre 2026.

## Sources épinglées
- Yautja Base : `32018b8d4240b2ec550cffc3c40d43a3d111c01f`
- La Longue Chasse : `d9d23e0ecc69d9c695de9da8afa4c85cd1298189`

## Lots et portes de sortie

| Lot | Périmètre | Dépendances | Preuve de sortie |
|---|---|---|---|
| A00 | Audit physique et Excel | — | Inventaire par ID, chemin, hash, droits et représentation; absences prouvées |
| A01 | Jungle Hunter modulaire | A00 | Corps, tête, mandibules, dreads, rig, vues et pivots validés |
| A02 | Équipements | A00,A01 | Biomask, armes et armures raccordés sans clipping |
| A03 | Clan Ship | A00 | Extérieur et intérieur compatibles; embarquement persistant |
| A04 | Verdant | A00 | Ancres natives, terrain, collisions, végétation et accès |
| A05 | Animations, HUD, effets | A01–A04 | Événements synchronisés, captures et tests |
| A06 | Faune | A00,A04 | Substitutions corrigées; stats natives préservées |
| A07 | Morphologies Yautja | A01,A02,A05 | Rigs dédiés si incompatibles |
| A08 | Véhicules et compagnons | A03,A05,A06 | Identités et états persistants |
| A09 | Architectures | A04 | Volumes, accès, intérieurs et réseaux cohérents |
| A10 | Civilisations | A06,A07,A09 | Provenance et continuités séparées |
| A11 | DLC | A02–A10 selon besoin | Références par œuvre et époque; droits contrôlés |
| A12 | Extensions originales | Lots pertinents | Identités originales distinctes et tests |

## Contrat de livraison
Chaque lot fournit un manifeste avec ID Base et natif, continuité, variante, représentation, morphologie, chemin, SHA256, source, droits, état fichier, compatibilité, intégration et fidélité. Joindre fichiers source éditables lorsque disponibles et autorisés, exports GLB/PNG/audio adaptés, captures reproductibles, résultats de tests et instructions de rollback. Ne pas imposer de format unique aux assets natifs. Aucun remplacement destructif automatique. Les fichiers inconnus restent non inspectés.

## Ordre opérationnel
1. A00 : cloner ou inspecter les deux dépôts, branches et LFS; lire le classeur PROGRESSION.xlsx et la bible native; établir les preuves de présence et d’absence.
2. A01–A04 : produire uniquement les écarts prouvés du prototype; travailler en branches isolées, feature flag désactivé par défaut.
3. A05 : intégrer le parcours clan ship → orbite → Verdant → chasse → retour; sauvegarder à chaque transition.
4. A06–A12 : étendre après validation du prototype, sans transfert automatique des statistiques PIT/RTS.

## Critères ouverts
- PROD-01 — Commits et sources épinglés : ouvert.
- PROD-02 — Excel et Bible rapprochés : ouvert.
- PROD-03 — Fichiers et archives inventoriés : ouvert.
- PROD-04 — Droits documentés : ouvert.
- PROD-05 — Identités et variantes dédupliquées : ouvert.
- PROD-06 — Morphologies et pivots contrôlés : ouvert.
- PROD-07 — Représentations indépendantes : ouvert.
- PROD-08 — Équipements synchronisés : ouvert.
- PROD-09 — Animations et événements natifs préservés : ouvert.
- PROD-10 — Intérieurs et collisions cohérents : ouvert.
- PROD-11 — Faune sans substitution incompatible : ouvert.
- PROD-12 — Performances mesurées : ouvert.
- PROD-13 — Sauvegardes et migrations validées : ouvert.
- PROD-14 — Captures multivues et validation humaine : ouvert.
- PROD-15 — PR réversible et manifeste actualisé : ouvert.

## Blocages
Excel non lu, inventaire physique incomplet, droits non validés, moteur définitif et ancrage géographique des Isles à confirmer, aucun test runtime SPEE ni asset nouveau certifié. Aucun changement GitHub. Les lots et dépendances sont proposés.

## Index
- [SPEE_Animations_V57](SPEE_Animations_V57.md)
- [SPEE_Archeologie_V45](SPEE_Archeologie_V45.md)
- [SPEE_Architecture_V12](SPEE_Architecture_V12.md)
- [SPEE_Assets_3D](SPEE_Assets_3D.md)
- [SPEE_Atmospheres_V22](SPEE_Atmospheres_V22.md)
- [SPEE_Audio_V27](SPEE_Audio_V27.md)
- [SPEE_Audit_Assets_V39](SPEE_Audit_Assets_V39.md)
- [SPEE_Audit_Integration](SPEE_Audit_Integration.md)
- [SPEE_Audit_Technique_V11](SPEE_Audit_Technique_V11.md)
- [SPEE_Batiments_Interieurs_V55](SPEE_Batiments_Interieurs_V55.md)
- [SPEE_Bestiaire_V36](SPEE_Bestiaire_V36.md)
- [SPEE_Bible](SPEE_Bible.md)
- [SPEE_Biomes_V24](SPEE_Biomes_V24.md)
- [SPEE_Cahier_Technique_V20](SPEE_Cahier_Technique_V20.md)
- [SPEE_Chasse_3D_V16](SPEE_Chasse_3D_V16.md)
- [SPEE_Civilisations_Procedurales_V43](SPEE_Civilisations_Procedurales_V43.md)
- [SPEE_Civilisations_V35](SPEE_Civilisations_V35.md)
- [SPEE_Colonisation_V47](SPEE_Colonisation_V47.md)
- [SPEE_Consolidation_AAA_V50](SPEE_Consolidation_AAA_V50.md)
- [SPEE_Consolidation_V30](SPEE_Consolidation_V30.md)
- [SPEE_Conversion_Cartes_V53](SPEE_Conversion_Cartes_V53.md)
- [SPEE_Decouvertes_V49](SPEE_Decouvertes_V49.md)
- [SPEE_Destruction_V26](SPEE_Destruction_V26.md)
- [SPEE_Economie_Factions](SPEE_Economie_Factions.md)
- [SPEE_Evolution_V46](SPEE_Evolution_V46.md)
- [SPEE_Generateur_Planetes](SPEE_Generateur_Planetes.md)
- [SPEE_Geologie_V41](SPEE_Geologie_V41.md)
- [SPEE_Gravite_Physique_V23](SPEE_Gravite_Physique_V23.md)
- [SPEE_Guide_Reprise_V1](SPEE_Guide_Reprise_V1.md)
- [SPEE_HUD_Interfaces](SPEE_HUD_Interfaces.md)
- [SPEE_Hydrologie_V42](SPEE_Hydrologie_V42.md)
- [SPEE_IA_V15](SPEE_IA_V15.md)
- [SPEE_Interieurs_V14](SPEE_Interieurs_V14.md)
- [SPEE_Interop_V38](SPEE_Interop_V38.md)
- [SPEE_Inventaire_Animations_V67](SPEE_Inventaire_Animations_V67.md)
- [SPEE_Inventaire_Architectures_V66](SPEE_Inventaire_Architectures_V66.md)
- [SPEE_Inventaire_Equipements_V62](SPEE_Inventaire_Equipements_V62.md)
- [SPEE_Inventaire_Especes_V64](SPEE_Inventaire_Especes_V64.md)
- [SPEE_Inventaire_Faune_Flore_V65](SPEE_Inventaire_Faune_Flore_V65.md)
- [SPEE_Inventaire_Personnages_V61](SPEE_Inventaire_Personnages_V61.md)
- [SPEE_Inventaire_VFX_SFX_V68](SPEE_Inventaire_VFX_SFX_V68.md)
- [SPEE_Inventaire_Vehicules_V63](SPEE_Inventaire_Vehicules_V63.md)
- [SPEE_Isles_Existant_V32](SPEE_Isles_Existant_V32.md)
- [SPEE_Lancement_V40](SPEE_Lancement_V40.md)
- [SPEE_Langues_V44](SPEE_Langues_V44.md)
- [SPEE_Maritime](SPEE_Maritime.md)
- [SPEE_Matrice_Assets_V69](SPEE_Matrice_Assets_V69.md)
- [SPEE_Missions_V18](SPEE_Missions_V18.md)
- [SPEE_Moteurs_V51](SPEE_Moteurs_V51.md)
- [SPEE_Optimisation_Multiplateforme_V58](SPEE_Optimisation_Multiplateforme_V58.md)
- [SPEE_Optimisation_Streaming](SPEE_Optimisation_Streaming.md)
- [SPEE_Persistance](SPEE_Persistance.md)
- [SPEE_Personnages_Modulaires_V54](SPEE_Personnages_Modulaires_V54.md)
- [SPEE_Physique_Vol](SPEE_Physique_Vol.md)
- [SPEE_Pipeline_Geographique_V52](SPEE_Pipeline_Geographique_V52.md)
- [SPEE_Population_Ecosystemes](SPEE_Population_Ecosystemes.md)
- [SPEE_Preproduction_V60](SPEE_Preproduction_V60.md)
- [SPEE_Production_Graphique_V19](SPEE_Production_Graphique_V19.md)
- [SPEE_Prompt_Astra](SPEE_Prompt_Astra.md)
- [SPEE_Reserves_V34](SPEE_Reserves_V34.md)
- [SPEE_Roadmap](SPEE_Roadmap.md)
- [SPEE_Simulation_Galactique_V48](SPEE_Simulation_Galactique_V48.md)
- [SPEE_Systemes_Stellaires_V28](SPEE_Systemes_Stellaires_V28.md)
- [SPEE_Technologies_V37](SPEE_Technologies_V37.md)
- [SPEE_Terrain_Spherique_V21](SPEE_Terrain_Spherique_V21.md)
- [SPEE_Terre_DLC_V33](SPEE_Terre_DLC_V33.md)
- [SPEE_Terre_Geographie](SPEE_Terre_Geographie.md)
- [SPEE_Terre_Historique](SPEE_Terre_Historique.md)
- [SPEE_The_Isles](SPEE_The_Isles.md)
- [SPEE_Transports_V25](SPEE_Transports_V25.md)
- [SPEE_Vaisseaux_Interieurs](SPEE_Vaisseaux_Interieurs.md)
- [SPEE_Vaisseaux_Modulaires_V56](SPEE_Vaisseaux_Modulaires_V56.md)
- [SPEE_Validation_Visuelle_V59](SPEE_Validation_Visuelle_V59.md)
- [SPEE_Vehicules_V17](SPEE_Vehicules_V17.md)
- [SPEE_Villes_V13](SPEE_Villes_V13.md)
- [SPEE_World_Studio_V29](SPEE_World_Studio_V29.md)
- [SPEE_Yautja_Prime_V31](SPEE_Yautja_Prime_V31.md)

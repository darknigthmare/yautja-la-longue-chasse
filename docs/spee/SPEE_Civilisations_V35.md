# SPEE V3.5 — Civilisations, espèces et continuités

Audit du 17 décembre 2026 : Base 32018b8d, jeu d9d23e0e. Catalogues consultés : [species (56 fiches)](https://github.com/darknigthmare/Yautja_Base/blob/32018b8d4240b2ec550cffc3c40d43a3d111c01f/catalog/species.md), [faction (26 fiches)](https://github.com/darknigthmare/Yautja_Base/blob/32018b8d4240b2ec550cffc3c40d43a3d111c01f/catalog/faction.md). Ce sont des fiches et non des espèces uniques. PR350 rapporte 43 contrôles Amengi réussis, pas une validation 3D.

## Registre de rapprochement

| Entité | Source / continuité | Adaptation proposée | Limite |
|---|---|---|---|
| River Ghost | Predators, jeu Gameloft, The Preserve | silhouette insectoïde, locomotion digitigrade, poursuite, interactions entre captifs | monde natal et culture inconnus |
| Arcturiens | Aliens (mention), Alien RPG (développement) | échanges, artisanat, habitat et diplomatie | séparer les assertions par œuvre; pas de morphologie film certifiée |
| Arctura | Alien RPG | fiche séparée | ne pas fusionner avec Arcturiens |
| Amengi | histoire Alpha Predator NECA | réutiliser campagne Amengi, architecture et arènes documentées | continuité spécifique |
| Drukathi | Out of the Shadows, Rage War | ruines, vaisseaux, archives | présence contemporaine non présumée |
| Tetrabrachial Humanoids | Predator Fire and Stone | rig quatre bras, culture locale | nom descriptif |
| Habitants XI4432-8 | Marvel Predator | toundra, communauté, rencontres non hostiles | nom propre inconnu |
| Pelkonen IV aliens | piste univers étendu | fiche documentaire à confirmer | pas de modèle certifié |
| Reapers extraterrestres | Aliens: Reapers | commerce et collecte d'œufs | distincts de l'unité humaine Reapers |
| Faze | Rage War | maintenance technologique | entité, taxonomie inconnue |
| Ingénieurs | Prometheus/Covenant et adaptations | sites, architectures, artefacts | variantes par continuité |
| Xénomorphes | Alien/AVP | lien Alien_Base, castes et hôtes | pas de fusion des variantes |
| Hish-Qu-Ten | Forever Midnight, Flesh and Blood | profil romanesque distinct | pas une nouvelle espèce affirmée |
| Rhynth | AVP Dark Horse | élevage de Ryushi | faune, non civilisation |
| Vy’drach | AVP Extinction | documentation de créature | mention, apparence à confirmer |
| Kalisk | Badlands | écologie et rencontre | pas d'immortalité absolue |
| Chiens 2010 et 2018 | Predators / The Predator | compagnons et faune | parenté non établie |
| Synthétiques | Alien / Badlands | PNJ artificiels | pas espèce biologique |

Sources secondaires de repérage : https://www.avpcentral.com/other-species-that-yautja-hunt ; https://www.avpcentral.com/river-ghost ; https://avp.fandom.com/wiki/Arcturian ; https://avp.fandom.com/wiki/Drukathi ; https://avp.fandom.com/wiki/Reaper_(species) ; https://avp.fandom.com/wiki/The_Faze . Vérifier chaque assertion dans l'œuvre originale avant certification. Ne pas confondre licence et canon unique.

## Architecture
SpeciesRef = identifiant Base existant ou candidat temporaire; continuityId; sourceAssertions[]; taxonomyKind (species, caste, individual, synthetic, faction, unknown); visualEvidence; rigProfile; habitatEvidence; rights; verification. CivilizationProfile référence une espèce sans supposer une civilisation unique; faction, langue, habitat, commerce, diplomatie et technologie sont facultatifs. WorldPresence référence WorldKey et période, origine native/introduite/inconnue. Une présence de réserve ne prouve pas une origine planétaire. Les populations sont déterministes, avec identités stables et état persistant; les interactions ne déduisent pas l'hostilité de l'espèce. Le modèle 3D est spécifique à l'anatomie, avec collisions, IK, locomotion, animations et audio adaptés. Les quatre bras exigent des sockets et animations dédiés. Les espèces seulement mentionnées restent documentaires jusqu'à validation d'une interprétation originale clairement étiquetée.

## Production et critères
CIV-01 importer les 56 fiches et 26 factions sans doublon; CIV-02 rapprochement Alien_Base; CIV-03 distinguer taxonomie et continuité; CIV-04 dossier visuel multi-angle River Ghost; CIV-05 Arcturiens par source; CIV-06 adapter campagne Amengi; CIV-07 Drukathi archéologie; CIV-08 rig tétrabrachial; CIV-09 habitats et économie; CIV-10 diplomatie et IA; CIV-11 présence planétaire et streaming; CIV-12 sauvegarde et migrations; CIV-13 validation des droits; CIV-14 tests ingame et comparaison visuelle. Tous à implémenter. Prototype proposé : rencontre River Ghost sur réserve existante, échange Arcturien dans une scène originale optionnelle, visite de ruines Drukathi sans présence vivante présumée. Tests : pas de doublon d'identité, pas de fusion Reapers, aucune cible automatique civile, conservation des sauvegardes, provenance visible, aucune certification 1:1 sans preuve.

## Suite
V3.6 inventaire faune/flore, trophées et espèces non nommées; étendre à toutes les œuvres, y compris silhouettes et crânes non identifiés, sans leur attribuer de taxonomie inventée. Audit Excel direct, catalogue exhaustif, références primaires et assets restent ouverts. Aucun code ni asset produit.

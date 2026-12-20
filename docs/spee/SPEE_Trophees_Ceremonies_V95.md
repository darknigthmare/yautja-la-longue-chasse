# SPEE V9.5 — Trophées et cérémonies

Statut : conception, aucun code modifié. Cohabitation obligatoire, sauvegardes séparées.

## Sources natives relues
- Yautja Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f.
- La Longue Chasse : d9d23e0ecc69d9c695de9da8afa4c85cd1298189.
- package.json : trophies:audit, trophies:contact-sheets, franchise-trophies:build-specs, franchise-trophies:references, franchise-trophies:audit, enemy-trophies:build-specs, enemy-trophies:audit, enemy-trophies:gameplay-build, enemy-trophies:gameplay-audit. Déclarations contrôlées, exécution non réalisée.
- V21/V22 : intérieur natif à préserver ; supports de trophées à contrôler physiquement.
- Références candidates : Predator 2 (mur de crânes, don du pistolet), AVP 2004 (reconnaissance du clan), PHG (accessoires). Ne pas assimiler chaque mécanique proposée à une tradition canonique.

## Contrats proposés
TrophyDefinition : id, referenceLinks, speciesId, category, representations, compatibleMounts, provenance, verification. TrophyInstance : instanceId, definitionId, originEncounterId, ownerId, acquiredAtActiveTime, condition, honorDecisionId, location, revision. Location exclusive : terrain, inventaire, cargo, atelier, présentoir, archive, perdu. CeremonyEvent : id, clanId, participantIds, prerequisites, rewardIds, state, revision. Les données documentaires ne confèrent aucun droit de possession.

## Cycle et intégration
Évaluer la proie selon le code natif et la continuité ; acquisition facultative, sans récompense automatique pour cible interdite. Transaction unique par objet et rencontre, journal idempotent. Transport avec capacité et emplacement ; dépôt physique au vaisseau, transfert atomique vers atelier ou présentoir. Aucun duplicata lors du changement de caméra ou du rechargement. Les objets portés et exposés sont des instances, pas des copies gratuites. Un modèle manquant reste documenté, sans substitution silencieuse. Les objets originaux sont étiquetés. Les cérémonies sont optionnelles et dépendent du clan, du rang et de la quête ; aucune récompense répétable par relecture. Respecter les dimensions des supports et les variantes anatomiques. Options de représentation non graphique. Sauvegarde SPEE indépendante, import documentaire sans transfert de récompenses vers le moteur historique.

## Lots
P0 : Jungle Hunter, une proie éligible à Verdant, un trophée, retour au même Clan Ship, dépôt et rechargement. P1 : trophées légendaires natifs, supports modulaires, cérémonies du clan. P2 : collections films/PHG/AVP et mémoriaux. P3 : originaux et artisanat facultatif.

## Critères ouverts (non exécutés)
- TRO95-01 : Identifiants natifs préservés — ouvert
- TRO95-02 : Provenance par œuvre — ouvert
- TRO95-03 : Éligibilité vérifiée — ouvert
- TRO95-04 : Acquisition unique — ouvert
- TRO95-05 : Transfert atomique — ouvert
- TRO95-06 : Capacité cargo — ouvert
- TRO95-07 : Support compatible — ouvert
- TRO95-08 : Dimensions et pivots — ouvert
- TRO95-09 : Modèle absent signalé — ouvert
- TRO95-10 : Rechargement sans duplication — ouvert
- TRO95-11 : Caméra sans duplication — ouvert
- TRO95-12 : Cérémonie idempotente — ouvert
- TRO95-13 : Options visuelles — ouvert
- TRO95-14 : Sauvegarde historique intacte — ouvert
- TRO95-15 : Preuve ingame et audit des deux moteurs — ouvert

Blocages : Excel non inspecté, inventaire physique et licences non vérifiés, références primaires à recouper, aucune capture SPEE ni test runtime.

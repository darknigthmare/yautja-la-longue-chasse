# SPEE V6.2 — Inventaire armes et équipements

18 décembre 2026. Conception uniquement. Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Catalogue weapon.md : 162 références annoncées, pas 162 modèles. technology.md : HTTP 404 lors de cette passe. Excel non inspecté.

## Registre de rapprochement initial
Chaque ligne ci-dessous est une famille documentaire, disponibilité des fichiers 2D/3D à vérifier. Ne pas fusionner les éditions entre œuvres sans preuve.

| Famille | Éditions relevées | Composants 3D à contrôler |
|---|---|---|
| Plasmacaster | 1987, Wolf double, AVP2, Classic, Concrete Jungle, Jaguar | support, pivot, canon, câble, viseur, VFX |
| Combistick | P2, AVP2, Concrete Jungle, Jaguar, PHG Classic et Combi-Stick | segments, verrou, pointes, prise |
| Disc | P2, AVP2, Classic, Concrete Jungle, Jaguar | disque, prise, état lancé et récupéré |
| Wristblades | 1987, AVP2, Classic, Concrete Jungle, Jaguar | brassard, lames, rails, pivots |
| Netgun | film, AVP2, PHG | coque, filet, animation |
| Fouet | Wolf | poignée, segments, animation |
| Shuriken | Wolf | branches, pivot, état replié |
| Lance-projectiles | Feral | coque, projectiles fictifs, animation |
| Plasma pistol | AVP2, Classic | modèle, prise, effets |
| Speargun | AVP2, Classic, Concrete Jungle | modèle, animation, projectile fictif |
| Armes Extinction | Bleeder Spears, Nanovibronic Edge, Omni Caster, Plasma Glaive, PredGun | variantes propres au RTS |
| Armes PHG | Alpha Sickle, Battle Axe, Crossbolt Gun, Dual Swords, Elder Sword, Eye of Ra, Feral Spear, Handheld Plasma Caster, Predator Katana, EMP Mine | modèles et clips propres à chaque édition |

## Équipements à rapprocher (candidats, catalogue technologie non relu)
Biomasks, armures, filet, medicomp, camouflage, ordinateur de poignet, backpack, pièges sonores, mimicry, prothèses, trophées, parures, grappin et équipements Badlands. Ne pas assimiler un accessoire de figurine à un équipement attesté en film.

## Contrat proposé
EquipmentDefinition : stableId, sourceWorkId, continuityId, functionalVariantId, cosmeticVariantId, compatibleMorphologies, representations, evidenceRefs, rightsStatus. EquipmentInstance : instanceId, definitionId, ownerId, condition, equippedSlot, materialOverrides, state, worldPose. Les représentations sont des liens vers assets indépendants avec hash, pivot, unités, socket, statut de validation. Les données de campagne restent autoritaires. Une variante couleur ne crée pas une nouvelle arme. Un canon différent ou une articulation différente peut nécessiter une variante géométrique. Une morphologie incompatible impose un asset adapté ; aucune déformation aveugle.

## Production P0
Jungle Hunter : biomask, brassards, wristblades, backpack, plasmacaster articulé, armures et medicomp. Tester équipé, rangé, endommagé, retiré, récupéré, changement de perspective et sauvegarde. P1 City Hunter, Wolf, Feral et Super Predator ; P2 PHG, jeux historiques, comics et figurines ; P3 originaux clairement étiquetés. Priorités proposées, pas une déclaration de manquants.

## Critères ouverts
- EQ3D-01 — Identifiants natifs préservés : ouvert.
- EQ3D-02 — Provenance par édition : ouvert.
- EQ3D-03 — Pas de doublon par couleur : ouvert.
- EQ3D-04 — Compatibilité morphologique vérifiée : ouvert.
- EQ3D-05 — Pivots et unités contrôlés : ouvert.
- EQ3D-06 — Articulation du plasmacaster validée : ouvert.
- EQ3D-07 — Cycle biomask sans duplication : ouvert.
- EQ3D-08 — Synchronisation des vues : ouvert.
- EQ3D-09 — État des armes conservé : ouvert.
- EQ3D-10 — Animations propres à chaque édition : ouvert.
- EQ3D-11 — VFX/SFX raccordés : ouvert.
- EQ3D-12 — Tests natifs hunter-kit et sprites sans régression : ouvert.
- EQ3D-13 — Droits de redistribution contrôlés : ouvert.
- EQ3D-14 — Captures multivues calibrées : ouvert.
- EQ3D-15 — Excel et inventaire physique rapprochés : ouvert.

Source : https://github.com/darknigthmare/Yautja_Base/blob/32018b8d4240b2ec550cffc3c40d43a3d111c01f/catalog/weapon.md
Aucun code, modèle ou test runtime produit. Prochaine passe V6.3 : vaisseaux et véhicules.

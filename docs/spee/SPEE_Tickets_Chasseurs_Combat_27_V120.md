# SPEE V12 — Tickets personnages, combat et customisation 27
Suite phases 23–26. 33 tickets proposés, non exécutés. ANATOMY/CUSTOM/ARMOR sous HUNTER; WEAPON/MEDICOMP/TROPHY/VISION sous COMBAT. P1 sauf intégrité P0 héritée. Référence main e20fdbfb740b69dffa328ccc69da496baacad08c. Fichiers et PR repères à vérifier avant modification.

| Ticket | Dépendance principale | Fichiers ou référence | Travail | Acceptation |
|---|---|---|---|---|
| HUNTER-003 | HUNTER-002 | yautjaRoster.ts; Base | Compléter roster nommé films/PHG/comics/NECA | Diff par ID et variante; aucune fusion silencieuse |
| HUNTER-004 | HUNTER-003 | exoHunter.ts | Déblocage et identité | Séparer choix cosmétique, propriété et progression |
| HUNTER-005 | HUNTER-003 | PR #481,#482 | Rivaux et personnages jouables | Vérifier 30 rivaux et compatibilité movesets |
| ANATOMY-001 | HUNTER-003 | yautjaBody.ts | Gabarits et proportions | Super/Feral/Assassin distincts; dimensions attestées ou estimées |
| ANATOMY-002 | ANATOMY-001 | yautjaHunter.ts | Rig et ancrages | Tests morphologies extrêmes, IK et accessoires |
| ANATOMY-003 | HUNTER-002 | PR #481,#483 | Dreadlocks et visage | Comparer physique existante, collisions et LOD |
| ANATOMY-004 | ANATOMY-002 | Base; modules prothèses à localiser | Membres et prothèses | Identité anatomique, pose et compatibilité |
| CUSTOM-001 | ANATOMY-002 | exoHunter.ts, yautjaHunter.ts | Manifest pièces modulaires | IDs stables, refus incompatibilité |
| CUSTOM-002 | CUSTOM-001 | Base PHG | Pigments, motifs, dreads, trophées | Source par variante et absence de doublons |
| CUSTOM-003 | PERSIST-004 | CUSTOM-001 | Sauvegarde apparence | Aller-retour et migration sans perte |
| CUSTOM-004 | CUSTOM-001 | yautjaHunter.ts | Prévisualisation et changement | 100 changements, mémoire et silhouette |
| ARMOR-001 | CUSTOM-001 | yautjaArmour.ts | Armures par pièce | Ancrages et collisions |
| ARMOR-002 | CUSTOM-001 | yautjaMasks.ts | Biomasks officiels | Géométrie par variante, visière et fixation |
| ARMOR-003 | ARMOR-002 | PR #478 | Retrait masque et rangement | Synchronisation visage/vision/voile |
| ARMOR-004 | ARMOR-001 | Base; PR #483 | Matériaux et usure | Références, PBR et LOD |
| WEAPON-001 | COMBAT-001 | exoArsenal.ts | Catalogue et slots | ID Base, source, compatibilité |
| WEAPON-002 | WEAPON-001 | exoArsenal.ts; PR #453,#454 | Gestes et déploiement | Startup/active/recovery et animation |
| WEAPON-003 | WEAPON-001 | ExoCombatView.ts | Projectiles et VFX | Trajectoire et contact cohérents |
| WEAPON-004 | WEAPON-001 | exoTechRules.ts | Gadgets et pièges | Autorité, charge et refus |
| WEAPON-005 | CUSTOM-001 | WEAPON-001 | Customisation arsenal | Pièces compatibles et propriété |
| COMBAT-003 | COMBAT-002 | exoHunt.ts | Contacts et collisions | Tests arc, portée, parade, interruption |
| COMBAT-004 | COMBAT-003 | ExoCombatView.ts | Animation et hit reaction | Synchronisation règles/rendu |
| COMBAT-005 | COMBAT-003 | PR #482 | Duels et entraînement | Comparer Fosse; équilibrage manuel |
| COMBAT-006 | COMBAT-003 | PERSIST-003 | Récompenses et honneur | Reçu unique et rollback |
| MEDICOMP-001 | COMBAT-002 | PR #479 | Plaies localisées et cinq soins | Comparer variantes et suite après retouche |
| MEDICOMP-002 | MEDICOMP-001 | exoHunt.ts | Physiologie et cicatrices | Effets localisés et reprise |
| MEDICOMP-003 | ANATOMY-004 | MEDICOMP-002 | Prothèses et réparation | Règles de propriété, soin et migration |
| TROPHY-001 | RITUAL-001 | PR #477 | Rites et dépouilles | Comparer gestes et couverture espèces |
| TROPHY-002 | TROPHY-001 | PR #477; AudioScene.ts | Corde et son | Prise réelle, animation et écoute |
| TROPHY-003 | PERSIST-004 | TROPHY-001 | Trophées uniques et exposition | Reçu, provenance, transfert sans doublon |
| VISION-001 | COMBAT-002 | exoVision.ts | Visions biomask | Contraste, occlusion et accessibilité |
| VISION-002 | VISION-001 | PR #478 | Camouflage réfractif | Comparer variantes, eau et armes |
| VISION-003 | ARMOR-003 | VISION-001 | HUD et mimétisme | Refus masque absent, provenance et alternative accessible |

## Contrat commun
Lire audits 07,08,12,15,16,18 et consolidation 21. Vérifier différences incrémentales #477–483 avant développement. Chaque asset officiel : ID Base, source précise, variante, continuité, droits, proportions, géométrie, matériaux, animations, audio et revue humaine. Séparer originaux et variantes sous licence; ne pas certifier une estimation. Préserver 2D/3D/PIT/RTS et sauvegardes. Tests ciblés SHA, rollback sur copie, feature flag, aucune fusion/déploiement. Total 137 tickets cumulés avec recouvrements; 1448 fiches et 135 fichiers inspectés inchangés.

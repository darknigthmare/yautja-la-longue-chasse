# SPEE V3.7 — Technologies modulaires

Statut : spécification, pas implémentation. Révision Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Catalogue [weapon](https://github.com/darknigthmare/Yautja_Base/blob/32018b8d4240b2ec550cffc3c40d43a3d111c01f/catalog/weapon.md) : 162 références, pas 162 armes uniques ni assets certifiés. catalog/technology.md renvoie 404 : retrouver le chemin réel, ne pas conclure à une absence de technologies.

## Inventaire de migration
| Famille | Références relevées | Travail 3D proposé |
|---|---|---|
| Plasma | 1987, Wolf double canon, AvP2, Classic, Concrete Jungle, PHG, Evolution Classic/Wolf/Falconer/Tracker/Celtic/Chopper/Berserker | Support, articulation, canon, alimentation, animation et effets distincts |
| Lames | 1987, AvP2, Classic, Concrete Jungle, PHG, Evolution Novice/Tracker/Falconer/Yautja/Long | Fourreau, lames, pivots, poses par morphologie |
| Armes d'hast | Combistick P2, Feral Spear, Trident PHG, Inquisitor/Executioner/Autarch Evolution | États plié/déployé et prise en main |
| Disques | P2, AvP2, Classic, Concrete Jungle, PHG | Modèle porté, animation, retour et état perdu |
| Autres | Netgun, fouet Wolf, shuriken Wolf, Alpha Sickle, Elder Sword, Dual Swords, Norse Hammer, Shock Gauntlet, Eye of Ra, Crossbolt Gun, Yautja Bow | Adaptateurs spécifiques par famille |
| Extinction | Bleeder Spears, Nanovibronic Edge, Omni Caster, Plasma Glaive, PredGun | Respecter représentation RTS et continuité |
| Technologies non armes | Biomask, medicomp, camouflage, brassard, mimicry, prothèses, consoles, capsule, stase, propulsion | Audit des registres réels encore requis |
| Badlands | Épée énergétique, grappin, skiff, biomask, wristblade détachable | Références film à confirmer pièce par pièce |

## Contrat candidat
```ts
interface EquipmentInstance { instanceId:string; catalogId:string; variantId:string; ownerId:string; condition:number; energy:number; equippedSlot:string|null; appearance:Record<string,string>; }
interface Representation { catalogId:string; variantId:string; morphologyId:string; view:'side2d'|'topdown'|'fps'|'tps'|'rear2d'|'world3d'; assetId:string; sockets:Record<string,string>; sourceHash:string; }
```
Identité persistante unique, pas de copie d'inventaire par vue. Couleur et skin ne créent pas une nouvelle arme. Résolution exacte variante/morphologie/vue ; réutilisation uniquement après contrôle de silhouette et pivots. Sinon asset dédié, état manquant explicite. Les modèles 3D ne remplacent pas les sprites natifs. Les animations FPS et TPS partagent les événements gameplay, pas nécessairement les clips. Transitions atomiques, événements idempotents, sauvegarde de condition, énergie, équipement au sol et propriétaire. Pas de modification des statistiques natives sans validation.

## Cycle biomask
Équipé → déconnexion → retiré en main → posé/perdu → récupéré → équipé. Dégâts et casse distincts. Vision native lorsque retiré ; effets audio et HUD synchronisés au marqueur d'animation. Préserver la couleur, le modèle et la morphologie lors du changement de caméra. Le masque ne disparaît pas lors d'un changement de mode.

## Validation visuelle
Références multiples : captures de face, profil, dos, détails, séquences d'animation, figurines comme complément et non preuve universelle. Mesures relatives au personnage, échelle métrique seulement si justifiée. Fiche source/œuvre/continuité/temps de scène, droits, hash, statut de validation. Tester Jungle Hunter puis Super Predator, Feral et gabarits atypiques. Effets et sons par variante, distinguer synthèse et enregistrement autorisé.

## Critères d'acceptation (non exécutés)
- TEC-01 Inventaire natif et correspondance Base sans doublons.
- TEC-02 Résolution stable des variantes et skins.
- TEC-03 Compatibilité des sockets et morphologies.
- TEC-04 Synchronisation des vues et sauvegarde.
- TEC-05 Cycle complet biomask et récupération.
- TEC-06 Plasmacaster articulé et animation cohérente.
- TEC-07 États des lames et armes portées.
- TEC-08 Énergie, dommages et réparations persistants.
- TEC-09 Effets et sons associés aux événements.
- TEC-10 Intégration atelier, forge, clinique et vaisseau.
- TEC-11 Contrôle de provenance et continuité.
- TEC-12 Profilage et régression 2D.
- TEC-13 Validation visuelle multi-angle et gameplay.
- TEC-14 Rapport des assets manquants, sans faux statut terminé.

Prototype : Jungle Hunter, biomask, plasmacaster et wristblades ; passage vaisseau → The Isles → chasse → retour avec état identique. Ensuite Super Predator et Feral. Les budgets et moteur définitif restent à mesurer. Excel non inspecté directement, aucune génération ni modification GitHub ni test runtime.

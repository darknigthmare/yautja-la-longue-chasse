# SPEE V9.4 — Armes modulaires et projectiles

Statut : conception, aucun code ni test runtime. Cohabitation obligatoire, aucune modification du moteur historique ou PIT.

## Sources natives relues le 18 décembre 2026
- Yautja Base commit 32018b8d4240b2ec550cffc3c40d43a3d111c01f : [catalogue](https://github.com/darknigthmare/Yautja_Base/blob/32018b8d4240b2ec550cffc3c40d43a3d111c01f/catalog/weapon.md), 162 références annoncées, pas un décompte de modèles 3D.
- Jeu commit d9d23e0ecc69d9c695de9da8afa4c85cd1298189, inchangé. Excel non inspecté.

## Correspondances documentaires
| ID Base | Famille | Statut documentaire | Travail |
|---|---|---|---|
| yautja-film-plasmacaster-1987 | Canon Jungle Hunter | partial | Support, pivots, visée, effets |
| yautja-film-combistick-p2 | Combistick | partial | Déploiement, poses |
| yautja-film-netgun | Filet | partial | Animation et état de capture fictif |
| yautja-film-dual-plasmacasters-wolf | Double canon | partial | Deux supports et états distincts ; vérifier film |
| yautja-film-razor-whip-wolf | Fouet | partial | Animation flexible ; matériaux inconnus |
| yautja-film-boltgun-prey | Lance-projectiles | partial | Liaison visée masque, comportement observé |

Les liens Hive/TCG sont documentaires, pas des synonymes certifiés. Les autres candidats (wristblades, disque, shuriken, bouclier Feral, épée Dek, armes PHG et AVP) nécessitent résolution exacte des IDs et références multi-angles. Ne pas inventer dimensions ou capacités canoniques.

## Contrats proposés
WeaponDefinition : ID local, références Base, continuité, famille, modes de jeu, compatibilités. WeaponRepresentation : ID, moteur, vue, morphologie, mesh, rig, sockets, animations, matériaux, LOD, provenance. WeaponInstance : ID unique, définition, état, énergie, skin, propriétaire. ProjectileState : ID unique, instance source, tick de création, pose locale, référentiel, état de résolution. Toutes les valeurs d'équilibrage restent locales au mode. Le projectile est une entité de simulation fictive, pas un effet visuel. Le changement de caméra ne recrée pas le projectile.

## Pipeline
Inventorier les assets natifs, l'Excel et les archives avant génération. Conserver pièces séparées, pivots et axes en mètres, sockets validés par gabarit. Rendu FPS et TPS indépendant si nécessaire. Déploiement, visée, action, récupération, rangement, panne, réparation. Effets audio/visuels liés à événements uniques, pas au nombre de frames. Les skins ne constituent pas une nouvelle arme. En cas de modèle incompatible, conserver l'identité et bloquer l'équipement 3D plutôt que déformer. Les projectiles fictifs utilisent collisions du moteur, résolution unique et persistance selon durée de vie. Aucun transfert de récompenses au moteur historique.

## Priorités
P0 Jungle Hunter : wristblades et canon, validation FPS/TPS à Verdant. P1 City Hunter, Wolf, Feral. P2 autres films, jeux, PHG, Badlands. P3 originaux explicitement étiquetés. Chaque lot nécessite sources, vues, droits, fichiers, tests et captures ingame.

## Critères ouverts
- ARM94-01 — Identités natives inchangées : ouvert.
- ARM94-02 — Variantes par œuvre distinctes : ouvert.
- ARM94-03 — Inventaire physique et Excel : ouvert.
- ARM94-04 — Droits et provenance : ouvert.
- ARM94-05 — Pièces et pivots indépendants : ouvert.
- ARM94-06 — Compatibilité morphologique : ouvert.
- ARM94-07 — Déploiement et rangement : ouvert.
- ARM94-08 — Visée biomask : ouvert.
- ARM94-09 — Double canon indépendant : ouvert.
- ARM94-10 — Projectile unique : ouvert.
- ARM94-11 — Collision et résolution unique : ouvert.
- ARM94-12 — Transition FPS/TPS sans duplication : ouvert.
- ARM94-13 — Skins sans duplication logique : ouvert.
- ARM94-14 — Sauvegarde des dommages : ouvert.
- ARM94-15 — Non-régression historique et PIT : ouvert.

# Équipements attachés pendant le portage monté — V259

## Défaut observé et correction

Le portage générique au dos ou à la hanche excluait seulement les lames de
poignet, le canon d’épaule et le canon de poignet. Il admettait donc aussi le
bouclier Feral, alors que le renderer dessinait déjà ce bouclier à son poignet.
Le personnage monté pouvait afficher une copie supplémentaire à la hanche.

`isMountedHandWeapon` réutilise maintenant la règle `hunterWeaponIsCarried`
déjà employée en chasse. Les deux chemins partagent ainsi la même distinction
entre une arme portée à la main et un équipement ayant son propre point de
raccord. Aucun registre de modèles, objet d’inventaire ou profil de combat
n’est modifié.

## Propriétaires vérifiés

| Famille et modèle vérifié | Enregistrement réel | Présentation conservée dans HunterRigPreview |
| --- | --- | --- |
| `wrist-shield` / `feral-wrist-shield` | `wrist-shield` | Avant-bras avant, passe montée éloignée ; état replié à l’arrêt |
| `wrist-gauntlet` / `jungle-wrist-gauntlet` | `wrist-gauntlet` | Avant-bras avant, passe éloignée |
| `articulated-arm` / `jungle-articulated-arm` | `articulated-arm` | Support d’épaule `casterShoulderMount`, passe éloignée |
| `recon-drone` / `witch-scout-drone-phg` | `companion` | Présentation de compagnon autour du torse, passe proche |

Les quatre familles conservent leurs rendus dédiés. Elles ne consomment plus
une place de portage générique et ne déplacent pas l’arme réellement rangée
au dos ou à la hanche. Les trois exclusions historiques restent actives.
Combistick, disque, arc, fusil, épée et fouet gardent leur classification d’arme
portée à la main.

## Vérification

```sh
node --experimental-strip-types --test tests/mounted-attached-equipment-v259.test.mjs
node --experimental-strip-types --test --test-name-pattern='mounted carry uses every|loadout removal|real shared renderer' tests/mounted-hunter-carry.test.mjs
```

Les deux nouveaux tests utilisent les modèles réels et le vrai composant
`HunterRigPreview`. Sur un natif et Spiked Tail, dans les deux orientations,
ils vérifient les trois passes pour chacune des quatre familles : une seule
présentation attachée, aucun `data-mounted-carry` pour cet équipement, et le
combistick City rangé exactement une fois. Le brouillon d’apparence reste
inchangé. Les régressions historiques ciblées vérifient également le portage
des modèles de main, le retrait, les identifiants dupliqués et le renderer.

Le rendu React vérifié ici ne remplace pas l’inspection des pixels dans
Chromium. La recette V259 traite séparément la composition montée et ses
ressources ; aucune nouvelle pose dessinée ni validation artistique n’est
revendiquée par cette correction de propriétaire.

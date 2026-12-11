# V285 — revue indépendante du recul visuel et des gardes d'arc

## Conclusion

Le stockage du recul de présentation dans une `WeakMap` privée sépare
correctement l'image du délai qui autorise le prochain tir. La revue a trouvé
deux lectures visuelles restantes du délai natif : la flèche encochée de l'arc
produit et celle de l'arc historique. Root les a raccordées au même délai visuel
effectif, sans modifier la décision du carreau Crossbolt qui garde le délai natif.

Les cinq harnais AST qui exécutent ces fonctions ont reçu les trois **vraies
déclarations de production** : `externalWeaponRecoilSecondsV285`,
`hunterWeaponRecoilSecondsV285` et `hunterWeaponRecoilV285`. Un nouveau cas LOT16
vérifie l'arc produit et l'arc historique, dans les deux orientations, sans viser.
Les cinq suites passent désormais **72/72 cas**, sans saut ni échec.

## Contrats relus

| Contrat | Résultat de la revue |
| --- | --- |
| Propriétaire du recul | Une entrée par objet `player` privé du compositeur ; aucun état sauvegardé ajouté. |
| Valeur nulle explicite | Un recul de présentation `0` domine un délai natif de `0,68 s` grâce à `??`. |
| Absence de snapshot | L'entrée est supprimée ; le rendu retrouve son délai natif antérieur. |
| Bornes | Le compositeur garde les mêmes bornes `[0 ; 0,12]` avant normalisation ; `0,12 s` donne toujours `0,96`. |
| Destruction | `dispose()` supprime l'entrée et empêche les rendus suivants de la recréer. |
| Rig natif | Sans override, le calcul du recul conserve exactement le délai natif. La priorité d'un `rigFrame` fourni reste inchangée. |
| Pièces modulaires | Les deux propriétaires de poses d'arme lisent la même normalisation. |
| The Isles | Son snapshot de recul reste calculé par la scène et reçu par le compositeur ; aucun timer de tir de la scène n'est remplacé. |
| Arc produit et historique | Le seuil visuel strict `> 0,08 s` lit le délai effectif, sans modifier charge, munitions ou projectiles. |
| Carreau Crossbolt | Sa décision de chargement continue de lire `player.weaponCooldown`, ou le booléen cosmétique explicitement reçu. |

La fixture Crossbolt conserve les fonctions `playerWeapon` et `updatePlayer`
réelles. Ses nouveaux guards comparent munitions, projectiles, mécanismes et délai
avant/après le rendu, puis essaient réellement de tirer. Dans le rapport navigateur
root relu, les deux snapshots `0` et `0,12` gardent **0,68 s**, **deux cartouches
dans le chargeur**, zéro réarmement et un seul projectile : le refus n'est pas
fabriqué par un chargeur vide. La recharge demande **41 pas de 1/60 s**. Les autres
gates et les sources hashées restent conservés. Le parcours final des sources
après revue d'arc appartient à root.

## Régression ajoutée

Le nouveau cas dans `tests/produced-bow-nocking-lot16.test.mjs` exécute les painters
natifs déjà utilisés par LOT16. Pour chaque arc et chaque orientation, il maintient
le délai de simulation à `0,68 s` et vérifie :

- override `0,12` : une flèche visible sans viser ; recul normalisé `0,96` ;
- override `0` : aucune flèche malgré le délai de simulation positif ;
- override `0,08` : aucune flèche, seuil strict conservé ;
- override `0,081` : une flèche ;
- suppression de l'override : retour au comportement du délai natif ;
- projectile d'arc réellement déclaré en vol : aucune flèche portée ;
- second acteur sans override : aucun recul hérité ;
- état entier de simulation inchangé à chaque dessin.

Les tests existants n'ont reçu aucun remplacement de fonction, stub de recul,
suppression ou modification d'assertion. `assertion-preservation.json` prouve que
retirer uniquement la ligne des trois déclarations et le nouveau cas restitue
**chaque ancien fichier octet pour octet**. Les copies originales sont conservées
dans `before/` sous extension `.txt` pour éviter toute collecte de tests ou typage
accidentels des archives.

## Résultats avant/après

| Exécution | Résultat | Preuve |
| --- | --- | --- |
| Cinq suites avant raccord AST | 43 éléments rapportés : 9 réussites, 34 échecs. Quatre suites contiennent 42 cas, dont 33 `ReferenceError` ; la cinquième ne charge pas son manifeste absent du checkout sparse. | `tests-before.log` |
| Cinquième suite seule après restauration du manifeste original | 29 cas : 26 réussites, 3 `ReferenceError` du helper manquant. | `runtime-before.log` |
| Cinq suites après raccord et nouveau cas | **72 cas : 72 réussites, aucun échec, aucun saut**, 31 secondes en exécution séquentielle. | `tests-after.log` |
| ESLint des cinq harnais modifiés | Code de sortie **0**. | `lint.log` |
| Conservation des anciens fichiers | **5/5 reconstitués à l'identique** par retrait des seuls ajouts autorisés. | `assertion-preservation.json` |

`production/modular-weapons-20261207/spec.json` a été matérialisé depuis son blob
Git HEAD exact, sans éditer son contenu. Son identité figure dans
`sparse-manifest-materialization.json`. L'empreinte de `HuntCanvas.tsx` est restée
inchangée entre les exécutions CPU avant/après cette revue.

La recherche des autres extracteurs a identifié
`tests/user-hunter-part-paint-v251.test.mjs` : ce harnais anatomique utilise
intentionnellement des slots d'arme vides, donc retourne avant les lectures de
recul. Les autres recettes PHG, rig et navigateur chargent le module complet ou
lisent simplement son texte ; elles emportent déjà les nouvelles déclarations.

## Limites

Aucun navigateur, build global, typage global ni benchmark supplémentaire n'a été
lancé pour cette revue. Elle ne remplace pas la qualification finale du compositeur
Crossbolt ou de The Isles gérée par root. Aucun statut artistique, asset natif,
identifiant, palette ou preuve historique n'a changé.

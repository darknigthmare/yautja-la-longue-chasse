# V251 — Postes de conduite et de monte

## Correction réalisée

Le profil de repli utilisait le même point `x = 0,5 ; y = 0,42` pour tous les véhicules du catalogue. Ce point plaçait le pilote du Clan Hoverbike sur son capot, et installait un pilote assis sur la plateforme du Grav-Sled. Les deux transports disposent désormais de leurs propres points de contact, tout comme le Trophy Carrier et Ice Fang.

| Transport | Posture | Raccord visible |
|---|---|---|
| Clan Hoverbike | Assise | Bassin au centre du coussin reculé, commandes au pommeau, appuis sur le châssis ; rebord proche devant le pilote. |
| Grav-Sled éclaireur | Debout | Deux pieds sur les deux plateformes texturées, mains reliées à l’arceau de commande ; lèvres des étriers devant les chaussures. |
| Trophy Carrier | Debout | Pilote derrière le pupitre avant, pieds sur le pont dégagé ; pupitre devant le bas du torse. |
| Ice Fang | Assise | Bassin sur le coussin visible, main au pommeau et pied proche vers l’étrier ; rebord de selle devant le bassin. |

Les coordonnées en pixels, dimensions et SHA-256 des quatre PNG sont enregistrés dans `app/game/data/homeworldTraversalProfilesV251.json`. Ces images existaient déjà dans le dépôt et leurs octets ne sont pas modifiés. Le placement du support éloigné d’Ice Fang reste une adaptation de la face cachée, indiquée comme telle dans les données.

Le sélecteur d’image refuse aussi une incohérence entre l’identité et le type de transport : demander un véhicule avec l’identifiant d’une monture ne charge pas son image sous le mauvais type.

## Corps et contacts

La stature du personnage reste celle de son apparence sauvegardée. Sur une plateforme, la hauteur du bassin provient des articulations de ce corps et des appuis de pieds ; elle n’utilise pas une selle d’adulte commune à tous les personnages. Le solveur abaisse le bassin lorsque la portée réelle d’une jambe l’exige. Il conserve les longueurs des bras, avant-bras, cuisses et jambes.

Le jeune personnage et les gabarits plus larges restent donc distincts. Les deux pieds des postures debout conservent leurs points sur le pont. Pour les postures assises, les étriers peuvent être rapprochés pour une stature plus petite, avec des attaches visibles vers les points du transport.

Les mains utilisent les mêmes limites anatomiques. Les commandes dessinées sont reliées au point de préhension réellement atteint par une courte liaison de commande ou de rênes. La différence avec le point dessiné d’origine reste disponible dans `contactError` ; elle n’est pas remise artificiellement à zéro. Le contrôle exhaustif du lot borne cette différence à moins de 9 pixels à zoom 1, tous kits inclus. Cette borne technique ne certifie pas la justesse artistique d’un guidon ou d’une vue de profil.

Le renderer réutilise les pixels exacts des rebords, étriers et pupitres au-dessus du corps puis dessine les mains. Cette occultation corrige l’effet de personnage collé par-dessus tout le véhicule. Aucun nouvel objet n’est accordé à l’inventaire et aucune donnée de simulation, de collision ou de reprise n’est modifiée.

## Vérification réalisée le 8 décembre 2026

| Contrôle | Résultat et portée |
|---|---|
| Nouvelle suite V251 | **3 tests réussis** : identité des sources et alpha au poste, comportement des contacts, stature debout et réduction des animations. |
| Matrice des contacts | **1 608 configurations** : 4 transports × 67 apparences × 2 orientations × 3 vitesses. Les 67 apparences regroupent les 6 corps natifs avec 3 gabarits et les 49 kits enregistrés. Erreur des pieds inférieure à 0,01 pixel ; bassin assis sur le coussin ; longueurs des segments conservées. |
| Régression V246 | **7 tests réussis**, incluant les contacts des deux transports overhead Kha-rha et Sand Skimmer. |
| Régression du solveur partagé | **8 tests ciblés réussis** : contacts assis, réflexion, anatomie utilisateur, limites de portée, montée/descente, pieds au sol et profils existants. |
| Canvas de production | **16 compositions réussies** avec Classic, Super, Young et Spiked Tail, dans les deux orientations de présentation. Tous les calques chargés ; zéro ressource manquante et zéro erreur JavaScript. Les contrôles de pixels complémentaires du même script portent sur l’avatar à pied : repos animé, couleurs explicites et réduction des animations. |
| ESLint ciblé | Aucun diagnostic sur le module de placement, le solveur, le nouveau test et le script de recette Canvas. |

Les tests ciblés du solveur utilisent les deux suites historiques avec un filtre de noms ; cette ligne ne prétend pas à l’exécution intégrale de leurs contrôles de fichiers d’animation.

La [capture des 16 compositions](../production/freeroam-modular-presence-20261208/profiles-v251/canvas-contact-sheet.png) a été examinée. Le [rapport navigateur](../production/freeroam-modular-presence-20261208/profiles-v251/canvas-report.json) conserve aussi l’écart de préhension de chaque composition à son zoom de 1,55.

## Limites conservées

Les images de corps restent frontales ou en trois quarts. Leur réflexion ne produit pas un nouveau profil anatomique, un dos, ni une vue de dessus. Les autres véhicules du catalogue conservent leur placement de repli, et les autres montures leurs repères antérieurs ; ce lot calibre les quatre identités nommées ci-dessus. Il ne produit pas de nouveaux cycles de mouvement pour ces transports.

Les silhouettes de films, les échelles biologiques en mètres et les faces cachées ne sont pas certifiées par ces coordonnées de présentation. Une revue artistique de tous les angles, de tous les raccords et des commandes adaptées reste nécessaire pour la fidélité 1:1 demandée.

## Reproduction

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/homeworld-traversal-profiles-v251.test.mjs \
  tests/homeworld-traversal-avatar-v246.test.mjs

node --experimental-strip-types --test --test-concurrency=1 \
  --test-name-pattern='seated cycles|exact reflection|anatomy lengths|unreachable anchors|mount/dismount reversal|dismounted stance|all profile poses preserve|original on-foot state' \
  tests/mounted-hunter-animations.test.mjs tests/mounted-body-profiles.test.mjs

TRANSPORT_PROFILES_V251=1 CHROMIUM_PATH=/path/to/chromium \
  node scripts/qa-freeroam-modular-v246.mjs
```

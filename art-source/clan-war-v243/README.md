# ClanWars V243 — convoi sur la fissure et accessoires d’assaut

Base : `009c81d9b7de0b621eb12cb4933600f6e1c44703` (PR254). Génération et contrôle du 5 décembre 2026.

Ce lot ajoute **46 PNG indépendants** au registre commun : **693 fichiers au total**, contre 647 avant V243. Il accompagne RTS17 / MAP09 et les opérations OR003 / OR024. Les identités U24, U19 et U17 suivent les références actives V236, avec leurs différences d’équipement entre les deux profils. Ces créations du projet restent à relire humainement : `humanArtValidated:false`, `canonCertified:false`.

## Contenu livré

| Sujet | Action ou état | Images nouvelles |
| --- | --- | ---: |
| U24 | `work / ice-probe`, quatre phases par profil | 8 |
| U24 | `idle / polar-watch`, quatre poses de veille par profil | 8 |
| U19 | `work / ice-brace`, quatre phases de fixation par profil | 8 |
| U17 individuel | `carry / carry-patient`, quatre pas par profil, mains occupées par le passager séparé | 8 |
| U19 blessé source | `carried` et `ground`, une pose par état et profil | 4 |
| Glace | Plaque saine, fissurée, rompue, support stabilisé | 4 |
| Charge du convoi | Un même chargement arrimé sur son traîneau, deux profils | 2 |
| Assaut | Fausse piste, râtelier fermé, alimentation ouverte et coupée | 4 |
| **Total** | **32 poses d’action, 4 états fixes du blessé, 10 accessoires** | **46** |

Huit images de traction U19 V241 sont réutilisées sans changer leurs pixels, dimensions, pivots, cadence ou preuves historiques. V243 ajoute seulement `ropeAnchor` aux entrées correspondantes ; leur provenance reste `generated-v241`. Ces images ne sont pas comptées une seconde fois.

Les quatre poses du blessé ne constituent ni quatre nouvelles recrues ni une animation de blessure. Le registre conserve trente rôles, la marche gauche/droite pour les trente rôles, douze raccords d’attaque et dix-huit raccords de soutien selon les mouvements par défaut. `runtime-inventory.json` distingue également les sémantiques de soutien explicites.

## Identités et objets physiques

U24 conserve la peau mouchetée, les mandibules, les dreadlocks cerclées, les pièces d’armure et la fourrure de sa référence. Son arme existante sert à sonder ; la poche chauffante reste sur la hanche anatomique droite. Le profil gauche est dessiné séparément et ne déplace pas cette poche sur la hanche proche.

U19 conserve son paquetage à poches et sa couverture roulée. Sa fixation utilise les mains vides du sprite devant le support réel de la mission. La charge n’est jamais peinte dans son cycle de traction : les deux images de traîneau représentent les deux orientations du même objet complet arrimé. Elles ne doivent pas être superposées à un deuxième coffre de cargaison. L’œil d’attelage est entièrement visible, à l’avant du patin.

Le nouveau U17 représente **un seul porteur**. Le brancard plié de son identité est rangé à l’arrière, et le patient U19 est rendu derrière lui avec sa propre référence d’identité. Les anciennes images V238 `carry-wounded` restent des compositions d’équipe à deux porteurs, conservées pour les anciens contrats latéraux ; elles ne servent pas à représenter le U17 individuel de RTS17. La sémantique `carry-patient` sélectionne exclusivement les nouvelles images.

Les accessoires d’assaut restent fermés ou mécaniques : aucune arme libre inventée, aucun texte ou glyphe présenté comme authentique, aucun effet électrique pour la coupure de fourniture. La piste artificielle contient des griffures de terre séparées par une vraie transparence. Le support de glace représente un kit matériel fini installé par l’action de mission.

## Contrats de rendu

`CombatFrameV235.passengerAnchor` est le point d’appui du passager sur le haut du dos du porteur, exprimé dans les pixels du PNG recadré. `resolveClanWarCasualtyArtV243('W3-U19', facing, state)` renvoie le PNG séparé, sa hauteur adulte de référence et, pour `carried`, son `supportAnchor`. Le corps au sol doit être retiré de son ancien emplacement dès qu’il a un porteur ; le rendu au dépôt utilise la pose `ground`.

Les deux corps sont normalisés vers **une même hauteur adulte cible**. Chaque source possède sa propre hauteur équivalente avant recadrage : U17 640 px, U19 porté droit 1 600 px, porté gauche 1 460 px, U19 au sol 2 200 px. Cette calibration suit la taille de la tête et des membres ; la silhouette tassée du passager n’est pas agrandie à la hauteur d’un personnage debout. `qa/composition-geometry.json` conserve les huit placements calculés à une hauteur cible commune de 300 px.

Pour la traction, `ropeAnchor` désigne le centre de la prise avant réellement occupé dans chaque image V241. Les huit coordonnées sont sur des pixels de main dont l’alpha dépasse 128. `CombatTerrainV235.hitchAnchor` désigne le centre de l’œil d’attelage, qui est volontairement vide. La corde appartient au monde ; elle joint ces deux points, tandis que le porteur regarde le traîneau et peut avancer à reculons. La planche de contrôle ne contient qu’un traîneau par porteur.

Les quatre états de glace partagent le même point d’ancrage dans le canevas source et la même hauteur de référence. Le trou de la plaque rompue retire réellement les pixels du centre. Les deux états de l’alimentation conservent de même le châssis, le pivot et l’échelle. Le levier et la position du volet indiquent l’état mécanique.

IDs des accessoires :

- `mission-ice-sound`, `mission-ice-cracked`, `mission-ice-broken`, `mission-ice-support-braced` ;
- `mission-convoy-sled-left`, `mission-convoy-sled-right` ;
- `mission-false-trail`, `mission-arsenal-rack-closed`, `mission-arsenal-feed-open`, `mission-arsenal-feed-closed`.

## Production, sources et rejets

Toutes les images d’origine proviennent de `image_gen.imagegen`, avec transparence demandée. `generation-prompts.json` conserve les instructions exactes, références, chemins de sortie et empreintes SHA256. Les originaux du service restent à leur emplacement ; leurs copies sous `sources/` sont identiques octet pour octet.

**25 sources PNG sont conservées : 22 retenues et 3 rejetées visuellement.** Les deux premières poses de passager laissaient les avant-bras trop bas pour les prises du porteur. Les retouches retenues replient les bras ; les hauteurs d’appui ont ensuite été vérifiées en composition. Une tentative supplémentaire du profil gauche a produit un raccord de bras qui paraissait détaché et a été écartée. Ces trois images sont des preuves de rejet, sans entrée runtime.

Trois requêtes antérieures ont échoué sans fournir d’image. Le service a retourné HTTP 400, `moderation_blocked`, étape `output`, catégorie `other`, avec les identifiants `590e1237-4706-4f47-a791-47b4830649ea`, `69fe78b4-b215-4d5c-b693-334952ca51d1` et `1174e040-fbe6-427c-b21d-e2a9698bfa4d`. Les messages exacts sont conservés. Le service ne précisait pas d’autre raison ; il ne s’agissait pas d’un refus d’approbation Git ou de publication. Les versions simplifiées des requêtes ont ensuite été traitées par le même outil intégré.

L’extraction effectue uniquement des découpes rectangulaires avec Sharp. Elle ne modifie aucun échantillon de couleur ou d’alpha, ne retourne pas les images et ne répare pas l’anatomie. Le test compare les quatre canaux de chaque pixel des 46 sorties à leur rectangle source : **zéro différence**, alpha maximal des bordures **2/255**, 46 empreintes de pixels distinctes. Les planches QA redimensionnent et composent des aperçus pour examen ; elles ne sont pas utilisées comme sprites runtime.

## Vérification et reproduction

Depuis la racine du dépôt :

```bash
node art-source/clan-war-v243/extract-art.mjs
node art-source/clan-war-v243/build-art-qa.mjs
node art-source/clan-war-v243/build-runtime-inventory.mjs
node --experimental-strip-types --test tests/clan-war-art-actions-v243.test.mjs tests/clan-war-art-actions-v242.test.mjs tests/clan-war-art-actions-v241.test.mjs tests/clan-war-art-support-v238.test.mjs tests/clan-war-art-expansion-v236.test.mjs
```

Résultat ciblé : **25 tests passés, aucun échec**. Le test historique V236 a été actualisé pour la vraie veille U24 ; les autres rôles gardent leur attente dérivée existante. Le lint des fichiers du lot ne comporte aucune erreur ; trois avertissements `no-img-element` déjà présents subsistent dans la galerie. La validation commune et les captures du navigateur sont suivies séparément par l’intégration.

Planches inspectées : `qa/contact-sheet.png` pour les 46 images ; `qa/carrier-patient-composition.png` pour les huit poses composées et les états au sol ; `qa/haul-hitch-composition.png` pour les huit raccords physiques ; `qa/haul-anchor-review.png` pour la lecture des prises V241. La galerie ajoute « Gestes du convoi », où les nouvelles actions, les deux corps composés et les poses du blessé peuvent être examinés et téléchargés séparément.

La concordance RGBA prouve la fidélité de la découpe aux sources produites. Elle ne constitue pas une certification canonique 1:1, une validation culturelle exhaustive ni une approbation artistique humaine. La continuité fine de chaque cycle et les proportions en situation réelle restent soumises à cette relecture.

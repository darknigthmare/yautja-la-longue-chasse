# Adaptateur PHG de The Isles — V283

## Contrat livré

`createIslesEquipmentV268` accepte maintenant `modelIds`, une table optionnelle de modèles déjà validés par le propriétaire de l'apparence. La table est copiée et figée dans la session. Le moteur conserve les identités de famille existantes ; les profils de `weaponModelGameplay.ts` déterminent les caractéristiques du modèle, sa charge, sa réserve et son mécanisme. Sans table de modèles, l'adaptateur historique reste actif.

Le chargeur ne constitue pas une seconde réserve : chaque tir accepté retire une munition du total porté et une place du chargeur. Le rechargement ne crée aucune munition. Un changement d'arme ou la suspension interrompt le rechargement sans remplir le chargeur. Les chargeurs énergétiques consomment leur énergie au tir et se réarment selon leur propre délai. La chauffe du modèle et celle de l'ancien adaptateur ne sont pas cumulées.

Les projectiles emportent leur modèle au lancement. Le Crossbolt tourne au maximum selon la vitesse angulaire commune, dans les trois dimensions. Le propriétaire de la scène doit transmettre `guidanceEnabled: true` seulement pendant la visée avec un masque porté et fonctionnel. Le moteur exige aussi le même modèle actif, un acteur vivant et disponible, et les deux trajets visibles acteur–visée et projectile–visée. Perdre une condition arrête la correction de direction, sans changer l'identité ni la vitesse acquise du projectile.

Le Trident conserve un seul exemplaire physique et les lames deviennent l'arme de mêlée lorsqu'il est lancé. Le fouet Oni produit un projectile réel ; seule sa victime contactée reçoit la traction. Les impacts sont classés par leur premier contact segment/sphère, afin que l'ordre de stockage des ennemis ne décide pas de la première victime. Les retours bloqués se déposent physiquement ; récupérer exige une proximité accessible, un acteur vivant et une durée non expirée. La capacité du modèle borne la restitution. Le callback optionnel `groundHeight` place ces objets sur le terrain de la scène.

La mêlée directe et les techniques passent par le même profil figé, y compris les combos propres aux modèles. La fente lourde d'Exalted fournit `lungeSpeed` au déplacement natif ; l'hôte doit transmettre cette vitesse au solveur de collision. Aucune fenêtre d'invulnérabilité d'esquive n'est ajoutée.

## API pour la scène

- `islesWeaponModelIdV283(state, weaponId)` : modèle de session.
- `resolveIslesWeaponAttackV283(state, weaponId, chargeSeconds?)` : attaque du modèle ou de l'adaptateur historique.
- `islesMeleeWeaponForV283(state, weaponId)` : arme réelle de mêlée, y compris le repli sur les lames.
- `islesWeaponLoadedV283(state, weaponId)` : réserve, délai, chargeur et rechargement réels pour la présentation du carreau.
- `islesWeaponHeatV283(state, weaponId)` : chauffe et surchauffe du modèle ; repli sur les valeurs historiques sans modèle.
- `stepIslesEquipmentV268` : entrées additionnelles `guidanceEnabled` et `groundHeight`, sortie additionnelle `lungeSpeed`.

## Vérification

Le reçu `verification.json` lie les résultats aux empreintes des trois sources. La suite finale réussit **43/43** : 18 nouveaux scénarios et les 25 scénarios de support inchangés. Elle comprend une fente Exalted passant réellement par le déplacement Isles contre une paroi et un contrôle explicite de l'absence d'invulnérabilité.

La recette historique `isles-parity-v268.test.mjs` conserve **39 réussites et quatre échecs**, identiques sur V282 intacte et sur V283. Ces quatre assertions demandent le nom et les dégâts d'une famille de support alors que son attaque de mêlée utilise déjà les lames dans la base V282. Le fichier et ses assertions restent inchangés. Le résultat n'est pas présenté comme un succès de cette recette.

Les premiers essais restent séparés : le premier groupe concurrent a interrompu un fichier de support sans établir la cause ; l'exécution isolée a réussi. Le premier essai de fente plaçait sa paroi trop loin de son bref déplacement ; le départ a été rapproché, les assertions et le moteur n'ont pas été changés pour faire disparaître un obstacle.

## Limites du lot

Ce raccord ne prétend pas livrer les effets de brûlure ou de saignement dans The Isles, ni les mécaniques soniques Jotun, les boucliers, les drones, les mines et les dispositifs de chasse. Les statistiques et la chauffe d'une lame nommée ne constituent pas sa chaîne complète d'effets persistants. Aucun nouveau projectile 3D ni validation artistique 1:1 ne découle de ces tests. La scène, son HUD, son audio et ses contrôles navigateur sont qualifiés séparément. Aucune structure de sauvegarde de campagne ni aucun protocole réseau n'est modifié ici.

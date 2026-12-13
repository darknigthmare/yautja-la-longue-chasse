# Jeune et Chasseuse — têtes distinctes et adaptation des biomasks

Ce lot ajoute **deux morphologies originales du projet**, chacune avec deux états
de tête. Jeune et Chasseuse ne réutilisent plus le visage de référence Classique.
Leur dessin n’est ni le portrait d’un personnage de film ni une définition
universelle de l’anatomie des jeunes ou des femelles Yautja.

## Les quatre ressources

| Gabarit | État nu, mandibules relâchées | État replié sous une coque fermée |
| --- | --- | --- |
| Jeune | `public/game/sprites/v62/heads/young-head.png` | `public/game/customisation/biomasks/rig-heads/young-reference.webp` |
| Chasseuse | `public/game/sprites/v62/heads/huntress-head.png` | `public/game/customisation/biomasks/rig-heads/huntress-reference.webp` |

Chaque image mesure 1254 × 1254 pixels avec transparence. Les états repliés
gardent la tête sans équipement : le biomask est toujours une couche séparée.
Ils ont été générés depuis leur tête correspondante, puis exportés en WebP sans
perte, sans recadrage, redimensionnement ou peinture supplémentaire. Les
différences de couleur entre génération nue et repliée sont conservées ; une
identité de pixels n’est pas revendiquée.

Les demandes de génération sont conservées dans [prompts-bare.json](prompts-bare.json)
et [prompts-folded.json](prompts-folded.json). La référence de style est la tête
Classique du projet. Les quatre sources précédentes Classique, Ancien, Super et
Feral restent intactes, de même que les six têtes du style historique.

## Placement anatomique mesuré

Les repères des yeux et des mandibules sont enregistrés avec les empreintes des
images dans `app/game/data/hunterHeadDistinctRegistrationV1.json`. Les points
des articulations sont des repères techniques placés sur le dessin généré ;
ils ne constituent pas une mesure d’anatomie canonique.

La limite basse du cou est mesurée sur les pixels d’alpha supérieur à 16.
Pour Jeune, la dernière rangée visible est y1115, avec un centre à x652 ; pour
Chasseuse, y1160 avec un centre à x647. Les placements raccordent ces repères au
même point du rig, environ **(137,3317 ; 103)**. L’échelle des images de tête est
uniforme : leur proportion carrée est conservée.

| Gabarit | Placement de tête X/Y | Largeur et hauteur du rectangle |
| --- | --- | ---: |
| Jeune | 86,893929 / 16,667925 | 97,007547 |
| Chasseuse | 85,982459 / 10,857143 | 99,523810 |

## Adaptation de base du biomask

La distance entre les iris ne suffit pas à dimensionner toute la coque : une
tête peut avoir un visage étroit et un crâne plus haut. Le quatrième nombre
optionnel des sockets donne donc une échelle verticale distincte. L’échelle
horizontale suit l’écartement des yeux ; la verticale suit la distance entre
leur centre et le sommet du crâne visible. Les proportions sont exprimées par
rapport à la tête de référence Classique.

| Gabarit | Centre des yeux X/Y dans le rig | Échelle X | Échelle Y |
| --- | --- | ---: | ---: |
| Jeune | 148,935439 / 65,249057 | 0,766483 | 1,020619 |
| Chasseuse | 150,545951 / 62,603175 | 0,936813 | 1,028787 |

`hunterMaskRigPlacement` utilise ces deux facteurs pour le rectangle du masque.
`hunterLaserEmitter` applique les mêmes facteurs aux logements des pointeurs,
puis la correction du couple masque/tête et la transformation animée de la tête.
Les effets d’yeux suivent les coordonnées normalisées du rectangle déjà recalé.
Les anciens sockets à trois nombres continuent à utiliser une échelle uniforme.

Cet ajustement est une **base géométrique** pour chaque masque porté. Il ne
remplace pas la vérification visuelle de chaque couple de tête et de coque, en
particulier pour les ouvertures, les cornes et les silhouettes inhabituelles.

## Réglages personnels existants

Le format de sauvegarde et les clés `native|masque|gabarit|style` restent les
mêmes. Les offsets, dimensions, rotations, pivots et profondeurs déjà saisis
sont conservés ; la correction personnelle s’applique au nouveau placement de
base. Le changement de sprite ne supprime ni n’écrase ces valeurs.

**Les anciens réglages Jeune/Chasseuse peuvent demander une nouvelle revue** :
ils avaient été faits lorsque ces deux gabarits partageaient la tête Classique.
L’inspection sans équipement permet de les reprendre sur leur anatomie actuelle.
Une remise à zéro volontaire concerne le couple sélectionné, sans purger les
autres réglages du personnage.

## Atelier de visage et planche de comparaison

L’atelier `/dev/face-fx` utilise désormais le placement de masque propre à la
tête sélectionnée, ainsi que son état replié sous une coque fermée. Une visière
ouverte garde sa tête nue animée. Cet atelier expose le réglage de base ; les
profils personnels se règlent dans l’inspection du personnage.

La planche du test navigateur de mélange facial adapte sa hauteur au nombre de
familles. Les deux nouvelles lignes ne sont plus coupées par la hauteur fixe
prévue pour quatre familles. Le reçu de cette planche contient ses dimensions
et les limites de chaque ligne, vérifiées avant son enregistrement.

## Vérification disponible et statut artistique

Le [relevé des sources](../head-readiness-distinct-20261210/README.md) documente
24 images de tête, six dessins distincts dans chaque style et les écarts entre
états nu/replié. Les déplacements des iris et de l’extrémité du cou restent
inférieurs à 0,5 pixel du rig pour les deux nouvelles têtes. Le même dossier
conserve les empreintes et le journal des 49 tests de sources, d’animation
faciale et de notices anatomiques.

`tests/biomask-head-registration-v2.test.mjs` contrôle aussi les ratios de
registration et le maintien des positions locales des logements laser sur les
475 options natives, avec ajustement personnel et changement de direction. Ce
contrôle mathématique ne vaut pas revue artistique de 475 masques.

Les nouveaux dessins gardent le statut **`generated-unvalidated`**. Leur
qualification artistique humaine, les contacts de tous les équipements et la
fidélité de toutes les combinaisons portées demeurent des vérifications séparées.
Les essais d’anatomie doivent conserver les armures et accessoires séparés
désactivés ; les images qui contiennent déjà un vêtement ou un casque peints
restent signalées explicitement.

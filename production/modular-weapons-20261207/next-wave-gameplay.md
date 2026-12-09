# Reprise gameplay — audit des 47 kits et prochaine vague NECA

Date : 7 décembre 2026. Branche de travail : `feat/yautja-arsenal-continuation-20261207`.

## Résultat de cette passe

Cinq défauts reproduits dans le combat réel sont corrigés : la mêlée pouvait traverser un couvert protecteur, la grâce initiale des projectiles désactivait tous les obstacles pendant les premières 140 ms du tir, le Smart Disc dépassait sa limite de contacts au retour, le recul horizontal des cibles traversait les murs structurels et les projectiles récupérables sautaient au sol global au lieu de tomber sur leur support réel. Les tests exécutent maintenant les vrais contacts, tirs et dégâts de `HuntCanvas`, avec des chemins ouverts et bloqués, la récupération et les projectiles hostiles.

Six profils spécifiques sont ajoutés pour Armored Lost, Scout, les deux armes Renegade, l’arme d’aile A du Blade Fighter et le disque Golden Angel. **Les profils wing gun B et lanceur Blade Fighter ne sont pas ajoutés** : leurs générations ont été refusées et aucun art n’a été livré pour ces candidats. Les coefficients sont des décisions d’équilibrage de La Longue Chasse. Ils ne constituent ni des statistiques officielles PHG, ni des mesures canoniques des accessoires.

La première passe ciblée compte **78 tests réussis, aucun échec et aucun test ignoré**, sur le catalogue initial de **47 kits / 172 pièces**, dans un ensemble de **213 entrées dont 211 modèles d’armes**. Les six nouvelles identités ont ensuite été intégrées par le parent : le relevé courant est **53 kits / 196 pièces / 219 entrées / 217 modèles d’armes**. Une passe complémentaire après la correction du recul donne **27/27 PASS**, dont les tirs réels des **18 kits à projectile** et les contacts des **24 kits de mêlée** désormais installés. Les six nouveaux modèles participent donc à cette vérification native ; Golden Angel participe aussi au plafond de contacts du disque. Ces deux résultats portent sur des périmètres et des états du code distincts.

## 1. Les cinq défauts corrigés

### Contact de mêlée à travers les couverts

`updatePlayerMeleeCombat` contrôlait les plateformes structurelles mais pas les volumes de `world.covers`. Un fouet pouvait ainsi infliger ses dégâts et son contrôle à travers un couvert, et le Katana Samurai pouvait y appliquer une blessure.

Reproductions avant correction, avec un ennemi à 500 PV et un couvert protecteur entre la cible et le chasseur : le fouet Wolf abaissait la vie à **476**, le Katana Samurai à **469,84**. Les premiers tests échouaient sur ces valeurs réellement produites par `damageEnemy`.

La sélection des contacts exclut désormais les cibles dont le trajet centre à centre traverse un couvert avec une occlusion d’au moins 0,5. Les piliers déjà détruits sont retirés de ce calcul. Le contrôle précède les dégâts, la blessure, la traction et l’enregistrement de la cible dans le swing. Un couvert retiré pendant les frames actives permet ensuite un unique contact normal.

Les chemins ouverts, couverts légers, couverts détruits et obstacles situés derrière la cible restent valides. Les barrières structurelles existantes conservent leur contrôle. Il s’agit d’une collision de gameplay fondée sur les volumes du monde et les hitboxes ; les pixels du sprite ne deviennent pas une simulation physique de chaque lame ou maillon.

### Grâce de lancement trop large pour les projectiles

Les tirs du joueur et des ennemis créent un projectile avec `coverGraceSeconds = 0.14`. Auparavant, le test des couverts et plateformes était entièrement sauté pendant ce délai. Un tir Eye of Ra fraîchement lancé pouvait ainsi abaisser un ennemi protégé de **500 à 442,4 PV**.

Le nouveau contrôle calcule toujours le premier obstacle rencontré le long du déplacement. La grâce permet seulement à un tir de sortir du couvert non structurel contenant déjà son point de départ. Elle ne neutralise pas un second couvert. Un projectile né dans l’intérieur d’un mur structurel reste bloqué.

Le disque et le grappin conservent leur retour : lorsqu’ils viennent de toucher la surface d’un mur, un déplacement qui quitte cette surface peut s’en éloigner sans être réabsorbé par le même contact. Cette exception est limitée à la surface et à la direction sortante. Le retour normal rend le stock lors du rattrapage effectif, jamais au seul changement du drapeau `returning`. Le moteur conserve aussi ses récupérations de sécurité après obstruction du trajet de retour, expiration ou sortie des limites du monde ; ces règles sont des adaptations du jeu.

La correction s’applique aussi aux projectiles hostiles. Elle ne change ni les dégâts ni les coûts ni les cadences des armes déjà livrées.

### Limite de contacts du Smart Disc dépassée au retour

La limite de quatre contacts provoquait bien le retour, mais elle était vérifiée seulement après le dégât. Au tick suivant, une nouvelle cible sur ce trajet pouvait recevoir un cinquième impact. Reproduction avec le vrai lancement : quatre cibles à 500 PV passent à 430, le disque revient avec quatre identifiants touchés, puis une cinquième cible entre sur le retour et passe à 430 ; la liste contient alors cinq identifiants. Le nouveau test échouait effectivement sur 430 au lieu de 500.

Le traitement des contacts vérifie maintenant le budget total avant de chercher une nouvelle collision de cible. L’aller et le retour partagent le même plafond. Un rappel manuel avant le plafond peut encore employer les contacts restants ; une fois le budget épuisé, le disque continue à revenir sans infliger d’impact supplémentaire. Le nombre quatre n’est pas modifié, et les cibles déjà touchées restent exclues.

Le test couvre tous les Smart Discs modulaires installés, un rappel anticipé, un retour après épuisement du budget et le rattrapage réel. Un second cas vérifie séparément qu’un retour bloqué ou expiré rend toujours exactement une charge selon les règles de sécurité existantes. Ces règles ne sont pas présentées comme un pouvoir de téléportation canonique.

### Recul horizontal à travers un mur structurel

Les deux pistes restantes ont été reproduites après la première passe, sans modification de données. Le recul a été retenu pour cette correction limitée, car il peut introduire une cible dans une zone solide et perturber directement le combat. Le dépôt des objets récupérables a ensuite fait l’objet de la passe physique dédiée décrite ci-dessous.

Reproduction du recul : une action réelle du gantelet Jotun touche une cible placée devant un mur. Le bord droit de la cible commence à x=1 298 et le mur à x=1 308. Après six frames de 1/60 s, le bord atteint x=1 339,9033 : la pénétration est de **31,9033 pixels**. Les dégâts et l’impulsion proviennent de `playerWeapon`, puis le déplacement passe par `updateRegularEnemy` ; aucune impulsion fictive n’est injectée.

`stepEnemyMeleeHitReaction` reçoit maintenant les plateformes et le sol du monde et soumet son déplacement horizontal à `resolvePlatformMotion`, le solveur déjà employé par les déplacements ordinaires. Le corps est balayé jusqu’à la face proche du mur et l’impulsion horizontale est arrêtée en cas de contact. L’arc vertical, le sol de réception capturé, les dégâts et les délais de réaction restent ceux du système existant. Les deux appels, proie ordinaire et boss, sont raccordés.

Le test réel vérifie **24 combinaisons** : proie/boss, gauche/droite, mur solide/plateforme traversable/terrain ouvert, et grand pas de 0,2 s/six frames de 1/60 s. Il vérifie l’arrêt sur la face du mur, la conservation de la poussée en terrain ouvert ou à travers une plateforme à sens unique, l’absence de déplacement vertical ajouté et l’absence de nouveaux dégâts pendant le mouvement. Il échouait avant correction et passe après. Le risque est limité par la réutilisation du solveur existant et l’absence de changement à la réaction verticale ; une collision verticale complète pendant cette réaction reste hors de cette correction.

### Chute des projectiles récupérables vers leur support réel

La reproduction initiale concernait un vrai lancer de Combistick Wolf au-dessus d’une plateforme à y=422,6146 : le pickup apparaissait directement à y=617 sur le sol global y=624, alors que le support devait le recevoir à y=415,6146, rayon 7 compris. La charge n’était pas créée, mais elle changeait d’étage instantanément.

La transition vers l’état récupérable conserve maintenant le point d’impact et annule les dégâts ainsi que la vitesse du lancer. Aux ticks suivants, le projectile tombe avec la gravité de simulation existante, 1 850 px/s², et une vitesse verticale plafonnée à 1 200 px/s. Ces valeurs sont des paramètres du jeu. `resolvePlatformMotion` balaie son volume jusqu’au premier support rencontré : plateforme solide, plateforme traversable abordée par le dessus, ou couvert encore présent dont la protection atteint 0,5. Le sol global constitue le dernier support.

Un support au-dessus du point de dépôt ne remonte pas l’objet. Un impact sur une face latérale laisse l’objet tomber le long de cette face, et un grand pas de simulation ne saute pas une plateforme mince. Si le support disparaît ou si son couvert est détruit, la chute reprend. Les lancers récupérables rencontrent maintenant le plancher global pendant leur vol, ce qui évite de passer sous lui puis de remonter lors du dépôt. Seules d’anciennes positions déjà hors limites sous le sol conservent le bornage de compatibilité au plancher.

Le projectile reste récupérable et sans dégâts pendant sa chute. Le ramassage rend exactement une charge à son emplacement d’origine, même si les lames de secours sont sélectionnées. Un objet ramassé sort immédiatement de la liste des projectiles. La chute réutilise `x`, `y`, `velocityY` et `spentPickup` : aucun nouveau schéma de sauvegarde n’est ajouté. Une reprise `resume` conserve l’objet en chute et le stock dépensé ; sa pause initiale ne fait pas progresser la chute. Une reprise `retry` rembourse une charge et efface le projectile, selon le contrat existant.

Les tests effectuent les vrais lancers de Combistick Wolf, arc Dek, fusil-lance Feral et shuriken Wolf, puis leurs vrais contacts et dépôts. Les six cas de la nouvelle suite couvrent les trois types de support, le support supérieur ignoré, l’ordre des surfaces, un premier support mince sous un grand pas, une face latérale, le terrain libre, le tir vers le plancher, la disparition du support et la sauvegarde en pleine chute. La restitution est vérifiée après changement d’emplacement et sur plusieurs ticks, ainsi que dans les deux modes de checkpoint.

## 2. Périmètre des 47 kits existants

Les modèles ci-dessous sont ceux présents au début de la vague. Les noms courts évitent de répéter les identifiants complets, conservés dans le catalogue et les tests.

| Famille | Kits audités | Contrat actuel et contrôle utile |
| --- | --- | --- |
| Bras articulés — 5 | Jungle, Wolf, Scar, Celtic, Chopper | Support indépendant, stabilisation temporisée et acquisition accélérée ; aucun projectile. Activation, expiration, sauvegarde et conservation de l’identité testées. |
| Gantelets — 3 | Jungle, City, Jotun | Les deux calculateurs marquent sans dégâts. Jotun applique un vrai cône sonique avec visibilité, portée, recul et interruption. |
| Boucliers — 3 | Feral, Kwei, Lasershot | Garde frontale temporisée, consommation d’énergie, surcharge ; les impacts arrière et de zone restent distincts. |
| Lames de poignet — 12 | Jungle, City, Wolf, Feral, Dek, Scar, Celtic, Chopper droit, Viper droit, Viper gauche, Ahab trois lames, griffe Lasershot | Préparation/contact/récupération réels, déploiement selon modèle, cap de cibles et un contact par swing. Les douze entrent dans le test de couvert ; la latéralité ne multiplie pas les dégâts. |
| Fusils à énergie — 2 | Eye of Ra, pistolet plasma Wolf | Charge, énergie, chauffe et collision réelle. Les deux sont tirés contre un couvert et un mur dès le départ. |
| Épées — 4 | Exalted, Father, Dek, Samurai | Combos, limites de contact et coût ; la chauffe Father et la blessure Samurai conservent leurs identités. Les quatre passent le test de contact bloqué puis ouvert. |
| Arme d’hast — 1 | Trident Gladiator | Allonge de mêlée et nombre de cibles limités, sans transformation automatique en projectile. |
| Drones — 2 | Witch, Falconer | Accompagnement, repérage périodique avec visibilité, retour et sauvegarde ; aucun dégât. |
| Canons d’épaule — 5 | City, Wolf, Scar, Celtic, Chopper | Verrouillage, charge, énergie et chaleur par modèle. Tous sont tirés contre les deux types d’obstacles. |
| Fouets/tentacule — 2 | Fouet Wolf, tentacule Clan Leader | Contrôle uniquement après un contact réel ; aucun dégât, lien ou déplacement à travers le couvert après correction. |
| Smart Discs — 2 | Smart Disc PHG, Ancient Disc Cleopatra | Guidage, rappel, traversée limitée et restitution réelle ; le retour quitte correctement une surface bloquante. |
| Grappin — 1 | Canon Lasershot | Projectile à câble, traction sur la cible touchée et rappel ; aucun guidage emprunté au disque. |
| Arme lourde — 1 | War Club PHG | Impact de mêlée, préparation et récupération, nombre de cibles limité. |
| Arc — 1 | Arc Dek | Tension, lancement depuis l’ancre native et trait récupérable ; collision dès le départ. |
| Combisticks — 2 | Dek, Wolf | Mêlée et lancer sont tous deux exercés ; charge unique, récupération et lames de secours conservées. |
| Shuriken — 1 | Wolf | Lancer récupérable, sans guidage ni rappel automatique de Smart Disc. |

Le test de contact couvre **22 kits de mêlée**, Combisticks compris. Le test de tir couvre **14 kits à projectile**, également Combisticks compris. Les **13 kits des familles de support** complètent le périmètre : 22 + 14 − 2 + 13 = 47. Cette partition ne signifie pas que Jotun est inoffensif : son action sonique reste offensive.

Les tests existants de sauvegarde, de famille, de chaleur, de chargeur et de contrôle sont conservés. Une partie de leurs scénarios porte sur d’autres armes préexistantes, par exemple le fusil Broken Tusk ou le canon Assassin ; ces modèles restent couverts et ne sont pas ajoutés au décompte des 47 kits.

## 3. Six profils de la nouvelle vague

Valeurs calculées par `effectiveWeaponStats` puis `resolveWeaponModelAttack` au niveau 0, sans équipement modificateur et sans charge. Les portées sont des pixels de simulation, les dégâts sont les valeurs nominales avant armure, contexte de mêlée ou résistance de cible. La durée de récupération d’un swing peut aussi dépendre de la technique employée.

| Modèle / binding | Dégâts | Portée | Délai de tir nominal | Énergie / endurance | Capacité avant réarmement ; délai | Stock total de base ; récupération |
| --- | ---: | ---: | ---: | --- | --- | --- |
| `armored-lost-sword-neca` / `sword` | 31,32 | 136,4 | 0,4032 s | 0 / 10 | Sans chargeur | Pas de munition ; deux cibles au maximum |
| `renegade-battle-blade-neca` / `polearm` | 30 | 176 | 0,5184 s | 0 / 12 | Sans chargeur | Pas de munition ; deux cibles au maximum |
| `scout-long-range-blaster-neca` / `rifle` | 39,6 | 1 522,5 | 0,513 s | 0 / 0 | 1 tir ; 1,05 s | 24 tirs ; pas de récupération des tirs |
| `renegade-rifle-neca` / `rifle` | 22,56 | 892,5 | 0,1786 s | 0 / 0 | 6 tirs ; 1,5 s | 24 tirs ; pas de récupération des tirs |
| `blade-fighter-wing-gun-a-neca` / `rifle` | 28,8 | 1 155 | 0,228 s | 0 / 0 | 5 tirs ; 1,6 s | 24 tirs ; pas de récupération des tirs |
| `golden-angel-smart-disc-neca` / `smart-disc` | 65,8 | 851,2 | 7,56 s | 20 / 0 | Pas de chargeur | 1 disque ; guidage, rappel et récupération |

Le stock total inclut les tirs déjà disponibles dans le chargeur abstrait ; il ne s’ajoute pas à cette capacité. Actionner le tir après épuisement de la capacité engage le réarmement, une fois le cooldown écoulé. Le délai de réarmement s’ajoute donc au rythme des demandes : la colonne « délai nominal » n’annonce pas une cadence continue ignorant les rechargements. Le temps de pause ne fait pas progresser ce réarmement. Un changement d’arme ou la pause l’interrompt, et la reprise redemande une opération complète sans rendre les tirs déjà consommés.

La réserve maximale et les améliorations restent celles de la famille équipée. Il n’existe pas de nouvelle réserve par silhouette indépendante de l’inventaire réel. Les tests vérifient les trois niveaux d’amélioration pour les compromis des fusils, ainsi que l’interruption, les checkpoints et le reliquat de réserve pour chacun des trois profils à réarmement.

### Usages et limites assumés

**Armored Lost** garde une lame fixe. Son allonge et son impact augmentent, avec une récupération plus lente. La couleur rouge du tranchant n’ajoute ni dégâts plasma ni chaleur ni blessure spéciale. **Renegade battle blade** reste une arme d’hast fixe à deux extrémités, avec un balayage limité à deux cibles et un contact par cible. Son second bout ne crée pas un second impact automatique ; elle n’acquiert pas de lancer télescopique.

**Scout** est un tir direct de précision à grande portée et un seul tir avant réarmement. Sa vitesse nominale vaut 1 568 px/s. Le binding `rifle` est délibéré : le binding `energy-rifle` lui imposerait la charge et les dégâts de zone de cette famille, que les références n’établissent pas. Le choix du projectile de jeu ne certifie pas le type de munition fictionnel.

**Renegade rifle** privilégie les tirs rapprochés, au prix d’une portée et d’un impact inférieurs. **Wing gun A** frappe plus fort et plus loin, mais tire moins vite et recharge après cinq tirs. Les deux projectiles vont à 1 400 px/s. Aucun ne reçoit de rafale retardée, d’autoguidage, de charge explosive ou de chargeur mobile imaginaire. Les compteurs de capacité et rechargement sont abstraits pour le jeu ; les découpes natives peuvent donc rester fixes.

L’action de récupération physique déjà exécutée par les lance-projectiles existants est maintenant également exposée dans leur liste d’actions. Elle ne crée aucun nouveau modèle : le lanceur Blade Fighter demeure bloqué et absent de cette vague.

**Golden Angel** conserve le guidage et le rappel de la famille Smart Disc. Son trajet nominal est plus long, avec une vitesse de 787,2 px/s, un impact réduit et un maximum de quatre contacts. Le chemin de tir ne crée pas un deuxième disque pendant le vol du premier. Le retour normal restitue la charge au rattrapage réel ; le moteur conserve son rappel de sécurité si le retour devient bloqué, expiré ou hors des limites. Les accessoires ouvert et fermé photographiés ne prouvent pas une animation interne continue : le profil n’impose aucune durée de déploiement ni articulation cachée.

## 4. Références et ce qu’elles établissent

Les images sources, éditions, réserves visuelles et sommes de contrôle sont recensées dans [`research/next-wave-20261207.md`](research/next-wave-20261207.md) et son JSON. Elles ont été vérifiées par l’agent de références ; ce rapport gameplay n’ajoute pas de mesure physique à ces observations.

- [NECA Ultimate Scout](https://necaonline.com/2020/02/predator-2-7-scale-action-figure-ultimate-scout-predator/) décrit un fusil longue portée et un accessoire replié porté au dos. Ni le type d’énergie, ni la capacité, ni une charnière de transformation ne sont déduits de cette description.
- [NECA Ultimate Armored Lost](https://necaonline.com/2020/02/predator-2-7-scale-action-figure-ultimate-armored-lost-predator/) fournit l’identité de l’épée. Les photos établissent sa lame sombre et son bord rouge ; elles ne démontrent pas un effet énergétique.
- [NECA Renegade TRU 2015](https://store.necaonline.com/blogs/tru-exclusives/172397959-toys-r-us-exclusive-pre-order-alien-vs-predator-action-figure-2-pack-with-mini-comic) identifie un fusil et une arme à lame. Les [photographies du coffret](https://www.toyark.com/2015/08/25/toyark-first-look-alien-vs-predator-toys-r-us-exclusive-kenner-style-2-pack-by-neca-174021) précisent la silhouette ; aucune capacité de tir ni cinématique de chargeur n’est certifiée.
- [Le plan et les photos NECA Blade Fighter](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-blade-fighter-vehicle-and-packaging) distinguent deux profils d’armes d’aile, un lance-projectile, des canons courts montés sur rotule et des grandes lames de véhicule. Les dimensions 4,5 et 4 pouces concernent le jouet. A/B sont nos repères de production et ne prouvent pas une affectation gauche/droite.
- [NECA Golden Angel](https://necaonline.com/2018/02/predator-2-7-scale-action-figure-ultimate-elder-the-golden-angel/) identifie le disque. Les [photos de première main](https://www.toyark.com/2019/01/30/elder-predator-the-golden-angel-ultimate-figure-by-neca-exclusive-1st-look-photo-shoot-330751) montrent les accessoires ouverts et fermés, avec une limite explicite sur leur cinématique.

## 5. Vérification exécutée

```bash
node --test --test-reporter=spec --test-concurrency=1 \
  tests/weapon-model-gameplay.test.mjs \
  tests/weapon-model-world-collision.test.mjs \
  tests/weapon-model-checkpoint.test.mjs \
  tests/produced-arsenal-hunt-runtime.test.mjs \
  tests/hunt-melee-combat.test.mjs
```

Résultat observé de la première passe : **78/78 PASS**, aucune exception, aucune exclusion. Le nouveau fichier `weapon-model-world-collision.test.mjs` compile le module complet `HuntCanvas`, crée ses vrais états, appelle ses fonctions de tir/contact et passe par le vrai `damageEnemy`. Il ne remplace pas les dégâts par un callback simulé. Les anciennes assertions de mêlée sont conservées ; leur fixture contient désormais les vrais couverts et la fonction d’occlusion utilisée en production.

Les neuf cas de collision de la première passe couvrent notamment les 22 modèles de mêlée, les 14 modèles à projectile, les couverts souples/détruits, la sortie d’un couvert initial, un second obstacle, une origine à l’intérieur d’un mur, le retour de disque/grappin, le budget global de contacts du disque, sa récupération de sécurité et les tirs ennemis. Les fusils et lance-projectiles sont déjà inclus dans la sélection dynamique : les futurs kits installés seront automatiquement ajoutés à ce test, sans liste de silhouettes cachée.

Les six cas supplémentaires du fichier de profils vérifient l’identité des modèles, l’absence d’énergie/charge/saignement non prévus, les rôles distincts et les cycles de réarmement de Scout, Renegade et wing A. Un checkpoint restauré ne partage pas son compteur avec l’original ; une réserve disparue pendant le rechargement ne réapparaît pas.

La commande de collision est ajoutée au workflow `modular-weapons-gameplay.yml`. Aucune génération de catalogue, export de profils compilés, modification des PNG ni publication distante n’a été effectuée par cette passe gameplay. Le parent a intégré les six nouveaux kits et gère l’export et la recette consolidée.

Après cette intégration et la correction du recul horizontal, la commande `node --test --test-reporter=spec tests/weapon-model-world-collision.test.mjs tests/hunt-melee-combat.test.mjs` donne **27/27 PASS** : 10 cas de collision réelle et 17 cas de mêlée existants. La sélection dynamique retrouve 24 modèles de mêlée et 18 modèles à projectile, et le dixième cas ajoute la matrice Jotun/proie/boss. Le graphe TypeScript et la suite intégrale relèvent de la recette consolidée du parent ; cette passe ne les revendique pas.

La correction physique dédiée est vérifiée par `node --test --test-reporter=spec --test-concurrency=1 tests/weapon-model-recovery-physics.test.mjs tests/produced-arsenal-hunt-runtime.test.mjs` : **31/31 PASS**, dont les six nouveaux cas physiques et les 25 cas de combat natif conservés. Le test AST historique importe le vrai solveur de plateformes et extrait la vraie constante de gravité. La suite physique est ajoutée au workflow. La suite de collision globale est ensuite relancée séparément : **10/10 PASS**. Elle vérifie le contrôle des obstacles, le retour des disques et les réactions Jotun après l’ajout du plancher pour les projectiles récupérables.

## 6. Éléments restant à traiter

- **Six arts intégrés** : leurs tirs et contacts sont inclus dans la passe native complémentaire. Les tests de montage, rendu, visée et la recette consolidée sont menés séparément par le parent. Le ressenti et l’équilibre en mission des nouveaux coefficients demandent encore une session de jeu.
- **Récupération sur terrain élevé — corrigée** : chute, premier support et conservation de la charge sont exercés par la suite dédiée ci-dessus. La collision emploie le volume de jeu du projectile ; elle ne prétend pas simuler séparément chaque pièce du sprite ni une collision par pixel.
- **Réaction verticale après impact** : le recul horizontal est désormais bloqué par les murs structurels. La trajectoire verticale continue d’utiliser son point de réception capturé ; les plafonds et supports rencontrés pendant cet arc ne sont pas ajoutés par cette correction limitée. Toute extension demande ses propres reproductions et tests de projection.
- **Rendu en escalade/extraction** : l’agent chargé du rendu vérifie séparément la cohérence du déploiement des canons entre aperçu DOM et chasse Canvas. Aucun résultat de cette revue n’est revendiqué ici.
- **Wing gun B et lanceur Blade Fighter** : générations refusées, sans images ; aucun profil dédié, kit, déblocage ou entrée de catalogue ajouté. Le candidat historique regroupant A et B ne doit pas être marqué intégralement livré après la seule production de A. Le lanceur conserve seulement une proposition de design future : famille `spear-gun`, projectile physique récupérable, une chambre, réarmement et aucune télé-récupération. Aucun de ces réglages de modèle n’est branché dans le code livré. Le ressort du jouet ne devient pas une propulsion fictionnelle certifiée.
- **Golden Angel plasma caster, canons articulés et grandes lames du Blade Fighter** : recherches/rigs à poursuivre séparément. Les armes d’aile tenues en main ne remplacent ni les canons courts montés sur le véhicule, ni son lance-projectile, ni ses deux grandes lames et leur support.
- **Mine laser Wolf et Oni** : leurs générations bloquées ne sont pas relancées. La mine demeure hors catalogue, hors `WEAPONS` et hors déblocages ; son code préparé n’a pas été étendu dans cette vague.

La passe ne prétend pas clore toutes les armes de la franchise, certifier les visuels 1:1, vérifier tout le graphe TypeScript ni valider une publication distante. Elle ferme cinq défauts de collision et de récupération démontrés, ajoute six profils explicites et exerce les six kits réellement intégrés dans les tests natifs de tirs et de contacts.

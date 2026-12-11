# V284 — Actions PHG et effets confirmés dans The Isles

## Point de départ

Suite du commit V283 `8c5957a4c5715af5f26e43a6c998057f0d9fb5e4`, dans la PR #312. Le contrôleur utilisait déjà les modèles réellement sélectionnés, le chargeur Crossbolt, les projectiles guidés et leurs collisions physiques. Les activations des familles de soutien et la transmission des brûlures/saignements n'étaient pas encore raccordées aux propriétaires de dégâts des Îles.

Le travail reste dans le moteur TypeScript existant : contrôleur d'équipement, simulations reverse/free/archipel, compositeur modulaire natif et scène Three. Aucun nouvel objet d'inventaire, aucune duplication d'arme pour une couleur, aucune migration de sauvegarde de campagne.

## Actions des équipements

| Équipement | Action raccordée | Limites conservées |
| --- | --- | --- |
| Gantelet Jotun PHG | Cône sonique frontal, interruption et recul | Sol requis, coût, chaleur, récupération, obstruction réelle et résistance au déplacement des boss |
| Gantelets Jungle, City et Feral NECA | Relevé temporaire des cibles visibles | Masque requis, aucun dégât, position observée figée, capacité et portée propres au modèle |
| Bouclier de poignet Feral | Déploiement et garde frontale de 1,4 s | Direction réelle de l'attaquant, absorption contre énergie, surcharge ; ni coup arrière ni gaz bloqué |
| Bras articulé | Stabilisation de huit secondes avec un plasmacaster | Acquisition accélérée et recul réduit, sans augmentation de portée |
| Drone de la Sorcière PHG | Unité consommable, camouflage après déploiement, impulsions de relevé | Charges et endurance du profil natif, ligne de vue, aucune attaque inventée |
| Drone Falconer | Reconnaissance, suivi, rappel et récupération | Batterie conservée entre sorties, obstacles et liaison réellement évalués |
| Éclaireur ailé de clan | Reconnaissance, ordres et retour au perchoir | Création originale du jeu, fatigue et repos distincts d'une batterie |

Les paramètres proviennent de `weaponModelGameplay.ts` et `huntScoutV1.ts`. Les durées, distances, coûts et réactions sont l'équilibrage de **La Longue Chasse**. Le repérage des gantelets et le comportement de l'éclaireur original ne sont pas présentés comme des pouvoirs attestés par les films.

Tir déclenche l'équipement sélectionné. Le HUD permet aussi de **Rappeler**, **Observer ici**, **Me suivre**, **Récupérer**, **Explorer devant** et **Patrouiller devant**. Redéployer un drone déjà sorti ne débite pas une nouvelle unité. Le retrait du masque ou le brouillage coupe les capacités dépendant de la liaison électronique. La garde déjà déployée conserve sa fenêtre physique.

## Blessures confirmées et attribution

`islesWeaponStatusesV284.ts` garde un état local à l'expédition et réutilise les véritables helpers de la chasse principale : brûlure du lanceur City PHG, brûlure de l'épée du Père PHG et saignement du katana Samurai PHG. Il ne contient pas une deuxième table de dégâts.

Une collision candidate ne suffit pas. La scène lit la santé avant et après le propriétaire réel du dégât. Seul un contact direct du chasseur qui blesse une cible encore vivante peut poser ou renouveler un effet compatible. Un coup bloqué, un lancer incompatible, un acolyte, un molosse ou un pulse déjà issu d'un statut ne crée pas de nouveau statut.

Le modèle est figé au contact. Les impulsions repassent par les propriétaires habituels : résistances, honneur, décès, trophées et événements restent gérés par le mode de jeu concerné. Les effets sont purgés à la mort, au retrait ou au remplacement de la cible. Un identifiant de boss réutilisé ne récupère pas les blessures de son incarnation précédente. La pause n'accumule pas de dégâts. L'immersion réelle éteint une brûlure ; être simplement au-dessus d'une case d'eau ne suffit pas. L'eau ne guérit pas automatiquement un saignement.

Le propriétaire de boss fournit des reçus `appliedHitsV284`, indexés dans ses impacts. Chaque reçu distingue une pièce du corps et décrit la santé après résistances et limites de phase. Endommager une armure ne déclenche pas une brûlure sur le corps entier. Un pulse déjà posé reste attaché au corps ; il ne choisit pas une nouvelle pièce. Les dégâts d'un autre chasseur ne sont pas confondus avec les contacts locaux. Les dégâts de gaz sont séparés des attaques dirigées avant de consulter le bouclier.

## Visibilité, verrouillage et altitude

Les relevés affichent la **dernière position observée**, puis expirent. Ils ne suivent pas la position courante d'une cible cachée. L'éviction à la borne de capacité supprime aussi le marqueur miroir, afin de ne pas réactiver un ancien suivi générique.

Le plasmacaster utilise `stepHuntPlasmaLock` : la cible réelle est projetée dans le plan radial/vertical du chasseur, qui conserve sa distance 3D. Le bras accélère cette horloge. La portée de 35 m n'est pas multipliée. Retrait du masque, brouillage, perte de vue, changement de cible, interruption et changement d'arme invalident le verrouillage correspondant.

Les drones peuvent être pris pour cible par les simulations déjà employées pour les partenaires. Leur centre de visée et leur hauteur physique sont distincts : `aimHeight: 0` vise leur centre réel, tandis que les gardes verticales gardent leur vraie altitude. Pour les compagnons historiques, ce champ reste absent et conserve les conventions de chaque propriétaire. La régression d'un jaguar mordant un drone à 3,15 m après un décalage artificiel de -1 m est reproduite puis corrigée dans les tests natifs.

## Animation, VFX et visions

Le compositeur partagé reçoit l'état déployé du bouclier, l'ouverture du gantelet et un recul bref attribué à la dernière arme réellement tirée. Il ne déclenche aucune action ni ne débite une ressource. La réduction du recul du bras s'applique au plasmacaster.

La scène affiche le cône sonique dans sa direction réelle, une indication de garde frontale, les impulsions, le sprite du modèle de drone et les effets corporels. Le feu réutilise `drawHuntWeaponBurnV276` et son horloge native. La chaleur est localisée aux flammes ; le corps garde sa signature biologique. Les projectiles réutilisent `huntProjectileVisionV276`, avec leur modèle de lancement et leur état de récupération.

Les effets ne révèlent pas un acteur absent de la liste de rendu. Ils respectent la profondeur, les préférences de réduction du mouvement et les ressources locales de rendu. Un décodeur d'image terminé après la fermeture d'une scène ne recrée pas le drone. Géométries, matériaux et textures sont libérés avec leur effet.

Ces VFX sont ceux de La Longue Chasse. Les sprites de catalogue restent marqués `generated-unvalidated` et `not-certified-1-to-1`. Le raccord fonctionnel et les tests ne certifient pas les proportions, les poses ou les effets originaux de PHG.

## Vérification et interruption d'infrastructure

Les preuves sont dans `production/phg-mimicry-arsenal-20261210/v284/`. Les essais interrompus ne sont pas réécrits comme des réussites. Avant la coupure de l'environnement, les nouveaux cas avaient réussi : 22 activations, 16 statuts, 6 feedback/ressources, 4 verrouillage et 9 altitude. Les régressions et les limites de chaque processus sont consignées séparément.

Le harness `qa-isles-phg-v284.mjs` compile dans un processus distinct, puis lance chaque navigateur dans un processus neuf. Il conserve le rendu natif, les images du dépôt, la résolution 1100 × 800 et les huit contrôles Crossbolt de la recette précédente. Il mesure la mémoire par phase et conserve les empreintes des sources utilisées.

La compilation diagnostique intermédiaire avait réussi. La première tentative finale a été bloquée par ENOSPC avant compilation. La deuxième a perdu le service esbuild pendant compilation, avant tout navigateur ; ses fichiers temporaires RAM n'ont pas survécu au redémarrage. Le code source et les preuves déjà écrites dans le dossier du projet ont survécu, ce qui a été vérifié par leurs empreintes. Ces tentatives ne valident aucun parcours navigateur final et ne prouvent pas la cause du crash Chromium de V283.

Les typages ciblés interrompus par SIGKILL et le lint altitude interrompu sont **incomplets**. Aucun build global, succès de déploiement ou validation intégrale du jeu n'est déduit des tests ciblés. Les résultats d'une reprise navigateur doivent être ajoutés dans un nouveau dossier, avec les sources exactes, après ce point de sauvegarde.

## Qualification native après reprise

Les cinq parcours ci-dessous sont validés sur la production du checkpoint `38c42225bc5fe760c2e21642899b78b81ec6b9a5`. Les trois compilations finales produisent exactement les mêmes JavaScript et CSS ; elles ont chacune 988 modules. Les corrections intermédiaires concernent le serveur et la préparation des ressources de la recette, sans changer le jeu ni ses scénarios.

| Parcours natif | Contrôles réussis | Preuve conservée |
| --- | ---: | --- |
| Crossbolt : modèle, chargeur, pause, changement, recharge et voix continue au retrait du masque | 8/8 | `isles/browser-final-03/crossbolt/verification.json` |
| Jotun : action sans masque, coût, effet, refus de relance et pause | 6/6 | `isles/browser-final-04/jotun/verification.json` |
| Bouclier Feral : activation, ressource, garde, refus de relance et pause | 6/6 | `isles/browser-final-04/shield/verification.json` |
| Drone Witch : stock, déplacement, ressource, pause et perte de liaison | 8/8 | `isles/browser-final-04/drone/verification.json` |
| Lanceur City : approche publique, impact, brûlure, impulsion attribuée et ressources complètes | 6/6 | `isles/browser-final-05/burn/verification.json` |

Cela représente **34 contrôles réussis sur cinq parcours**, obtenus dans trois exécutions. Le bilan `isles/native-qualification/verification.json` confirme aussi la couverture des **118 ressources distinctes observées** par les listes CI. Les rapports globaux final03 et final04 restent en échec pour leurs derniers parcours : ils ne deviennent pas des exécutions intégralement vertes. Les parcours réussis ont zéro erreur, zéro avertissement et aucune source modifiée pendant leur exécution.

Jotun final03 révélait quatre images de pièces non servies. Le serveur lit maintenant les kits au commit de compilation et vérifie l'identité des PNG réellement demandés. La liste CI matérialise également ces ressources. Le test exige toujours zéro image manquante.

Burn final04 avait réussi ses cinq vérifications de jeu avant une requête interrompue sur `/audio/manifest.json`. L'absence de chronologie de cette requête empêche de distinguer rétrospectivement le délai du chargeur et son annulation à la fermeture. La reprise précharge un ensemble borné de ressources Git exactes et consigne les événements réseau, en conservant toutes les gardes d'erreur. Burn final05 réussit **6/6** : ses deux requêtes du manifeste audio répondent 200 et se terminent, sans annulation.

L'effet Jotun a été observé prêt par la vue de lecture seule ; sa capture tardive ne montre pas nettement l'onde fugace et ne constitue pas une validation artistique de celle-ci. Les scénarios ne certifient pas Falconer, l'éclaireur de clan, le repérage du gantelet Jungle, le bras articulé, le saignement Samurai, la brûlure de l'épée du Père ni le multijoueur dans le navigateur : leurs contrôles de comportement gardent leur portée propre.

## Correction du banc de reprise de sauvegarde

La CI de la source V283 signalait huit erreurs `reconcileHuntMimicryNoiseV281 is not defined`. Le helper existait dans la production, mais le bundle extrait pour `hunt-exploration-save-runtime.test.mjs` ne l'exportait pas vers son contexte isolé. Le correctif ajoute uniquement cet export réel. Aucune assertion, aucun scénario ni aucun seuil n'est modifié.

Le défaut a été reproduit localement après le rétablissement de l'environnement : **3 cas réussis et 8 échecs avant**, puis **11/11 réussis après**. Les deux passes utilisent exactement le même `HuntCanvas.tsx` publié en V284. La vérification inverse du remplacement retrouve les octets du test initial. Les preuves sont dans `v284/harness-restore/` ; cette correction de test est ajoutée au commit de qualification qui suit le point de sauvegarde applicatif `38c42225bc5fe760c2e21642899b78b81ec6b9a5`.

Les échecs V283 des workflows Ship/Pod sur la comparaison d'inventaire V113 restent des contrôles distincts. Aucun inventaire admis ni reçu historique n'a été changé pour les masquer.

## Contrat de parité des équipements de soutien

La boucle de parité historique assimilait toute famille sans vitesse de projectile à une arme de mêlée infligeant des dégâts sous sa propre identité. L'arrivée des gantelets, boucliers, bras et drones dans le catalogue a rendu cette attente incorrecte : la chasse native utilise déjà les lames de poignet pour leur mêlée de secours. La première base V268 ne contenait pas encore ces quatre familles ; les quatre échecs sont apparus avec l'extension du catalogue, avant V284.

Les **43 cas restent présents**. Les quatre cas concernés exigent maintenant des dégâts réels avec l'identité des lames, leur coût d'endurance et l'absence de débit ou d'activation du soutien. Ils vérifient ensuite chaque véritable action primaire, avec un modèle explicitement équipé : garde directionnelle et expiration, assistance temporaire au plasmacaster, observation limitée à la position réellement vue, ou drone physique avec stock et ressources finis. Refus du brouillage, double déclenchement et pause sont également contrôlés. Les modèles non offensifs ne reçoivent aucun dégât inventé.

Le fichier original échoue sur **4 cas et en réussit 39** ; le correctif passe **43/43**, sans changer la production entre les deux exécutions. L'original, le patch complet et les sorties avant/après sont conservés dans `v284/legacy-parity/`. Ces 43 cas sont distincts des 57 nouveaux cas V284 et des 11 cas de reprise ; le décompte final indique les fichiers et versions de chaque exécution, sans additionner les répétitions.

## Relecture du cadre de production

Les actions sont reliées à des équipements identifiés, à ce que le chasseur ou son éclaireur peut observer et au code d'honneur déjà géré par chaque mode. Les états, poses, couleurs et images d'un modèle ne deviennent pas des objets supplémentaires. Les coutumes originales et les capacités adaptées au jeu restent distinguées de leurs références de franchise.

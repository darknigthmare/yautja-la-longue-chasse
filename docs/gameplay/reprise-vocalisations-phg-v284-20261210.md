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

## Relecture du cadre de production

Les actions sont reliées à des équipements identifiés, à ce que le chasseur ou son éclaireur peut observer et au code d'honneur déjà géré par chaque mode. Les états, poses, couleurs et images d'un modèle ne deviennent pas des objets supplémentaires. Les coutumes originales et les capacités adaptées au jeu restent distinguées de leurs références de franchise.

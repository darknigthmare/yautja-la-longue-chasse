# Gameplay des armes modulaires

## Portée de cette livraison

Le profil d’une arme provient de la famille équipée **et** de son identité sélectionnée dans `appearance.producedArsenalSelections`. Les fonctions `resolveWeaponModelGameplay` et `resolveWeaponModelAttack` sont utilisées par le combat réel, le HUD et le registre généré. Le dossier ne constitue pas un inventaire exhaustif de tous les objets apparus dans les films, jeux, séries, comics ou figurines.

Les variantes sans mécanique particulière documentée conservent les mécanismes fonctionnels de leur famille. Une nouvelle silhouette ne reçoit pas automatiquement un pouvoir supplémentaire. Les valeurs numériques, les différences de portée/cadence et les coûts sont des décisions d’équilibrage propres à **La Longue Chasse**, jamais des statistiques canoniques ou des mesures physiques 1:1.

Le rapport [`../next-wave-gameplay.md`](../next-wave-gameplay.md) décrit l’audit des 47 kits initiaux, les six profils NECA ajoutés, les défauts de collision reproduits et les valeurs calculées. Il précise la recette native après intégration des 53 kits et les limites restant à vérifier. L’arme d’aile B et le lanceur du Blade Fighter demeurent sans art ni profils dédiés après les refus de génération.

`profiles.json` est l’inventaire calculé depuis le code exécuté ; `model-register.md` donne les actions du lot généré ou promu. Les sources et les réserves visuelles de chaque entrée restent présentes. Les résultats graphiques, les pivots et la qualité des références ne sont pas certifiés par les tests de gameplay.

## Contrats de combat

### Mêlée et armes rétractables

Les lames, épées, armes longues, armes lourdes et fouets utilisent les phases réelles de préparation, contact et récupération. Un coup touche chaque cible une seule fois et respecte son nombre maximal de cibles. Les enchaînements comportent trois coups ; une entrée peut être mise en mémoire dans la fenêtre tardive autorisée. Coups lourds, attaques aériennes, parade, projection et exécution conservent leurs conditions existantes. La riposte spéciale reste réservée aux lames de poignet. Les projections et exécutions ne deviennent pas disponibles contre tous les boss par simple changement de modèle.

L’identité exacte et le temps de déploiement sont conservés dans le profil du coup, y compris pour un coup mis en mémoire ou une sauvegarde. Une lame rétractée se déploie pendant une préparation supplémentaire avant les frames de contact. L’utilisation des lames en secours d’une arme à distance conserve le slot à distance sélectionné et maintient les lames déployées pendant l’attaque. Une lance lancée ou un projectile récupérable suit les règles réelles de disponibilité des munitions.

Le Katana Samurai PHG possède son profil rétractable et un saignement temporaire réel. Un contact de lame ayant infligé des dégâts ajoute une entaille, à raison de 3 dégâts par impulsion d’une seconde, pendant 4 secondes et jusqu’à 3 entailles. Un nouveau contact renouvelle la durée sans retarder la prochaine impulsion. Les préparations, les coups manqués, les impacts annulés par une invulnérabilité et les projections ne créent pas d’entaille. Les frames restantes d’un même coup ne répètent pas l’application. Les nombres sont des choix d’équilibrage du jeu ; l’existence du saignement provient de la description PHG recensée dans `research/games-comics.md`.

La blessure appartient à la cible et continue après un changement d’arme. Les impulsions suivent le chemin réel `damageEnemy` : dégâts, retours visuels existants, intégrité, honneur, décès et trophées. Une mort supprime la blessure et ne peut pas être créditée une seconde fois. Sur l’Hydre, la blessure reste sur la tête effectivement entaillée, sans suivre un changement de cible ; le dernier contact sur une autre tête remplace cette piste de blessure. La destruction de la tête concernée termine son saignement.

### Énergie, chauffe et chargeurs

Les canons d’épaule et armes à énergie partagent l’énergie du chasseur et les verrous de brouillage existants. La charge augmente les effets prévus par leur famille ; le canon de poignet Assassin conserve son tir immédiat. Chaque modèle conserve sa propre chaleur. Un tir refusé pour surchauffe ne dépense aucune énergie ni munition. L’arme surchauffée se réarme après refroidissement sous le seuil de 35. Changer de slot ne remet pas la chaleur à zéro.

Les canons AVP de Scar, Celtic et Chopper possèdent chacun leur identité, leur chaleur et leur compromis dégâts/cadence : Scar reste équilibré, Celtic échange cadence et chauffe contre plus d’impact, Chopper échange de l’impact contre une récupération plus courte. Ces différences sont des décisions d’équilibrage de La Longue Chasse. Leurs bras articulés restent des armes de support autonomes, avec le même contrat de stabilisation que le bras Jungle, sans tir intégré.

Les fusils cinétiques et lance-projectiles possèdent un chargeur compté séparément du stock réel. Actionner le tir avec un chargeur vide engage le rechargement. La fin du délai recharge au maximum la capacité et le stock encore disponible ; elle ne crée aucune munition. Changer d’arme ou interrompre la chasse par pause annule l’opération en cours. Les projectiles consommables restent consommés ; seules les familles récupérables restaurent leur charge lorsqu’un projectile revient ou est ramassé.

Eye of Ra conserve un projectile unique plus rapide et une cadence réduite. Sa dépense d’énergie plus élevée réduit le nombre de tirs possibles dans la réserve commune ; aucun chargeur amovible n’est supposé. Le canon Lasershot est un lance-grappin avec griffe et câble : il ne reçoit pas un tir plasma sur la seule base du mot « canon ».

### Contact, contrôle et récupération

Les fouets, tentacules et grappins immobilisent ou déplacent seulement une cible effectivement atteinte. Les murs et couverts sont testés avant le contrôle d’impact. Les boss résistent à une partie du déplacement et de l’immobilisation. Un fouet n’exerce aucune traction à distance sur simple animation de ses segments. Le recul horizontal des proies et des boss passe par le solveur de collision des plateformes : un mur structurel arrête le corps et son impulsion, tandis qu’une plateforme traversable ne bloque pas ce mouvement latéral. La réaction verticale conserve son contrat existant.

La mêlée teste les couverts protecteurs avant d’enregistrer un contact ; les couverts détruits ou légers ne bloquent pas arbitrairement un swing. La grâce initiale d’un projectile lui permet seulement de quitter un couvert non structurel contenant son point de départ. Elle ne désactive ni les obstacles suivants ni les murs structurels. Un disque ou grappin en retour peut quitter la surface qu’il vient de frapper. Le retour normal rend sa charge au rattrapage réel ; les règles existantes de sécurité la rendent aussi si le retour est bloqué, expiré ou hors des limites du monde.

Le contact des fouets et tentacules utilise la boîte d’attaque orientée de leur famille, avec la portée propre au modèle. Les pièces découpées pilotent l’animation ; ce lot ne fournit pas une simulation physique indépendante de chaque maillon ni une collision par pixel du sprite.

Le Smart Disc conserve son guidage, le rappel manuel et la récupération d’une charge unique. Son plafond de contacts est partagé entre l’aller et le retour : un rappel anticipé peut employer les contacts restants, mais aucun nouvel impact n’est appliqué après épuisement du budget. Le grappin conserve son retour sans acquérir le guidage du disque. Les traits et shurikens récupérables deviennent des objets physiques ; les balles ordinaires et tirs d’énergie ne se transforment pas en munitions gratuites. Après un impact ou la fin du lancer, un projectile récupérable conserve son point de dépôt puis tombe sans dégâts vers le premier support sous lui. Les plateformes solides ou traversables, les couverts protecteurs non détruits et le sol global sont résolus par balayage ; un support situé au-dessus ne remonte pas l’objet. La disparition du support relance sa chute. La réserve d’origine reçoit une seule charge lors du ramassage, même après changement de slot.

### Gantelets, bouclier, bras et drone

Les ordinateurs Jungle/City sont des armes de support indépendantes : leur action de repérage ciblé est une adaptation de jeu explicitement étiquetée, sans dégât. Le gantelet Jotun utilise un cône sonique avec portée, angle et visibilité réels ; les cibles touchées reçoivent un impact, un recul et une interruption. Une cible derrière le chasseur ou derrière un couvert bloquant n’est pas touchée.

Le gantelet Jotun lève son propre avant-bras. L’origine de son cône est le point d’émission inspecté sur le maître, partagé par le rendu Canvas, l’aperçu DOM et la visée. Une action occupant le bras empêche le départ de l’onde. Les arcs possédant un point de départ natif, dont celui de Dek, utilisent ce point pour leur flèche et ferment la visée sur leur position réellement dessinée ; les arcs historiques sans cette calibration conservent leur convention de lancement existante.

Le bouclier Feral est une garde frontale de 1,4 seconde. Elle absorbe 90 % d’un impact directionnel en dépensant 0,4 unité d’énergie par point absorbé. Une réserve insuffisante ne bloque que la part payable et rompt la garde. Les impacts arrière et les dégâts de zone ou environnementaux sans direction ne sont pas absorbés. La garde se replie en changeant d’arme.

Le bras articulé Jungle est un support indépendant équipé avec le canon d’épaule. Son activation coûte 3 unités d’énergie et stabilise la visée pendant 8 secondes. L’acquisition effective du verrou est accélérée de 40 % et la secousse d’un tir chargé est réduite. Le bras ne crée aucun projectile. La mêlée de secours reste disponible dans cette paire d’équipement.

Le drone Witch se déploie pendant 6 secondes pour 18 unités d’énergie. Il suit une ancre partagée avec le rendu, sort et revient pendant les premières et dernières 0,4 seconde, et relève jusqu’à huit cibles visibles dans une portée de 420 pixels par impulsion, toutes les 1,2 seconde. Les murs, couverts opaques, cibles mortes ou hors portée sont exclus. Le drone continue son vol lors d’un changement de slot et revient automatiquement. Il ne tire aucun projectile et ne produit aucun dégât. Les renseignements déjà obtenus utilisent le marquage appris existant ; ils ne sont pas effacés au retour du drone.

Le drone Falconer conserve ce contrat de reconnaissance sans arme, avec une portée multipliée par 1,12 et six signatures au maximum par impulsion. Les gantelets gauche/droit de Viper partagent les mêmes paramètres de contact ; la latéralité est une donnée de montage et ne change pas la puissance. Les trois lames d’Ahab produisent un seul contact de swing par cible. Les modèles Wolf Combistick et Shuriken possèdent leur profil préparé ; la lance conserve mêlée/lancer/récupération et le shuriken un lancer récupérable sans guidage de Smart Disc.

### Mine laser de Wolf — gameplay préparé, visuel absent

La famille `laser-mine` et le modèle `wolf-laser-mine-avpr` sont **préparés dans le moteur, non livrés dans l’armurerie**. Aucun maître ni kit de mine n’a été livré durant cette reprise. La définition figure dans `PREPARED_WEAPONS` pour les résolveurs de combat, mais reste exclue de `WEAPONS`, des déblocages, des familles produites, du catalogue et du décompte des kits. Le vrai lancement refuse l’action avant toute dépense tant qu’il manque le modèle natif et son kit à trois émetteurs. Le rendu ne remplace jamais l’objet par une icône ou un corps géométrique.

Le système physique existe dans `systems/laserMineNetwork.ts`, avec ses raccordements à `HuntCanvas`. Une mine lancée consomme une charge réelle de son emplacement ; cinq mines constituent le stock maximal, y compris après amélioration. Elle suit une trajectoire avec gravité et rencontre la première surface par collision balayée, y compris en cas de déplacement rapide. Elle s’ancre au sol, à une plateforme ou à un couvert suffisamment protecteur. Une plateforme traversable ne l’intercepte que par le dessus. Un support détruit la détache et elle tombe puis se réarme, sans créer de nouvelle charge.

L’armement dure 0,6 seconde après contact. Deux mines armées sont nécessaires à une liaison ; chaque mine dispose de trois ports, avec au plus une liaison par port et une liaison par paire de mines. Les liaisons les plus courtes sont retenues dans une portée maximale de 480 pixels. Les murs et couverts pleins bloquent les segments. Les cibles sont testées contre les vrais segments et leur déplacement entre deux frames, avec une enveloppe balayée qui évite les collisions erronées d’une simple boîte englobante diagonale.

Les paramètres de base sont 22 dégâts de contact, une récupération commune de 0,65 seconde par cible pour tout le réseau, cinq unités d’énergie au lancement et 2,5 unités d’énergie par seconde et par liaison active. Traverser plusieurs faisceaux ne multiplie pas les dégâts au même instant. Le brouillage et une réserve épuisée arrêtent les contacts ; cinq unités d’énergie disponibles sont nécessaires pour rallumer un réseau arrêté. Ces valeurs, la topologie automatique et les dimensions de collision sont des adaptations de jeu. Aucun dégât d’explosion ni projectile explosif n’est ajouté.

L’interaction de proximité récupère une seule mine ancrée visible à travers un trajet libre et rend exactement une charge à son emplacement d’origine, même si l’autre arme est sélectionnée. Elle respecte la priorité des interactions de mission et les actions occupant les mains. Une mine lointaine, en vol ou derrière un couvert plein ne se récupère pas. Les dégâts passent par `damageEnemy`, avec les mêmes règles d’invulnérabilité, décès, honneur et trophée que les autres armes.

Le futur contrat graphique est explicite : pièces fixes, trois ports portant le rôle `laser-emitter`, centres en pixels natifs communs au maître, bandes lumineuses distinctes de rôle `indicator`. `laserMineRendering.ts` applique une seule transformation au maître, à toutes ses pièces et aux extrémités des faisceaux. En l’absence du kit, la simulation de production ne possède aucun port et ne crée aucun faisceau ni dégât invisible. Les tests emploient `laserMineSimulationPorts`, un support géométrique normalisé identifié comme **technique**, sans prétendre représenter le prop. Le trajet de tir positif avec le vrai sprite et la revue visuelle restent à vérifier quand ce visuel sera disponible.

## Temps, interruptions et sauvegardes

Les timers utilisent uniquement le temps de simulation. Une pause ne refroidit pas artificiellement une arme et ne termine pas un déploiement. La charge d’une arme et les rechargements en cours sont annulés à la pause ; la chaleur et le stock sont conservés. Une fin de chasse ou une mort rappelle les équipements temporaires et supprime les tirs différés qui ne sont pas encore partis.

Le bloc `player.weaponMechanics` est optionnel dans les anciens checkpoints. Sa version 1 conserve les identités actives, les états par modèle, les temporisations du bouclier, du stabilisateur et du drone. Les trois champs drone sont additifs et les anciens blocs sans ces champs restent acceptés. Les clones de checkpoint possèdent leurs propres objets. Les états impossibles (chaleur au-delà de 100, chargeur supérieur à sa capacité, rechargement trop long, timer drone supérieur à 6 secondes, identité manquante ou famille incompatible) sont refusés par le vrai décodeur de la chasse.

Le champ optionnel `weaponBleed` des ennemis conserve l’identité de l’arme, les entailles, le temps restant, la prochaine impulsion et, pour l’Hydre, la tête blessée. Les anciens checkpoints sans ce champ restent valides. Les copies de sauvegarde sont indépendantes ; les durées ou cumuls hors limites, les modèles sans saignement, les blessures sur un mort et les têtes invalides sont refusés. La pause ne fait progresser aucune impulsion, et les phases de mort ou de fin de chasse arrêtent ces dégâts. Un grand pas de simulation ne produit aucune impulsion au-delà de la durée restante.

Le champ optionnel `laserMineNetwork` conserve les mines en vol, en armement ou ancrées, leur emplacement d’origine, leurs coordonnées et normales de surface, leurs dégâts, l’alimentation et les délais de contact par cible. Le vrai décodeur refuse les dépassements de stock, les modèles inconnus, les ancres inexistantes, les normales impossibles, les identifiants dupliqués et les délais hors limites. Capture et reprise possèdent leurs propres copies. Les anciens checkpoints sans réseau ne conservent aucune mine de la session précédente et ne gagnent pas de munitions. Pause et phases terminales arrêtent les dégâts et la consommation ; changer d’arme conserve les mines déjà posées.

Les projectiles récupérables en chute conservent leur position et leur vitesse dans les champs de checkpoint existants. Une reprise de session garde le projectile et la réserve dépensée ; la pause de reprise arrête sa chute. Un retry retire le projectile et restitue sa charge selon les règles de checkpoint existantes, sans double récupération.

Les nouvelles familles passent par les règles de possession existantes et par la migration d’inventaire fondée sur l’honneur et les missions accomplies. Sélectionner une apparence n’accorde aucune arme, munition ni amélioration. L’activation du bras articulé nécessite le canon possédé et équipé qui l’accompagne.

## Vérification exécutable

La suite ciblée emploie les fonctions de production, soit directement, soit extraites avec l’AST TypeScript pour exercer les actions natives de `HuntCanvas`. Les tests de checkpoint compilent le module réel et utilisent `makeGameState`, `captureCheckpoint`, le sérialiseur, le décodeur et `restoreCheckpoint`. Les tests de visée exécutent les transformées Canvas et le rendu DOM réels ; le test drone vérifie aussi le retour au maître complet lorsqu’une pièce manque.

Commande du lot :

```bash
node --test --test-concurrency=1 tests/weapon-model-gameplay.test.mjs tests/weapon-model-world-collision.test.mjs tests/weapon-model-recovery-physics.test.mjs tests/weapon-model-checkpoint.test.mjs tests/weapon-model-laser-mine.test.mjs tests/produced-arsenal-hunt-runtime.test.mjs tests/produced-arsenal-aim.test.mjs tests/hunt-melee-combat.test.mjs tests/produced-arsenal-save.test.mjs tests/hunt-exploration-save-runtime.test.mjs
```

Cette preuve couvre les chemins testés et les données installées au moment de l’exécution. Elle n’équivaut pas à une qualification de toutes les campagnes, de tous les périphériques, d’une session multijoueur, d’une conformité graphique 1:1 ou d’une livraison distante. Le rapport d’exécution final et les preuves visuelles restent séparés.

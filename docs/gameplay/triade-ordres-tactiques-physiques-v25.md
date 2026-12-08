# V25 — Ordres tactiques physiques de la triade, couverture et extraction

**Yautja — La Longue Chasse** · branche de travail basée sur le code contemporain de PR #269.  
**Statut :** code de déplacement/IA de mission, boutons de commande et tests de régression ajoutés. CI et recette navigateur sur le commit final restent obligatoires ; pas de nouveau sprite certifié 1:1 ni de publication Vercel.

## 1. Intention

Les deux alliés de la triade disposaient déjà de Suivre, Tenir, Stabiliser avec un véritable médicomp, et Extraire sans lui avec dette de rapatriement. La V25 ajoute trois **ordres de terrain réels** qui utilisent le même corps, le même moteur de collision balayée, les échelles, plateformes, dangers, santé et équipement. Le jeu ne doit pas simuler un Yautja comme un drone qui se téléporte ; tous les ordres sont des **positions souhaitées** que les personnages doivent atteindre eux-mêmes.

Les ordres n'ouvrent **aucun droit d'acquisition** et ne sont **pas des points de statistiques gratuits** : ils ne modifient ni XP/maîtrise V22, ni histoires de loyauté V1/V23, ni rang social, ni statut Bad Blood ou Enforcer, ni tenue V21/V23, ni arsenal de films.

## 2. Cinq postures de combat

| Ordre | But du mouvement | Politique d'attaque | Conditions |
| --- | --- | --- | --- |
| Suivre | Formation d'origine derrière le chasseur, repli près du sas lorsque le leader s'y trouve | Cible hostile déjà engagée ; avance possible vers sa portée proche | Compagnon actif |
| Tenir | Reste sur sa position sans suivre une nouvelle cible | Défend seulement sa zone proche | Compagnon actif |
| **Couvrir** | Passe **devant** le joueur à distance de garde ; occupe un vrai espace et peut intercepter des projectiles | Réagit aux menaces de la bulle proche (170 unités) ou à une attaque effectivement télégraphiée contre le groupe ; ne poursuit pas à distance | Compagnon actif |
| **Regrouper** | Revient **derrière** le joueur en formation serrée | Ne contre-attaque que si une frappe ennemie est réellement engagée contre la triade | Compagnon actif |
| **Extraction** | Marche ou saute vers la vraie balise et s'y rassemble | Défense de dernière urgence contre une attaque ennemie réellement enclenchée | Uniquement en phase extraction, compagnon actif |

Les distances sont des **paramètres de conception du jeu**, non des mesures Yautja canoniques. Le protecteur peut se retrouver devant un projectile à condition qu'il occupe réellement sa trajectoire. Les collisions, lignes de vue, couverts opaques et dangers restent appliqués ; un garde ne reçoit pas une armure magique. Il peut être blessé, mis au sol, stabilisé ou abandonné selon les systèmes préexistants.

## 3. Conservation des garde-fous du retour spatial et planétaire

1. **Extraction n'est pas Embarquement.** L'ordre peut être donné dès que la phase de retour est déclarée, sans exiger que le joueur soit déjà sur la balise ; il déclenche le trajet physique, pas une scène de victoire.
2. Il ne valide ni la présence du second allié, ni la position du joueur, ni le sas, ni le démarrage du Dropship. Le moteur d'extraction vérifie les vrais corps et leurs états avant d'embarquer.
3. Hors phase extraction, la commande est refusée par le contrôleur. Si une ancienne sauvegarde ou un snapshot tente de placer artificiellement un acteur en posture extraction trop tôt, le **goal calculé** revient à un regroupement près du chasseur, pas à une téléportation ni à une sortie gagnée.
4. Si un garde est blessé ou à terre, les mêmes règles médicales, distances de soin, disponibilité et coûts persistent. Un ordre ne guérit jamais.
5. Le plan solo ne crée aucun partenaire. Les deux occupants de la triade ne peuvent être remplacés en plein combat par un catalogue, et un héros historique parti dans son film ne réapparaît pas.
6. La poursuite ennemie et la trêve ne sont jamais déclenchées par un bouton : c'est l'IA et la ligne de vue qui déterminent les cibles hostiles. Regrouper et Extraction refusent les attaques opportunistes.

## 4. Fichiers et autorité

- app/game/systems/huntTacticalOrdersV25.ts : listes d'ordres, objectifs de formation déterministes et restrictions d'engagement **sans import de sauvegarde**, de boutique ou d'assets. Aucune mesure de gameplay n'est revendiquée comme canon.
- app/game/systems/huntInsertion.ts : support des cinq valeurs du champ déjà persistant order ; routes par le moteur physique, saut court et climatisation des dangers déjà existants. La validation des checkpoints autorise les trois nouvelles valeurs **et refuse toujours les chaînes inconnues**, sans migration destructive.
- app/game/HuntCanvas.tsx : vrais boutons pour chaque allié, en plus de Suivre/Tenir/Stabiliser et Abandon en extraction. Retours vocaux textuels et états lisibles au clavier/manette ; désactivation pendant jeu terminé, acteur inactif ou séquence de Dropship. L'ordre Extraction ne peut être cliqué que pendant la bonne phase.
- tests/hunt-insertion.test.mjs : les vrais mondes, sauvegardes et simulations sont conservés. Nouveaux cas de formation devant/derrière, frappe défensive, autorisation d'extraction, absence de saut instantané, ancienne posture valide et fausse posture rejetée.

Cette tranche ne change ni SaveGame, ni inventaire, ni nombre de modèles, ni capacités de transport, ni dommages de maîtrise V22. Elle est autonome des couches de loyauté supplémentaires de PR #281 pour éviter les doubles buffs.

## 5. Parcours de test utilisateur

**A. Exploration** — se déployer avec deux alliés, choisir Couvrir pour le premier et Tenir pour le second ; vérifier qu'un seul se déplace réellement et qu'aucun ne passe à travers une cloison. Remplacer Couvrir par Regrouper : il revient physiquement derrière, sans attaquer une patrouille qui n'a pas engagé le groupe.

**B. Menace** — approcher un ennemi vivant et repéré. Le garde attaque seulement si la menace est proche et réelle, reste en portée, et peut prendre un projectile destiné au joueur parce qu'il se trouve sur la trajectoire ; sans garantie d'invulnérabilité.

**C. Extraction** — avant la phase retour, bouton grisé et commande refusée. Pendant la phase, envoyer le premier chasseur vers la balise depuis l'autre bout du niveau. Le second tient toujours sa position : aucune victoire, fermeture de sas ou succès automatique ne doivent survenir. Rejoindre réellement la balise, récupérer le deuxième équipier et déclencher l'embarquement natif.

**D. Sauvegarde** — sauvegarder l'état actif pendant Couvrir, quitter et reprendre. Il retrouve position, santé, direction et ordre ; un ancien checkpoint Suivre/Tenir fonctionne toujours, mais une valeur inconnue n'est pas corrigée silencieusement.

**E. Scénarios extrêmes** — personnage au sol, soins, mission en pause, joueur mort, reprise en plein saut, changement de direction, hazard de lave, paroi basse, couverture opaque, saut d'époque et compagnons historiques : aucune apparition spontanée, soin gratuit ou mouvement hors des limites.

## 6. Évolutions après cette tranche

Il manque toujours les poses VFX/SFX individuelles, gestes de garde, moulinets d'arme, animations de ralliement, IA d'escouade multi-niveaux, couverture latérale avec transitions complètes, tactiques de double plasma, échanges de positions en duo, gestes vocaux Yautja et ordres aux chiens/montures. Leur storyboard doit suivre les six morphotypes réellement compatibles et les pièces découpées de la V22 ; ils ne sont **pas générés par ce code**.

La progression de maîtrise V22 (PR #269) et la progression de loyauté V23 (PR #281) partent de deux branches différentes ; leur **combinaison des dégâts n'est pas validée** et doit être plafonnée avant fusion. Les ordres tactiques V25 ne dépendent d'aucune de ces statistiques et ne peuvent pas les multiplier.

## 7. Acceptation

- Tous les nouveaux tests de scènes physiques et la suite préexistante tests/hunt-insertion.test.mjs doivent passer.
- Les autres régressions : tests/companion-residence.test.mjs, tests/temporal-departure-warning-v1.test.mjs et validations TypeScript/ESLint.
- CI sur le **SHA final**, puis recette navigateur (clavier/manette + reprise) avant fusion.
- Rebase sur la dernière branche #269 sans écraser ses propres modifications V22 XP ou V21 garde-robes ni les PR #279–#282.
- Aucune édition de sauvegarde ou de propriété et aucun bonus gratuit de combat apportés par les boutons.


## V25.1 — Contrat de fusion pour maîtrises de terrain V22 et loyauté V23

Depuis la rédaction du premier lot, le parent PR #269 a ajouté une maîtrise de terrain V22 dérivée des **vraies chasses** (bonus d'attaque 0–4 et cadence jusqu'à ×0,94). La PR #281 contient un autre gain V23 issu des six **débriefs de loyauté** (bonus d'attaque 0–3), mais s'appuie sur une base antérieure à cette maîtrise. La fusion brute des deux risquerait **+4 +3 +2 pledged**, soit +9 dégâts non équilibrés.

Le nouveau contrat pur app/game/systems/companionCombatBalanceV251.ts décide que les deux formations utilisent **un seul bonus de technique gagnée** égal au meilleur des deux : max(V22, V23), plafonné à +4. Le **serment déjà existant** conserve +2 supplémentaires, seulement si le joueur l'a véritablement enregistré, soit +6 dégâts au maximum par frappe. Les fonctions refusent les niveaux faux, négatifs, décimaux et hors plage, et n'écrivent aucun compteur ou bien.

**Code actif de cette branche** : huntInsertion utilise désormais ce calcul avec la vraie maîtrise V22 et le vrai serment V1. Il existe un emplacement optionnel de calcul portant le **même nom de propriété V23 que la branche #281** (cooperationDamageBonusV23) mais il n'y a **aucun nouveau producteur de bonus** ni changement de puissance actuelle dans cette PR. La PR #281 devra se rebaser sur le propriétaire V22/ce contrat, et **retirer son addition brute +3** au profit de ce calcul unique ; ne pas fusionner sans cette inspection.

Les tests du moteur vérifient le maximum +6 et un vrai coup d'allié lorsque les deux maîtrises seraient simultanément disponibles. Aucun nouveau rang social, XP, buff caché ou arme signature n'est accordé. La loyauté V23 n'est donc pas annoncée entièrement fusionnée : seul le pont **mathématique** et son réducteur de dégâts sont fournis.

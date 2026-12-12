# SYS-08 — Armes, modules, usure et récupération · R6

**8 décembre 2026 — conception originale, non implémentée par cette passe.** Ce chapitre approfondit la [fiche SYS-08](08-armes-armures-stats-modularite.md). Parent documentaire : **8b8362a0464cfb83f1721b5906069a2a9aab630c** ; sources de jeu inspectées : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. La bible, L-01 à L-10, les 68 missions, les 40 quêtes biomask et les programmes de loyauté restent conservés.

Le [catalogue](SYS08-ASSEMBLAGES-R6-20261208.json) décrit quatre assemblages fonctionnels ; les [douze recettes](SYS08-SCENARIOS-R6-20261208.json) restent non exécutées. Les exemples sont des situations originales du jeu. Leurs conditions, coûts et unités ne constituent pas des statistiques canoniques des films, jeux ou figurines.

## 1. Expérience attendue : une arme identifiable jusqu’au retour

Le joueur doit pouvoir expliquer ce qu’il tient, pourquoi il peut l’utiliser, ce qui a été dépensé et où l’objet se trouve après l’action. Découvrir une référence, débloquer un modèle, acquérir un exemplaire, monter une pièce et sélectionner une arme correspondent à des faits différents. La nouvelle profondeur vient de choix lisibles : garder un canon personnel sur un support prêté, renoncer à un montage incompatible, rejoindre une lance tombée sur un autre niveau, ou préserver des charges pour l’extraction.

Le cycle concerne aussi les moyens qui portent ou commandent l’arme. Canon, bras articulé, verrou d’épaule, gantelet, lames et masque conservent leurs identités et fonctions. Un bras de support ne tire aucun projectile par sa seule activation ; retirer un gantelet n’ampute pas le bras anatomique. Une plaque d’armure abîmée, une panne de mécanisme et une blessure de la main demandent des traitements distincts.

R6 précise leurs raccords après intégration des branches concernées. Il ne remplace ni les modèles de combat en cours, ni la forge, ni les stocks Wolf, ni les règles des compagnons. La première tranche doit faire fonctionner une boucle complète avec un exemplaire et une issue partielle avant d’étendre le contrat à toute une famille.

## 2. Audit du socle et de ses appelants

| Source lue | Contrat observé | Limite conservée |
| --- | --- | --- |
| [types](../../../app/game/types.ts), `PlayerInventory`, `Loadout` ; [données](../../../app/game/data.ts), `WEAPONS`, `GEAR` | Cinq armes de base, quatre équipements, deux emplacements d’armes et deux de gadgets ; déverrouillages et améliorations par modèle. | Ces listes ne constituent pas un inventaire universel de pièces physiques prêtables à plusieurs acteurs. |
| [arsenal](../../../app/game/systems/arsenal.ts), `effectiveWeaponStats`, `quoteUpgrade`, `purchaseUpgrade` | Niveaux 0–2, devis, prérequis, coûts et statistiques dérivées ; mutation pure sans écriture implicite. | Acheter un niveau ne fabrique pas un stock marchand, un nouveau canon individuel ou un adaptateur anatomique. |
| [GameClient](../../../app/game/GameClient.tsx), `purchaseEquipmentUpgrade` | Relit propriétaire, écran, blocages et devis courant ; confirmation persistante avant annonce d’amélioration. | Un bouton distant ne possède pas les autorisations du véritable poste. |
| [huntSystems](../../../app/game/systems/huntSystems.ts), `resolveHunterWeaponAttack` | Famille, charge, énergie, endurance, munition, projectile, bruit et récupération propres à l’arme. | Pixels et secondes sont des unités du moteur ; aucun carburant universel à ajouter à une lame. |
| [HuntCanvas](../../../app/game/HuntCanvas.tsx), `playerWeapon`, `selectWeaponSlot` | Vérifie phase, délai, énergie, endurance et munitions ; engage le tir et sa dépense ; changement d’arme annule charge et verrou. | Le tir classique du plasma reste possible sans masque ; le masque intervient dans le verrouillage, pas dans une interdiction générale du canon. |
| [Verrou plasma](../../../app/game/systems/huntPlasmaTargeting.ts), `stepHuntPlasmaLock` | Cible active vivante, portée, visée et ligne dégagée ; maintien de la cible admissible. | Un verrou ne garantit pas que le projectile atteindra une cible déplacée ou derrière un nouvel obstacle. |
| [Mêlée](../../../app/game/systems/huntMeleeCombat.ts), `requestHuntMeleeAttack`, `canHuntMeleeHitTarget` | Préparation, fenêtre active, récupération, mise en file limitée et cibles déjà touchées ; parade/riposte spécifiques. | Plusieurs lames ou segments visibles n’accordent pas plusieurs dégâts sur la même action. |
| [HuntCanvas](../../../app/game/HuntCanvas.tsx), `settleRecoverableProjectile`, `restoreProjectileAmmo` | Lance/flèche récupérables, restitution bornée au bon emplacement ; disque guidé et rappel avec garanties de sécurité natives. | Main dépose encore certains pickups au sol global ; ce n’est pas une preuve de chute vers le support réel de tous les niveaux. |
| [Usure V146](../../../app/game/systems/hunterCustomizationV146.ts), `applyHeavyWearV146`, `repairCostV146` | Usure lourde persistante de pièces portées ; coût de réparation en matériaux. | Cette usure et son rendu ne prouvent pas une panne mécanique générale des armes ou une amputation. |
| [Forge V146](../../../app/game/systems/hunterCustomizationPersistenceV146.ts), `applyHunterForgeRepairV146`, `applyHunterForgeWeaponUpgradeV146`, `commitHunterCustomizationV146` | Matériaux, pièce/niveau et devis exacts revalidés ; débit et effet dans une sauvegarde de campagne, avec rapprochement du writer. | Réparer une plaque ne restaure pas automatiquement énergie, doses, santé ou projectile perdu. |
| [Arsenal](../../../app/game/systems/arsenal.ts), `useGearSlot`, `tickArsenalRuntime`, `normalizeArsenalRuntime` | Charge engagée à l’activation acceptée, cooldown et effets sur temps simulé ; sérialisation des slots. | Le helper de désérialisation peut recréer un runtime initial sur entrée invalide ; il n’est pas un validateur universel d’import de campagne. |
| [Équipement PIT](../../../app/game/systems/pitEquipmentV57.ts), `pitHasShoulderPlasma` | Variante explicite du duel final sans canon/harnais ; lames et corps à corps conservés. | Un visage découvert seul ne retire pas le canon de tous les combattants ; le costume de session n’attribue aucun bien de campagne. |

La configuration engagée reste liée au run et à son propriétaire. Les économies historiques gardent leurs coûts. L’inventaire agrégé ne reçoit pas de faux numéros de série : une extension d’instance doit annoncer ce qu’elle sait réellement et préserver les parties anciennes.

## 3. Branches voisines : réutiliser leurs contrats réels

Les PR suivantes sont **ouvertes et non fusionnées au relevé R6**. Leurs rapports primaires ont été lus ; leurs tests ne sont pas rejoués dans cette passe.

| Chantier et révision | Avancée reconnue | Raccord SYS-08 |
| --- | --- | --- |
| [Arsenal #268](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/bf2f02d3065eff26a3b18f3d08935a9fa339530e/production/modular-weapons-20261207/next-wave-gameplay.md), `bf2f02d3065eff26a3b18f3d08935a9fa339530e` | Profils par modèle, canons et supports séparés, chaleurs/réarmements ciblés, collisions et pickups au vrai support. | Conserver ces moteurs ; leur présence sur la branche ne les place pas encore dans main. La correspondance exacte des pièces au master ne certifie pas la fidélité artistique 1:1. |
| [Brassard #279](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/88ca2a3e0a5b97cfd90353a9450bde44624602d1/docs/gameplay/equipement-acolytes-forge-v24.md), `88ca2a3e0a5b97cfd90353a9450bde44624602d1` | Pièce liée à un Acolyte, dépense du clan, usure V25 liée à une vraie sortie et réparation physique. | Aucun prêt universel d’armes, bonus de défense ou nouvelle géométrie de brassard à déduire. Le propriétaire individuel reste celui du registre compagnon. |
| [Biomasks #282](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/ed96b2ab1039013e0119c39b58b4b91dc519e3d2/docs/gameplay/reconciliation-biomasks-asset-audit-v24.md), `ed96b2ab1039013e0119c39b58b4b91dc519e3d2` | Identités sélectionnables, fichiers, teintes, peintures et sources distingués. | Une forme ou une teinte cataloguée ne donne ni masque possédé, ni aptitude, ni réduction automatique des 46 manquants historiques. |
| [Soutiens #287](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/069056e2215eb1cc529bd4b9c7820bfde98aa6d5/docs/gameplay/hunt-support-continuation-v3.md), `069056e2215eb1cc529bd4b9c7820bfde98aa6d5` | Volière, baie, services et stock réel de doses Wolf ; départ, reliquat et retour natifs. | La mallette n’ajoute pas un troisième slot ; animal, drone réutilisable et unité Witch gardent leurs politiques distinctes. |

Dans #268, le retour normal du disque rend sa charge au rattrapage ; les récupérations de sécurité après obstruction, expiration ou sortie du monde restent également admises. R6 les décrit comme adaptations du jeu, sans les convertir en pouvoir canonique ni les supprimer silencieusement. La mine Wolf préparée et les identités bloquées gardent leurs blocages ; ce chapitre ne crée aucun art de remplacement.

Dans #279, l’usure V25 dépend de la mission, tentative, identité et extraction du véritable porteur. Le dernier run enregistré participe à la protection native ; sa présence seule n’est pas un historique illimité d’antirejeu. Les nombres de cette recette ne deviennent pas la durabilité universelle de tous les brassards.

## 4. Acquérir, prêter et transformer sans multiplier les pièces

Une future unité physique porte référence de modèle, identité, propriétaire, gardien, lieu, état et reçu d’obtention. Une pièce compatible reste un objet distinct jusqu’à son montage confirmé. Le joueur peut obtenir un équipement par achat, fabrication, récompense, découverte, récupération autorisée, prêt ou legs recevable ; chaque voie exige ses preuves propres. Trouver un objet ne résout pas automatiquement son droit de propriété.

La commande de forge nomme ce qui entre et ce qui sort. Remplacer un support conserve le canon si celui-ci demeure intact ; un adaptateur consommé ne revient pas avec le simple démontage de l’apparence. La pièce déposée reçoit un contenant réel et une destination accessible. Le prêt accorde un usage borné ; il ne rend pas le propriétaire initial absent des droits, et un cadeau doit être confirmé par la personne habilitée.

Une récompense remise à distance peut ouvrir une créance ou une récupération, sans faire apparaître l’objet dans une soute qui n’a rien reçu. Un échange de trophée retire l’original selon V147 ; la ligne historique n’est plus un matériau utilisable. Les stocks anciens agrégés restent admissibles à leurs recettes historiques, sans provenance individuelle inventée.

Le [raccord économique R3](SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md) demeure la référence. Pour une première boucle de troc, les deux inventaires, contreparties et reçu doivent appartenir à la même écriture native de campagne ; des stockages distincts ne deviennent pas une transaction globale fictive. Pour un transfert physique entre propriétaires : réservation source, prise en charge attestée, effet et reçu localement durables à destination, accusé puis clôture. Un accusé perdu laisse l’original indisponible à la source.

## 5. Monter l’ensemble sur le vrai corps

| Vérification | Question de jeu | Refus ou adaptation recevable |
| --- | --- | --- |
| Anatomie et posture | Le corps possède-t-il l’appui, la prise et la mobilité nécessaires ? | Autre montage produit, autre arme ou préparation différée ; jamais création d’un bras par un preset. |
| Socket et structure | Support, verrou et pièce correspondent-ils à l’assemblage identifié ? | Adaptateur réellement obtenu et qualifié, ou refus motivé. |
| Volume balayé | La lame, le canon et le câble restent-ils libres pendant les poses utiles ? | Réviser pose et dégagement ; ne pas réduire arbitrairement l’objet. |
| Alimentation | Le profil utilise-t-il énergie, endurance, munitions ou charges ? | Afficher uniquement les ressources effectivement représentées. |
| Contrôle | Qui vise, active, garde ou rappelle cette arme ? | Une commande indisponible reste explicite ; masque, gantelet et capteur ne se substituent pas automatiquement. |
| Mode et continuité | L’ensemble est-il autorisé dans cette épreuve ou ce départ ? | Appliquer les restrictions natives avant simulation ; aucun équipement créé par une animation de secours. |

Les six gabarits et leurs équipements doivent partager perspective, pivots, profondeur et points de contact. Le bras articulé transporte la bouche du canon à travers toute sa chaîne de parents ; retourner l’image ne suffit pas à démontrer l’inversion des ancrages. Une arme tenue exige la main entière et ses prises, y compris au rechargement, en l’air et pendant une chute.

Les valeurs de masse, volume et résistance inconnues restent à mesurer. La note de poids du loadout ne constitue pas un kilogramme mesuré. Les palettes et finitions suivent leurs règles existantes ; les changements cosmétiques ne donnent aucun bonus arbitraire. Les éventuels modificateurs natifs explicitement définis, comme ceux liés au mode, sont conservés sans généralisation à tous les pigments.

| Élément | Contrat propre à conserver |
| --- | --- |
| Armure | `effectiveArmorStats` dérive les capacités du profil et de son amélioration ; l’usure V146 reste un état de pièces distinct, sans réduction de protection inventée à chaque rayure. |
| Module | Le support, verrou ou capteur fournit sa fonction qualifiée ; le monter ne crée ni arme complète, ni projectile, ni réserve supplémentaire. |
| Canon individuel | L’exemplaire conserve origine, propriétaire, bouche et compatibilité, même lorsqu’il change de support ; ses coûts viennent de son profil. |
| Plasmacaster assemblé | Canon, support et contrôle forment une chaîne utilisable après qualification ; visée, verrou, énergie et tir restent des actes distincts. |
| Gantelet | Le boîtier et son mécanisme accueillent les éléments admis, avec déploiement et rangement vérifiés ; les retirer ne supprime pas l’avant-bras. |
| Wristblades | Le jeu de lames possède fixation, volume et action de mêlée ; aucune munition, aucun carburant ajouté, aucun contact bonus par lame visible. |

## 6. Employer l’arme : intentions, coûts et contacts distincts

**Préparer** consiste à sélectionner un équipement admissible, déployer ses pièces et obtenir l’appui utile. **Engager** signifie franchir le point de consommation du moteur concerné. **Toucher** exige ensuite la collision et les conditions propres à la cible. Un tir dépensé qui manque sa cible n’est pas remboursé ; une animation de recul sans tir accepté ne dépense aucune seconde charge.

La mêlée garde préparation, phase active et récupération. Une mise en file acceptée suit déjà son coût natif ; la confirmer n’annonce pas un contact réussi. La collision vérifie orientation, volume, obstacles, cibles déjà touchées et plafond du geste. L’extension de plusieurs lames et les segments du fouet servent le montage et la lecture, sans multiplier artificiellement les contacts.

Le canon plasma classique engage son énergie au tir. Son verrou suit visibilité, cible et visée ; perdre le masque ne retire pas rétroactivement tous les tirs manuels permis. Les profils de #268 possèdent leurs chaleurs, gardes, déploiements ou réarmements propres : le stock total d’un fusil ne s’ajoute pas une seconde fois à la capacité de son chargeur abstrait. Interrompre un réarmement n’efface pas les tirs consommés.

Le filet natif consomme sa charge lors de l’activation acceptée ; sa contention temporaire ne donne ni prisonnier transporté, ni recrutement, ni trophée. À l’inverse, les gestes Wolf décrits par V3 consomment leur dose à leur réussite réelle ; une interruption n’en consomme pas. R6 conserve ces deux points d’engagement différents. La durée d’une entrave ne constitue pas une durée biologique de captivité.

Le ressenti suit les événements confirmés : départ, impact, blocage, retour, réparation. Son, lumière, recul visible et réaction de cible doivent rester proportionnés et lisibles en options réduites. La caméra ne déplace pas le corps simulé. Pause et perte de focus neutralisent les commandes maintenues ; aucun effet visuel en retard ne déclenche un deuxième coup. Cette méthode suit le [guide Game Feel épinglé](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/game-feel/SKILL.md), sans importer ses exemples de moteur comme mesures du jeu.

## 7. Usure, perte et entretien avec une issue jouable

Le diagnostic distingue rayure visuelle, usure lourde enregistrée, défaut d’alimentation, mécanisme bloqué et pièce réellement perdue. Les futurs incidents doivent annoncer la fonction limitée et les moyens recevables : ranger l’arme, utiliser un autre équipement autorisé, sécuriser la pièce ou rentrer. Aucune panne permanente aléatoire n’est ajoutée ici à toutes les attaques.

Le déploiement ne fait pas disparaître l’objet de son propriétaire ; le lancer place sa représentation dans la scène. Un original tombé demeure indisponible comme arme portée jusqu’à son retour ou à l’issue autorisée du moteur. #268 conserve désormais le point d’impact et le premier support inférieur ; la disparition d’un appui peut reprendre la chute. R6 demande ensuite le raccord aux régions et dépôts persistants sans prétendre que le pickup local possède déjà cette portée générale.

Le retour physique et les reprises de jeu restent distincts. Le mode `resume` conserve le stock et les projectiles de la rencontre ; un `retry` natif peut rembourser la charge du projectile effacé selon son checkpoint. Cette règle explicite ne prouve pas une récupération en fiction. Une perte permanente exige une politique autorisée, une identité et une issue durable ; l’objet hors écran ou un refus de chargement ne suffisent pas.

L’atelier confirme le dommage, les matériaux et la pièce au devis. Les réparations V146 revalident le compte exact et sa qualité ; le brassard V25 garde son clan, son porteur et son poste. Si le travail est interrompu, les étapes effectivement consommées restent acquises. La remise finale confirme l’objet reçu ; ranger puis rééquiper ne recharge pas une arme et ne soigne pas son porteur. Les [blessures R3](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md) gardent leur propre traitement.

## 8. Retour, sauvegarde et frontières de mode

Le résultat décrit l’ensemble réellement revenu : arme portée, pièces déposées, prêt rendu, original laissé, charge tirée et reliquat admis. Le [manifeste R5](SYS02-VOYAGES-MANIFESTES-SECOURS-R5-20261208.md) ne transporte pas un objet par son seul affichage. Un compagnon blessé garde ses droits sur ses armes ; le secours et l’ouverture de sa cabine ne rendent pas ses biens disponibles au joueur.

La configuration engagée fige modèle, pièces admises, niveau, mode et ressources initiales selon l’hôte. Pendant la reprise, l’identité stable de rencontre reste distincte du bail navigateur. V3 utilise déjà cette distinction pour les gestes Wolf : un nouveau runtime ne recrée pas une nouvelle réserve de départ. Le rapport terminal déjà écrit est rapproché avant toute réapplication des récompenses ou du reliquat.

Les commandes refusent propriétaire étranger, révision obsolète, pièce remplacée ou devis périmé. Une donnée future est conservée et déclarée non interprétable ; un normaliseur de combat qui sait créer un état neuf ne doit pas servir à effacer une archive récupérable. Le point de sauvegarde avant effet appartient à son véritable écrivain ; le gel renforcé de certaines branches n’est pas attribué automatiquement à tous les callbacks du Canvas.

THE PIT, la guerre, le Warp et les départs spéciaux conservent leurs règles. Un profil de combattant n’emporte pas automatiquement l’inventaire de campagne. Une variante sans arme doit rester sans cette arme dans le rig, la collision, le HUD et les commandes ; elle ne récupère pas des lames par un fallback historique conçu pour une autre chasse. Les [transitions R5](SYS18-TRANSITIONS-CINEMATIQUES-CONTINUITE-R5-20261208.md) gardent ces frontières et la précision réelle des reprises.

## 9. Quatre parcours originaux en six phases

### SYS08-ASSEMBLY-01 — Le canon et le support prêté

1. **Obtenir.** Le joueur possède un canon identifié et reçoit le droit d’utiliser un support du clan ; chaque pièce garde son propriétaire et sa garde.
2. **Assembler.** À l’atelier, contrôler sockets, débattement, bouche, alimentation et gabarit. Un montage refusé laisse les deux pièces disponibles à leurs lieux réels.
3. **Engager.** Partir avec la configuration confirmée ; viser puis tirer selon le profil intégré. Un verrou perdu conserve les règles du tir manuel admis.
4. **Réagir.** Un incident écrit rend le support indisponible. Ranger le canon ou employer un autre équipement autorisé ; le coût des tirs acquis reste dépensé.
5. **Rapporter.** Revenir avec les pièces récupérées ; déclarer celles demeurées sur site. L’atelier reçoit effectivement ce qui lui est remis.
6. **Clore.** Réparer selon devis si demandé, restituer le support et garder le canon personnel. Un accusé perdu conserve la réception sans fabriquer une seconde pièce.

### SYS08-ASSEMBLY-02 — La lame qui doit rester rentrée

1. **Préparer.** Choisir un ensemble de lames et son gantelet réel ; la nouvelle pièce provient d’une remise autorisée, pas de l’image du costume.
2. **Vérifier.** Tester prise, rétraction, volume balayé et posture sur le gabarit équipé. Une pièce gênée ne devient pas fonctionnelle par réduction de son sprite.
3. **Combattre.** Déployer dans l’espace admis, engager une séquence de mêlée et gérer parade/récupération. Une cible derrière un obstacle conserve sa protection.
4. **Interrompre.** Un défaut constaté empêche une nouvelle sortie ; ne pas imposer une rétraction dangereuse automatique ni déclencher un second impact par la pose.
5. **Revenir.** Sécuriser le mécanisme selon le contrat, rejoindre l’atelier et distinguer l’état du bras, du gantelet et de la lame.
6. **Recevoir.** Confirmer remplacement ou réparation avec ses matériaux ; reprendre un déploiement qualifié ou ranger l’ensemble. La réparation de la pièce ne guérit pas la main.

### SYS08-ASSEMBLY-03 — Le lancer au-dessus du ravin

1. **Équiper.** Confirmer le Combistick admis et sa charge native dans une scène à plusieurs niveaux, avec retour praticable.
2. **Choisir.** Repérer cible, couverts et appuis. Le trait de visée n’est pas une garantie de récupération ; le joueur peut garder son arme en mêlée.
3. **Lancer.** Engager la charge une fois ; conserver l’identité du projectile et son emplacement d’origine pendant le vol.
4. **Perdre l’appui.** L’arme touche un support puis tombe lorsque celui-ci disparaît. La scène conserve son état et ses coordonnées ; une reprise ne relance pas le lancer.
5. **Rejoindre.** Descendre par un passage recevable, récupérer au contact ou choisir l’issue de perte autorisée. Sélectionner une autre arme ne déplace pas le pickup.
6. **Régler.** Constater une seule restitution ou le dossier de perte. Le rappel de sécurité d’un Smart Disc n’est pas appliqué au Combistick par analogie.

### SYS08-ASSEMBLY-04 — Le filet gardé pour la sortie

1. **Préparer.** Choisir le Netgun dans ses deux slots natifs ; toute future réserve persistante doit être explicitement intégrée et acquise.
2. **Approcher.** Conserver la charge nécessaire à la sortie et repérer une cible admissible. Le renseignement du viseur ne garantit pas une capture.
3. **Déployer.** Accepter le geste, consommer sa charge et laisser le moteur résoudre la contention ; un tir manqué ne restitue pas le consommable.
4. **Décider.** Contourner, combattre ou entreprendre une capture autorisée avec ses propres moyens. L’immobilisation temporaire n’est ni transport ni recrutement.
5. **Extraire.** Revenir avec le lanceur et le reliquat réellement attesté ; un filet utilisé ne devient pas neuf en changeant de scène.
6. **Réapprovisionner.** Confirmer le service admis chez le propriétaire du stock. Les règles Wolf déjà intégrées restent distinctes ; aucun clic de dépôt ne réinitialise tous les gadgets.

## 10. Art et qualification à produire

Chaque assemblage demande vue complète à l’échelle du corps, pièces transparentes, pivots, prises, occlusions, états déployé/rangé/endommagé et animations utiles. Le fouet et le câble conservent longueur, attaches et perspective ; une texture étirée ne fournit pas un maillon ni une collision. Les chargeurs cachés et articulations absentes des références ne sont pas inventés pour rendre le découpage plus spectaculaire.

Les effets doivent communiquer l’état sans masquer la cible : départ depuis la bouche réelle, impact sur surface, obstruction, chaleur propre au profil, charge dépensée et retour au gant. Le son reste optionnel ; aucune information d’indisponibilité ne dépend uniquement d’un flash ou d’une vibration. Une pose source n’atteste pas le mouvement ; PNG présent, recomposition correcte, gameplay fonctionnel et validation humaine 1:1 sont quatre preuves séparées.

## 11. Douze travaux de production

| ID | Priorité | Travail | Dépendances | Acceptation |
| --- | --- | --- | --- | --- |
| SYS08-R6-01 | P0 | Fixer révision intégrée, propriétaires et identités par famille | Aucune | Main, modèles voisins, corps et instances sont distingués ; aucune seconde autorité d’arsenal. |
| SYS08-R6-02 | P0 | Raccorder obtention, prêt et remise des exemplaires | SYS08-R6-01, SYS09-R3-02 | Modèle débloqué sans pièce gratuite ; droits et localisation attestés pour chaque unité. |
| SYS08-R6-03 | P0 | Qualifier gabarits, sockets et chaînes de pièces | SYS08-R6-02 | Prises et bouche transformées correctement ; montage incompatible refusé avant départ. |
| SYS08-R6-04 | P0 | Figer configuration, ressources et restrictions du mode | SYS08-R6-01, SYS08-R6-03 | Aucune arme interdite réintroduite par le rig, le HUD ou un fallback ; stocks sans double réserve. |
| SYS08-R6-05 | P0 | Raccorder engagement, interruption et contacts par profil | SYS08-R6-04 | Coût au point natif ; obstacle et budget de cibles appliqués ; un effet visuel ne crée pas de coup. |
| SYS08-R6-06 | P1 | Raccorder projectile, support, ramassage et perte autorisée | SYS08-R6-05, SYS18-R5-06 | Même original et bonne charge au retour ; resume et retry gardent leurs contrats propres. |
| SYS08-R6-07 | P1 | Définir incidents fonctionnels et diagnostics sans confusion médicale | SYS08-R6-03, SYS08-R6-05, SYS07-R3-02 | Arme, plaque et porteur possèdent des états distincts ; issue jouable connue avant engagement. |
| SYS08-R6-08 | P0 | Réconcilier entretien, devis et matériaux avec la forge native | SYS08-R6-02, SYS08-R6-07, SYS09-R3-05 | État attendu et paiement exact revalidés ; réparation sans soin, munition ou énergie gratuits. |
| SYS08-R6-09 | P0 | Produire réception, accusé et clôture des prêts et reliquats | SYS08-R6-06, SYS08-R6-08, SYS02-R5-05 | Destination créditée une fois ; accusé perdu sans restitution source ; prêt clos après retour réel. |
| SYS08-R6-10 | P0 | Qualifier anciennes archives, reprises et écrivains concurrents | SYS08-R6-04, SYS08-R6-09 | Version future conservée ; effet terminal reconnu ; identité de rencontre distincte du bail navigateur. |
| SYS08-R6-11 | P2 | Produire art, poses et retours sensoriels des quatre parcours | SYS08-R6-03, SYS08-R6-05, SYS08-R6-07 | Parties à même échelle, événements confirmés lisibles, options réduites et statut artistique conservés. |
| SYS08-R6-12 | P1 | Exécuter les douze recettes sur la révision retenue | SYS08-R6-10, SYS08-R6-11 | Preuves de jeu et limites enregistrées séparément des graphes, fichiers et contrôles de source. |

## 12. Statut de recette

Les douze recettes contrôlent obtention, montage, plasma, mêlée, consommation, projectile, panne, forge, réception, reliquat, reprise et isolement des modes. Leurs préconditions et attendus ne sont pas des résultats joués. Les sources du catalogue renvoient uniquement aux symboles inspectés du parent ; les avancées de branches sont référencées séparément ci-dessus.

**Aucun runtime, asset, build, scénario navigateur ou test de combat n’a été exécuté ou modifié par R6 SYS-08.** Les contrôles portent sur documents, identifiants, dépendances, graphes et références ; ils ne changent aucun statut artistique ou de gameplay historique.

## Raccord partiel Flaying Tool — 11 décembre 2026

`SYS08-R6-08` passe à `partially-implemented` pour le seul entretien du Flaying Tool, avec commande et remise au poste physique. La présence au poste, l’état attendu de l’outil et le devis courant sont revérifiés avant l’écriture native ; paiement et commande sont confirmés ensemble. Une reprise ou un accusé perdu ne déclenche pas un second paiement. Ce raccord ne soigne pas le porteur et ne rend ni munitions ni énergie.

Les trois postes physiques couverts sont l’Atelier des parures (`deep-forge/forge-service`), l’Échoppe d’équipement (`market-armory/market-service`) et l’armurerie murale du vaisseau personnel actuellement possédé et sélectionné (`wall-armory`). Aucun poste de clan supplémentaire n’est créé par ce raccord.

Preuves propres : [PR 326, source `8782a9898e3e9e8f8746c972a44dd0ea3d005c02`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/8782a9898e3e9e8f8746c972a44dd0ea3d005c02), qualification dédiée de 157 tests Node et parcours navigateur du [workflow de service](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48700772192). Le [raccord de code cumulé `11014c2db38928b0743f797b8121c793ac2b68f9`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/11014c2db38928b0743f797b8121c793ac2b68f9) réunit Forge V2 et le raccord V266 du poignet droit ; sa qualification commune dix lots reste **pending**. Les résultats propres d’un lot ne sont pas attribués à cette révision cumulée.

Les priorités, dépendances et critères d’acceptation du suivi R7 sont conservés. Ce statut partiel ne déclare ni achèvement global de la forge ou du stock par lots, ni validation des douze recettes de ce chapitre, ni validation artistique.

Les besoins de forge générale, de matières et de récupération demeurent ouverts, notamment `SYS08-R6-02`, `SYS08-R6-07` et `SYS09-R3-05`. L’acceptation complète de `SYS08-R6-08` reste à qualifier sur ce périmètre plus large.

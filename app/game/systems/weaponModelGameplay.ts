import type { WeaponId } from "../types";
import { cloneHuntScoutV1, isHuntScoutKindV1, isHuntScoutSnapshotV1,
  type HuntScoutKindV1, type HuntScoutStateV1 } from "./huntScoutV1";
import {
  hunterWeaponImpactControl,
  hunterWeaponChargeRatio,
  hunterMeleeWeaponFor,
  resolveHunterWeaponAttack,
  type HunterWeaponBaseStats,
  type ResolvedHunterWeaponAttack,
} from "./huntSystems";

/** All numeric values below are La Longue Chasse balance, never canonical specifications. */
export interface WeaponModelGameplay {
  readonly modelId: string;
  readonly weaponId: WeaponId;
  readonly balanceSource: "la-longue-chasse-game-design";
  readonly mechanism: "melee" | "projectile" | "charge" | "magazine" | "tether" | "targeting" | "sonic" | "shield" | "stabilizer" | "recon" | "laser-network";
  readonly actions: readonly string[];
  readonly damageMultiplier: number;
  readonly cooldownMultiplier: number;
  readonly reachMultiplier: number;
  readonly energyMultiplier: number;
  readonly projectileSpeedMultiplier: number;
  readonly heatPerUse: number;
  readonly coolingPerSecond: number;
  readonly magazineCapacity: number;
  /** Energy magazines rearm from the weapon battery; kinetic magazines consume carried ammunition. */
  readonly magazineUsesReserve: boolean;
  readonly reloadSeconds: number;
  readonly canCharge: boolean;
  readonly requiresGrounded: boolean;
  /** A model can add a ranged primary without changing every weapon in its family. */
  readonly rangedPrimary: boolean;
  readonly thrownAmmoCapacity: number | null;
  readonly reserveAmmoCapacity: number | null;
  readonly projectileGravityPx: number;
  readonly projectileGuidanceTurnRate: number;
  readonly deploySeconds: number;
  readonly burstCount: number;
  readonly burstIntervalSeconds: number;
  readonly restrainSeconds: number;
  readonly pullSpeedPx: number;
  readonly pushSpeedPx: number;
  readonly maxTargetHits: number | null;
  readonly bleeding: WeaponBleedProfile | null;
  readonly gameplayNote: string;
}

export interface WeaponBleedProfile {
  readonly damagePerPulse: number;
  readonly intervalSeconds: number;
  readonly durationSeconds: number;
  readonly maxStacks: number;
}

type Tuning = Partial<Omit<WeaponModelGameplay, "modelId" | "balanceSource" | "actions">>;
const MODEL_TUNING: Readonly<Record<string, Tuning & { weaponId: WeaponId }>> = {
  "wolf-laser-mine-avpr": { weaponId: "laser-mine", mechanism: "laser-network",
    gameplayNote: "Gameplay préparé, visuel en attente. Lancer et ancrage, armement de 0,6 s, réseau de 2 à 5 mines avec trois ports par mine, énergie continue et récupération de proximité. Pas d’explosion ; toutes les valeurs sont des adaptations du jeu." },
  "jungle-plasmacaster": { weaponId: "plasma-caster",
    gameplayNote: "Canon Jungle distinct de son support : tir, charge, chauffe et refroidissement réels du Plasmacaster. Le support visuel conservé avec ce modèle ne devient pas un deuxième canon ; le bras articulé équipé séparément garde son action de stabilisation. Statistiques historiques du jeu conservées, sans capacité canonique ajoutée." },
  "city-plasma-caster": { weaponId: "plasma-caster", damageMultiplier: 1.08, cooldownMultiplier: 1.12, heatPerUse: 26 },
  "scar-plasma-caster-avp": { weaponId: "plasma-caster", damageMultiplier: 1.04, cooldownMultiplier: 1.04, heatPerUse: 23,
    gameplayNote: "Canon AVP de Scar : tir chargé, verrouillage et chauffe propres à ce modèle. Coefficients d’équilibrage du jeu." },
  "celtic-plasma-caster-avp": { weaponId: "plasma-caster", damageMultiplier: 1.1, cooldownMultiplier: 1.15, heatPerUse: 27,
    gameplayNote: "Canon AVP de Celtic : impact plus élevé contre récupération et chauffe accrues. Différences d’équilibrage du jeu, sans pouvoir canonique ajouté." },
  "chopper-plasma-caster-avp": { weaponId: "plasma-caster", damageMultiplier: 0.94, cooldownMultiplier: 0.9, heatPerUse: 20,
    gameplayNote: "Canon AVP de Chopper : cadence accrue contre impact réduit. Différences d’équilibrage du jeu, sans pouvoir canonique ajouté." },
  "wolf-plasma-caster-avpr": { weaponId: "plasma-caster", damageMultiplier: 0.9, cooldownMultiplier: 0.82, heatPerUse: 19 },
  "lasershot-assault-cannon-neca": { weaponId: "grappling-hook", damageMultiplier: 0.9, cooldownMultiplier: 1.15,
    reachMultiplier: 1.12, restrainSeconds: 0.85, pullSpeedPx: 420,
    gameplayNote: "Canon lance-grappin : griffe et câble, traction après contact puis rappel. Aucun tir plasma ; valeurs adaptées au jeu." },
  "jungle-wrist-blades": { weaponId: "wristblades", deploySeconds: 0.14 },
  "city-wrist-blades": { weaponId: "wristblades", reachMultiplier: 1.12, cooldownMultiplier: 1.08, deploySeconds: 0.16 },
  "scar-wrist-blades-avp": { weaponId: "wristblades", reachMultiplier: 1.26, damageMultiplier: 1.05, cooldownMultiplier: 1.15, deploySeconds: 0.2,
    gameplayNote: "Longues lames de Scar : allonge accrue et préparation plus longue. Dimensions de collision et délais adaptés au jeu." },
  "celtic-wrist-blades-avp": { weaponId: "wristblades", reachMultiplier: 1.2, damageMultiplier: 1.1, cooldownMultiplier: 1.2, deploySeconds: 0.24,
    gameplayNote: "Lames de Celtic : profil de contact lourd, déploiement avant les frames actives. Équilibrage propre au jeu." },
  "chopper-right-gauntlet-avp": { weaponId: "wristblades", reachMultiplier: 1.24, damageMultiplier: 1.12, cooldownMultiplier: 1.26, maxTargetHits: 2,
    gameplayNote: "Gantelet droit de Chopper : lames dorsales et lame latérale, portée de balayage adaptée au jeu. Aucune transformation inventée pour la lame latérale." },
  "viper-wrist-gauntlet-right-neca": { weaponId: "wristblades", reachMultiplier: 1.04, cooldownMultiplier: 0.96, deploySeconds: 0.15,
    gameplayNote: "Gantelet droit Viper indépendant, avec déploiement et combo de lames. Même mécanique que le gauche ; les valeurs sont adaptées au jeu et le côté reste une donnée de montage." },
  "viper-wrist-gauntlet-left-neca": { weaponId: "wristblades", reachMultiplier: 1.04, cooldownMultiplier: 0.96, deploySeconds: 0.15,
    gameplayNote: "Gantelet gauche Viper indépendant, avec déploiement et combo de lames. Même mécanique que le droit ; les valeurs sont adaptées au jeu et le côté reste une donnée de montage." },
  "ahab-wrist-blades-three-neca": { weaponId: "wristblades", reachMultiplier: 1.08, damageMultiplier: 1.08, cooldownMultiplier: 1.12,
    gameplayNote: "Configuration Ahab à trois lames : un contact de swing par cible, sans multiplier artificiellement les impacts par le nombre de lames. Équilibrage propre au jeu." },
  "wolf-wrist-blades-avpr": { weaponId: "wristblades", damageMultiplier: 1.08, reachMultiplier: 1.1, cooldownMultiplier: 1.13 },
  "stone-heart-wrist-blades": { weaponId: "wristblades", damageMultiplier: 1.18, reachMultiplier: 1.2, cooldownMultiplier: 1.26 },
  "lasershot-cyber-claw": { weaponId: "wristblades", reachMultiplier: 0.85, damageMultiplier: 1.12, maxTargetHits: 1 },
  "wolf-chain-whip-avpr": { weaponId: "whip", reachMultiplier: 1.15, restrainSeconds: 0.55, pullSpeedPx: 130 },
  "oni-chain-whip-phg": { weaponId: "whip", mechanism: "tether", rangedPrimary: true,
    damageMultiplier: 0.48, cooldownMultiplier: 1.3, maxTargetHits: 1, restrainSeconds: 0.7, pullSpeedPx: 760,
    gameplayNote: "Fouet-chaîne d’Oni : frappe à distance qui attire une cible et l’étourdit, avec récupération exposée. Ne remplace pas le fouet de Wolf. Portée, vitesse, dégâts et résistance des boss sont adaptés à La Longue Chasse." },
  "city-combistick": { weaponId: "combistick",
    gameplayNote: "Combistick City : deux états visuels, compact et étendu, pour une seule arme. Mêlée, lancer consommant l’exemplaire porté et récupération physique ; sans exemplaire, les lames prennent le relais en mêlée. Les deux vues conservent leurs pièces visibles sans attester une géométrie interne cachée. Statistiques historiques du jeu conservées." },
  "feral-combistick": { weaponId: "combistick",
    gameplayNote: "Combistick Feral : mêlée, lancer d’un exemplaire et récupération physique, avec lames de secours quand l’arme n’est plus portée. La vue compacte et la demi-lame séparée ne constituent pas une vue complète étendue ni une preuve de cinématique interne. Les actions et les valeurs restent celles de la famille dans La Longue Chasse." },
  "wolf-combistick-avpr": { weaponId: "combistick", reachMultiplier: 1.08, damageMultiplier: 1.05, cooldownMultiplier: 1.08, deploySeconds: 0.2,
    gameplayNote: "Lance de Wolf : extension, mêlée, lancer et récupération de la charge réelle. Un lancer indisponible conserve les lames de secours ; coefficients adaptés au jeu." },
  "wolf-shuriken-avpr": { weaponId: "shuriken", reachMultiplier: 1.06, projectileSpeedMultiplier: 1.08, cooldownMultiplier: 1.04,
    gameplayNote: "Shuriken Wolf : lancer balistique et récupération physique après impact. Aucun guidage ni rappel emprunté au Smart Disc ; coefficients adaptés au jeu." },
  "clan-leader-tentacle-neca": { weaponId: "whip", damageMultiplier: 0.72, reachMultiplier: 1.2,
    restrainSeconds: 1.05, pullSpeedPx: 190, maxTargetHits: 1,
    gameplayNote: "Saisie et traction : adaptation de jeu du tentacule articulé de la figurine." },
  "feral-spear-gun-neca": { weaponId: "spear-gun", magazineCapacity: 3, reloadSeconds: 1.25,
    gameplayNote: "Lance-lances Feral : un projectile et une charge de réserve consommée par tir, récupération du projectile et réarmement réel depuis la réserve restante. Le profil historique conserve trois tirs abstraits avant 1,25 seconde de réarmement ; les trois canaux visibles ne prouvent ni trois commandes de tir indépendantes, ni une salve simultanée, ni un chargeur amovible. Valeurs et fonctionnement adaptés au jeu." },
  "feral-crossbolt-gun-phg": { weaponId: "spear-gun", magazineCapacity: 3, reloadSeconds: 1.25,
    projectileSpeedMultiplier: 1.18, projectileGuidanceTurnRate: 3.8, maxTargetHits: 3,
    gameplayNote: "Crossbolt PHG : carreau guidé rapide pouvant traverser plusieurs cibles. Le guidage exige un point de visée autorisé par le monde ; sans ce point, le carreau continue droit. Réserve, récupération et nombre de cibles sont des adaptations du jeu, distinctes du profil figurine Feral." },
  "scarface-spear-gun": { weaponId: "spear-gun", magazineCapacity: 1, reloadSeconds: 0.65, maxTargetHits: 2 },
  "emissary-neca-rifle": { weaponId: "rifle", magazineCapacity: 8, reloadSeconds: 1.5 },
  "fugitive-lab-rifle-neca": { weaponId: "rifle", magazineCapacity: 6, reloadSeconds: 1.3 },
  "broken-tusk-rifle-neca": { weaponId: "rifle", magazineCapacity: 4, reloadSeconds: 1.8 },
  "scout-long-range-blaster-neca": { weaponId: "rifle", damageMultiplier: 1.65, cooldownMultiplier: 2.7,
    reachMultiplier: 1.45, projectileSpeedMultiplier: 1.12, magazineCapacity: 1, reloadSeconds: 1.05,
    gameplayNote: "Fusil longue portée Scout : tir direct précis, impact élevé, un tir avant réarmement. La longue portée est décrite par NECA ; type de projectile, réserve et réarmement sont des choix de La Longue Chasse, sans charge explosive ni chargeur amovible attesté." },
  "renegade-rifle-neca": { weaponId: "rifle", damageMultiplier: 0.94, cooldownMultiplier: 0.94,
    reachMultiplier: 0.85, magazineCapacity: 6, reloadSeconds: 1.5,
    gameplayNote: "Fusil compact Renegade : cadence rapprochée contre impact et portée réduits, six tirs avant réarmement. Capacité, réserve et rechargement sont abstraits pour le jeu ; aucun chargeur physique détachable ni type de munition n’est certifié par la référence." },
  "blade-fighter-wing-gun-a-neca": { weaponId: "rifle", damageMultiplier: 1.2, cooldownMultiplier: 1.2,
    reachMultiplier: 1.1, magazineCapacity: 5, reloadSeconds: 1.6,
    gameplayNote: "Arme d’aile A du Blade Fighter, silhouette de 4,5 pouces du plan du jouet : fusil tenu en main, impact élevé et cadence mesurée, cinq tirs avant réarmement. A désigne ce dessin, sans attribution gauche/droite ; toutes les valeurs et le projectile direct sont des choix du jeu." },
  "viking-battle-axe-phg": { weaponId: "heavy-melee", damageMultiplier: 1.12, cooldownMultiplier: 1.14, maxTargetHits: 2 },
  "valkyrie-norse-hammer-phg": { weaponId: "heavy-melee", damageMultiplier: 1.05, reachMultiplier: 0.94, pushSpeedPx: 280 },
  "warrior-flail-neca": { weaponId: "heavy-melee", reachMultiplier: 1.15, cooldownMultiplier: 1.1, maxTargetHits: 2,
    gameplayNote: "Fléau Warrior NECA : combo, coup lourd, aérien, parade, projection et exécution de la famille lourde. Allonge accrue de 15 %, récupération allongée de 10 % et deux cibles au maximum par frappe. Les éléments séparés n’ajoutent aucun impact, enroulement, traction ou simulation de chaîne ; leurs joints restent fixes dans cette vue. Équilibrage historique de La Longue Chasse conservé." },
  "assassin-wrist-cannon-neca": { weaponId: "wrist-cannon",
    gameplayNote: "Canon de poignet Assassin : un projectile énergétique par activation, tir direct sans charge maintenue, chauffe puis refroidissement de la famille canon de poignet. Le tir part de la bouche calibrée et suit la visée de l’avant-bras ; les occupations incompatibles bloquent l’activation. Trois surfaces natives fixes conservent le montage et le brassard, sans course de charnière ou mécanisme caché déduit de leur découpe. Statistiques historiques de La Longue Chasse conservées." },
  "snake-double-bladed-scythe-neca": { weaponId: "heavy-melee", reachMultiplier: 1.1, maxTargetHits: 4 },
  "father-yautja-sword-phg": { weaponId: "sword", damageMultiplier: 1.18, energyMultiplier: 1,
    heatPerUse: 12, coolingPerSecond: 14, gameplayNote: "Tranchant chauffé au plasma ; chauffe de l’arme et brûlure sur contact de lame, sans brûlure sur une projection. Durée et dégâts adaptés au jeu." },
  "exalted-dual-swords-phg": { weaponId: "sword", damageMultiplier: 0.88, cooldownMultiplier: 0.76, maxTargetHits: 3,
    gameplayNote: "Doubles épées d’Exalted : coupes multiples et secondaire croisé avec fente, brise-garde et récupération prolongée. La trajectoire reste soumise aux collisions ; valeurs adaptées au jeu." },
  "alpha-sickle-phg": { weaponId: "sword", damageMultiplier: 1.08, reachMultiplier: 0.94,
    cooldownMultiplier: 0.93, maxTargetHits: 1,
    gameplayNote: "Faucille Alpha PHG : trois coupes rapprochées dont la dernière est plus engagée. Aucun pouvoir de traction, de lancer ou de saignement inventé pour sa forme recourbée ; valeurs adaptées au jeu." },
  "elder-sword-phg": { weaponId: "sword", damageMultiplier: 1.06, cooldownMultiplier: 1.02, maxTargetHits: 2,
    gameplayNote: "Elder Sword PHG : séquence de lame propre, sans chauffe plasma ni saignement emprunté au katana. Les valeurs sont adaptées au jeu." },
  "golden-angel-sword": { weaponId: "sword",
    gameplayNote: "Épée Golden Angel à lame fixe visible, avec fourreau conservé comme accessoire du même modèle. Combo, coup lourd, aérien et parade de la famille épée, sans rétraction, transformation, chauffe ou mécanisme caché déduit du découpage. Statistiques historiques du jeu conservées." },
  "armored-lost-sword-neca": { weaponId: "sword", damageMultiplier: 1.08, reachMultiplier: 1.1,
    cooldownMultiplier: 1.12, maxTargetHits: 2,
    gameplayNote: "Épée Armored Lost à lame fixe : allonge et impact accrus contre récupération plus lente. Le bord rouge reste une couleur de référence, sans plasma, chauffe ni saignement spécial. Coefficients adaptés à La Longue Chasse." },
  "gladiator-trident-phg": { weaponId: "polearm", mechanism: "projectile", rangedPrimary: true,
    reachMultiplier: 1.16, maxTargetHits: 1, cooldownMultiplier: 1.1, thrownAmmoCapacity: 1,
    gameplayNote: "Trident Gladiator : mêlée ou lancer de l’unique arme portée, puis récupération physique. Sans exemplaire porté, la mêlée utilise les lames. Les autres armes d’hast restent non lançables ; valeurs adaptées au jeu." },
  "renegade-battle-blade-neca": { weaponId: "polearm", reachMultiplier: 1.1, cooldownMultiplier: 1.08, maxTargetHits: 2,
    gameplayNote: "Arme d’hast Renegade à deux extrémités fixes : balayage de deux cibles au maximum, allonge accrue et récupération plus longue. Un contact par cible et par coup, sans double dégât artificiel, lancer ni déploiement télescopique. Équilibrage propre au jeu." },
  "cleopatra-ancient-disc-phg": { weaponId: "smart-disc",
    gameplayNote: "Apparence Ancient Disc distincte ; guidage, rappel et récupération du Smart Disc conservés sans pouvoir ajouté." },
  "city-smart-disc": { weaponId: "smart-disc",
    gameplayNote: "Disque City : un seul exemplaire en vol, guidage, rappel et rattrapage avec quatre contacts au maximum sur l’ensemble de l’aller et du retour. Un retour bloqué ou expiré laisse une récupération physique de sécurité. Le découpage conserve la vue frontale visible, sans inventer d’état plié ni de mécanisme interne. Statistiques historiques du jeu conservées." },
  "golden-angel-smart-disc-neca": { weaponId: "smart-disc", damageMultiplier: 0.94, reachMultiplier: 1.12,
    cooldownMultiplier: 1.08, projectileSpeedMultiplier: 0.96, maxTargetHits: 4,
    gameplayNote: "Disque Golden Angel : trajet plus long, vitesse et impact réduits, quatre contacts au maximum sur tout le vol. Une seule arme en vol ; guidage, rappel et rattrapage de la famille Smart Disc, avec récupération de sécurité si le retour est bloqué ou expiré. Les deux accessoires ouverts/fermés n’attestent pas une cinématique cachée ; valeurs adaptées au jeu." },
  "war-club-phg": { weaponId: "heavy-melee", damageMultiplier: 1.1, cooldownMultiplier: 1.12, maxTargetHits: 2,
    gameplayNote: "Massue de combat : impact plus lourd et récupération plus longue. Ces coefficients relèvent uniquement de l’équilibrage du jeu." },
  "samurai-katana-phg": { weaponId: "sword", deploySeconds: 0.18, reachMultiplier: 1.08,
    damageMultiplier: 1.04, cooldownMultiplier: 0.94,
    bleeding: { damagePerPulse: 3, intervalSeconds: 1, durationSeconds: 4, maxStacks: 3 },
    gameplayNote: "Lame rétractable et saignement temporaire après contact de lame : 3 dégâts par seconde et par entaille, 4 secondes, 3 entailles maximum. Un contact renouvelle la durée sans retarder la prochaine impulsion ; les projections n’appliquent pas l’effet. Valeurs adaptées à La Longue Chasse." },
  "handheld-plasma-caster-phg": { weaponId: "energy-rifle", mechanism: "magazine", canCharge: false,
    magazineCapacity: 6, magazineUsesReserve: false, reloadSeconds: 1.4,
    damageMultiplier: 0.82, cooldownMultiplier: 0.72, energyMultiplier: 0.65,
    heatPerUse: 0, coolingPerSecond: 0, projectileGravityPx: 180,
    gameplayNote: "Canon plasma portatif PHG : tirs immédiats, courbe de projectile et chargeur énergétique de six tirs avant réarmement. Chaque tir consomme l’énergie disponible ; changer d’arme ne recharge rien. Capacité, courbe et délai adaptés au jeu." },
  "anubis-eye-of-ra-phg": { weaponId: "energy-rifle", mechanism: "magazine", canCharge: false,
    magazineCapacity: 3, magazineUsesReserve: false, reloadSeconds: 1.65,
    damageMultiplier: 1.2, cooldownMultiplier: 1.35,
    projectileSpeedMultiplier: 1.24, energyMultiplier: 1.15, heatPerUse: 0, coolingPerSecond: 0,
    projectileGravityPx: 35,
    gameplayNote: "Œil de Râ : chargeur énergétique plus petit, projectile plus rapide et moins courbe, cadence plus lente que le canon plasma portatif. Tir immédiat sans charge maintenue ; valeurs d’équilibrage propres au jeu." },
  "city-wrist-launcher-phg": { weaponId: "wrist-cannon", mechanism: "projectile", canCharge: false,
    // PHG 2.39 reduced the base reserve from ten to eight: https://forum.predator.illfonic.com/t/patch-notes-2-39/27316
    reserveAmmoCapacity: 8, damageMultiplier: 0.65, cooldownMultiplier: 0.9, energyMultiplier: 0,
    heatPerUse: 0, coolingPerSecond: 0, projectileGravityPx: 95,
    gameplayNote: "Lanceur thermique de poignet PHG : huit projectiles consommables selon le correctif PHG 2.39, impact et brûlure temporaire. Pas de recharge par changement d’arme, ni de charge plasma. Durée, dégâts et cadence sont adaptés au jeu." },
  "jungle-wrist-gauntlet": { weaponId: "wrist-gauntlet", mechanism: "targeting",
    gameplayNote: "Repérage ciblé sans dégâts : adaptation de jeu du calculateur de poignet, pas un pouvoir canonique certifié." },
  "city-wrist-gauntlet": { weaponId: "wrist-gauntlet", mechanism: "targeting", cooldownMultiplier: 0.9,
    gameplayNote: "Repérage ciblé sans dégâts, récupération plus courte. Action adaptée au jeu, pas un pouvoir canonique certifié." },
  "feral-gauntlet-neca": { weaponId: "wrist-gauntlet", mechanism: "targeting", reachMultiplier: 0.8,
    energyMultiplier: 0.85, cooldownMultiplier: 1.2, maxTargetHits: 2,
    gameplayNote: "Repérage de proximité des deux cibles visibles les plus proches dans le cône : portée réduite, coût énergétique réduit et récupération plus longue. Aucun dégât, projectile, contrôle, bouclier ou détonation. Cette action et ses valeurs sont des choix de La Longue Chasse ; l’identité de l’accessoire ne prouve pas une capacité canonique de détonateur ou de bouclier." },
  "jotun-shock-gauntlet-phg": { weaponId: "wrist-gauntlet", mechanism: "sonic", pushSpeedPx: 580, requiresGrounded: true,
    restrainSeconds: 0.65, heatPerUse: 30, coolingPerSecond: 20,
    gameplayNote: "Cône sonique, interruption et recul ; les boss résistent à une partie du déplacement." },
  "feral-wrist-shield": { weaponId: "wrist-shield", mechanism: "shield" },
  "jungle-articulated-arm": { weaponId: "articulated-arm", mechanism: "stabilizer" },
  "wolf-articulated-arm": { weaponId: "articulated-arm", mechanism: "stabilizer",
    gameplayNote: "Support indépendant ; même stabilisation temporaire que le bras Jungle. Adaptation de jeu, sans canon ni projectile intégré." },
  "scar-articulated-arm-avp": { weaponId: "articulated-arm", mechanism: "stabilizer",
    gameplayNote: "Bras AVP de Scar indépendant du canon : stabilisation temporaire, acquisition accélérée et recul réduit. Adaptation du jeu, aucun tir autonome." },
  "celtic-articulated-arm-avp": { weaponId: "articulated-arm", mechanism: "stabilizer",
    gameplayNote: "Bras AVP de Celtic indépendant du canon : stabilisation temporaire, acquisition accélérée et recul réduit. Adaptation du jeu, aucun tir autonome." },
  "chopper-articulated-arm-avp": { weaponId: "articulated-arm", mechanism: "stabilizer",
    gameplayNote: "Bras AVP de Chopper indépendant du canon : stabilisation temporaire, acquisition accélérée et recul réduit. Adaptation du jeu, aucun tir autonome." },
  "witch-scout-drone-phg": { weaponId: "recon-drone", mechanism: "recon",
    gameplayNote: "Drone jetable camouflé : impulsions et positions observées temporaires. Deux appareils par chasse ; stock conservé après changement d’arme. Durées, portée et coût adaptés au jeu." },
  "falconer-drone": { weaponId: "recon-drone", mechanism: "recon", reachMultiplier: 1.12, maxTargetHits: 6,
    gameplayNote: "Drone Falconer non armé : vol physique, surveillance, parcours, rappel et récupération. Batterie conservée au retour ; les relevés expirent après perte de vue. Paramètres adaptés au jeu." },
  "clan-wing-scout-original": { weaponId: "recon-drone", mechanism: "recon", energyMultiplier: 0,
    gameplayNote: "Animal éclaireur original du clan : vue, dressage, fatigue et retour au perchoir. Se repose au contact du chasseur. Aucun appareil électronique et aucune attribution canonique au Falconer." },
};

const finite = (value: unknown, fallback = 0): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;
const nonnegative = (value: unknown, fallback = 0): number => Math.max(0, finite(value, fallback));
const stable = (value: number): number => Math.round(value * 1e6) / 1e6;
const safeId = (id: unknown): id is string => typeof id === "string" && !["constructor", "prototype"].includes(id) && /^[a-z0-9][a-z0-9-]{0,159}$/.test(id);
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const WEAPON_IDS = new Set<WeaponId>(["wristblades", "combistick", "plasma-caster", "smart-disc", "yautja-bow",
  "polearm", "sword", "heavy-melee", "rifle", "energy-rifle", "wrist-cannon", "spear-gun", "shuriken", "hook",
  "grappling-hook", "whip", "wrist-gauntlet", "wrist-shield", "articulated-arm", "recon-drone", "laser-mine"]);

/** Unknown visual variants keep the real family behavior; identity never invents lore or hidden powers. */
export function resolveWeaponModelGameplay(weaponId: WeaponId, modelId?: string | null): WeaponModelGameplay {
  const control = hunterWeaponImpactControl(weaponId);
  const energy = ["plasma-caster", "energy-rifle", "wrist-cannon"].includes(weaponId);
  const magazine = weaponId === "rifle" || weaponId === "spear-gun";
  const melee = ["wristblades", "polearm", "sword", "heavy-melee", "hook", "whip"].includes(weaponId);
  const mechanism = weaponId === "laser-mine" ? "laser-network" : weaponId === "recon-drone" ? "recon" : weaponId === "wrist-gauntlet" ? "targeting" : weaponId === "wrist-shield" ? "shield"
    : weaponId === "articulated-arm" ? "stabilizer" : energy ? "charge" : magazine ? "magazine"
      : weaponId === "grappling-hook" || weaponId === "whip" ? "tether" : melee ? "melee" : "projectile";
  const override: Tuning = modelId && MODEL_TUNING[modelId]?.weaponId === weaponId ? MODEL_TUNING[modelId] : {};
  const profile = {
    modelId: safeId(modelId) ? modelId : `base-${weaponId}`, weaponId,
    balanceSource: "la-longue-chasse-game-design" as const,
    mechanism, damageMultiplier: 1, cooldownMultiplier: 1, reachMultiplier: 1, energyMultiplier: 1, projectileSpeedMultiplier: 1,
    heatPerUse: energy ? 22 : 0, coolingPerSecond: energy ? 18 : 0,
    magazineCapacity: weaponId === "rifle" ? 6 : weaponId === "spear-gun" ? 1 : 0,
    magazineUsesReserve: true,
    reloadSeconds: weaponId === "rifle" ? 1.6 : weaponId === "spear-gun" ? 0.9 : 0,
    canCharge: hunterWeaponChargeRatio(weaponId, 10) > 0, requiresGrounded: false, rangedPrimary: false,
    thrownAmmoCapacity: null, reserveAmmoCapacity: null, projectileGravityPx: 0, projectileGuidanceTurnRate: 0,
    deploySeconds: weaponId === "wristblades" ? 0.14 : weaponId === "combistick" ? 0.22 : 0,
    burstCount: 1, burstIntervalSeconds: 0, ...control, pushSpeedPx: 0, maxTargetHits: null, bleeding: null,
    gameplayNote: "Statistiques et contraintes mécaniques de La Longue Chasse ; référence visuelle conservée séparément.",
    ...override,
  };
  const actions = profile.mechanism === "laser-network" ? ["lancer", "ancrage aux surfaces", "armement", "liaisons laser avec collision", "interruption par brouillage ou énergie", "récupération de proximité"]
    : profile.mechanism === "recon" ? ["déployer", "suivre", "observer sur place", "reconnaître devant", "patrouiller", "relevés temporaires", "rappeler", "récupérer à proximité"]
    : profile.mechanism === "targeting" ? ["repérage ciblé", "interruption par brouillage", "récupération"]
    : profile.mechanism === "sonic" ? ["cône sonique", "recul", "interruption", "surchauffe"]
      : profile.mechanism === "shield" ? ["déployer", "garde frontale", "absorption contre énergie", "surcharge", "repli automatique"]
        : profile.mechanism === "stabilizer" ? ["stabiliser", "acquisition accélérée", "réduction du recul", "expiration"]
          : melee ? ["combo de trois coups", "lourd", "aérien", "parade", ...(weaponId === "wristblades" ? ["riposte"] : []), "projection", "exécution",
            ...(profile.thrownAmmoCapacity ? ["lancer", "récupération"] : []),
            ...(profile.rangedPrimary && profile.mechanism === "tether" ? ["saisir à distance", "traction", "étourdissement"] : [])]
            : weaponId === "smart-disc" ? ["lancer", "guidage", "rappel", "récupération"]
              : weaponId === "grappling-hook" ? ["lancer le grappin", "traction après contact", "rappel", "récupération"]
                : weaponId === "combistick" ? ["combo de trois coups", "lourd", "aérien", "parade", "projection", "exécution", "lancer", "récupération"]
              : profile.magazineCapacity > 0 ? ["tir", "chargeur", "rechargement", "interruption du rechargement",
                ...(weaponId === "spear-gun" ? ["récupération"] : []),
                ...(profile.projectileGuidanceTurnRate > 0 ? ["guidage sur visée", "pénétration"] : [])]
                : profile.reserveAmmoCapacity ? ["tir", "munitions limitées", "brûlure temporaire"]
                : energy ? ["tir", ...(profile.canCharge ? ["charge"] : []), "surchauffe", "ventilation"]
                  : weaponId === "yautja-bow" ? ["visée", "tension", "tir", "récupération"]
                    : ["lancer", "récupération", "mêlée de secours"];
  return Object.freeze({ ...profile, bleeding: profile.bleeding ? Object.freeze({ ...profile.bleeding }) : null,
    actions: Object.freeze(profile.bleeding ? [...actions, "saignement temporaire"] : actions) }) as WeaponModelGameplay;
}

/** Use this for both the aiming UI and attack resolution; a portative magazine is not a charge cannon. */
export function weaponModelChargeRatio(weaponId: WeaponId, seconds: number, modelId?: string | null): number {
  return resolveWeaponModelGameplay(weaponId, modelId).canCharge ? hunterWeaponChargeRatio(weaponId, seconds) : 0;
}

/** Model-specific ammunition must be used at mission creation, checkpoint validation and recovery. */
export function weaponModelAmmunitionCapacity(weaponId: WeaponId, modelId: string | null | undefined,
  familyAmmo: number | null): number | null {
  const profile = resolveWeaponModelGameplay(weaponId, modelId);
  return profile.thrownAmmoCapacity ?? profile.reserveAmmoCapacity ?? familyAmmo;
}

export function weaponModelMeleeWeaponFor(activeId: WeaponId, availableAmmo: number, modelId?: string | null): WeaponId {
  if (resolveWeaponModelGameplay(activeId, modelId).thrownAmmoCapacity !== null && availableAmmo <= 0) return "wristblades";
  return hunterMeleeWeaponFor(activeId, availableAmmo);
}

/** Owned by the struck enemy, so changing weapons does not erase an inflicted wound. */
export interface WeaponBleedState {
  version: 1;
  weaponId: WeaponId;
  modelId: string;
  remainingSeconds: number;
  pulseRemainingSeconds: number;
  stacks: number;
  /** A multi-head target keeps one wound track on the last head actually cut. */
  targetPart?: "morsure" | "feinte" | "bile";
}

export function isWeaponBleedSnapshot(raw: unknown): raw is WeaponBleedState {
  if (!object(raw) || raw.version !== 1 || !safeId(raw.modelId) || !WEAPON_IDS.has(raw.weaponId as WeaponId)) return false;
  const profile = resolveWeaponModelGameplay(raw.weaponId as WeaponId, raw.modelId).bleeding;
  return !!profile && (raw.targetPart === undefined || ["morsure", "feinte", "bile"].includes(raw.targetPart as string)) &&
    Number.isSafeInteger(raw.stacks) && finite(raw.stacks) > 0 && finite(raw.stacks) <= profile.maxStacks &&
    finite(raw.remainingSeconds) > 0 && finite(raw.remainingSeconds, Infinity) <= profile.durationSeconds &&
    finite(raw.pulseRemainingSeconds) > 0 && finite(raw.pulseRemainingSeconds, Infinity) <= profile.intervalSeconds;
}

/** Call once per confirmed blade contact, after direct damage. Throws and blocked blows are excluded by the caller. */
export function applyWeaponBleed(raw: unknown, weaponId: WeaponId, modelId?: string | null,
  targetPart?: WeaponBleedState["targetPart"]): WeaponBleedState | null {
  const previous = isWeaponBleedSnapshot(raw) ? { ...raw } : null;
  const profile = resolveWeaponModelGameplay(weaponId, modelId);
  if (!profile.bleeding) return previous;
  const same = previous?.modelId === profile.modelId && previous.weaponId === weaponId && previous.targetPart === targetPart;
  return { version: 1, weaponId, modelId: profile.modelId,
    remainingSeconds: profile.bleeding.durationSeconds,
    pulseRemainingSeconds: same ? previous.pulseRemainingSeconds : profile.bleeding.intervalSeconds,
    stacks: Math.min(profile.bleeding.maxStacks, (same ? previous.stacks : 0) + 1),
    ...(targetPart ? { targetPart } : {}) };
}

/** Discrete pulses use simulation seconds; a large tick cannot deal damage beyond the authored duration. */
export function tickWeaponBleed(raw: unknown, deltaSeconds: number): {
  state: WeaponBleedState | null; damage: number; pulses: number;
} {
  if (!isWeaponBleedSnapshot(raw)) return { state: null, damage: 0, pulses: 0 };
  const delta = Math.min(nonnegative(deltaSeconds), raw.remainingSeconds);
  if (delta <= 0) return { state: { ...raw }, damage: 0, pulses: 0 };
  const profile = resolveWeaponModelGameplay(raw.weaponId, raw.modelId).bleeding!;
  const overdue = stable(delta - raw.pulseRemainingSeconds);
  const pulses = overdue < 0 ? 0 : 1 + Math.floor(overdue / profile.intervalSeconds);
  const remainingSeconds = stable(Math.max(0, raw.remainingSeconds - delta));
  const pulseRemainingSeconds = stable(raw.pulseRemainingSeconds - delta + pulses * profile.intervalSeconds);
  return { state: remainingSeconds > 0 ? { ...raw, remainingSeconds, pulseRemainingSeconds } : null,
    damage: stable(pulses * raw.stacks * profile.damagePerPulse), pulses };
}

export function resolveWeaponModelAttack(weaponId: WeaponId, base: HunterWeaponBaseStats, chargeSeconds = 0,
  modelId?: string | null): ResolvedHunterWeaponAttack {
  const p = resolveWeaponModelGameplay(weaponId, modelId);
  const attack = resolveHunterWeaponAttack(weaponId, base, p.canCharge ? chargeSeconds : 0);
  if (p.thrownAmmoCapacity !== null) {
    attack.family = "thrown"; attack.recovery = "pickup"; attack.ammoCost = 1;
    attack.rangePx = 920; attack.projectileSpeedPx = 1040; attack.projectileRadius = 8;
  }
  if (p.reserveAmmoCapacity !== null) attack.ammoCost = 1;
  if (p.rangedPrimary && p.mechanism === "tether") {
    attack.family = "tether"; attack.recovery = "none"; attack.rangePx = 720;
    attack.projectileSpeedPx = 1160; attack.projectileRadius = 7; attack.ammoCost = 0;
  }
  return { ...attack, damage: stable(attack.damage * p.damageMultiplier),
    cooldownSeconds: stable(attack.cooldownSeconds * p.cooldownMultiplier),
    meleeReachPx: stable(attack.meleeReachPx * p.reachMultiplier),
    rangePx: stable(attack.rangePx * p.reachMultiplier),
    energyCost: stable(attack.energyCost * p.energyMultiplier),
    projectileSpeedPx: stable(attack.projectileSpeedPx * p.projectileSpeedMultiplier),
    maxTargetHits: p.maxTargetHits == null ? attack.maxTargetHits : p.maxTargetHits + (base.craft?.hits ?? 0) };
}

export interface WeaponModelProjectileV275 {
  weaponId?: WeaponId | null;
  weaponModelId?: string;
  x: number; y: number; velocityX: number; velocityY: number;
  hostile?: boolean;
  spentPickup?: boolean;
}

/** Only turns towards a point the caller can actually observe. World collision remains the caller's job. */
export function stepWeaponModelProjectileV275(projectile: WeaponModelProjectileV275, deltaSeconds: number,
  guidancePoint?: { x: number; y: number } | null): { velocityX: number; velocityY: number } {
  const original = { velocityX: finite(projectile.velocityX), velocityY: finite(projectile.velocityY) };
  const delta = nonnegative(deltaSeconds);
  if (!projectile.weaponId || projectile.hostile || projectile.spentPickup || delta <= 0) return original;
  const profile = resolveWeaponModelGameplay(projectile.weaponId, projectile.weaponModelId);
  let { velocityX, velocityY } = original;
  const speed = Math.hypot(velocityX, velocityY);
  if (profile.projectileGuidanceTurnRate > 0 && guidancePoint && speed > 0 &&
    [guidancePoint.x, guidancePoint.y, projectile.x, projectile.y].every(Number.isFinite)) {
    const dx = guidancePoint.x - projectile.x, dy = guidancePoint.y - projectile.y;
    if (Math.hypot(dx, dy) > 2) {
      const current = Math.atan2(velocityY, velocityX), desired = Math.atan2(dy, dx);
      const error = Math.atan2(Math.sin(desired - current), Math.cos(desired - current));
      const turn = Math.max(-profile.projectileGuidanceTurnRate * delta, Math.min(profile.projectileGuidanceTurnRate * delta, error));
      velocityX = Math.cos(current + turn) * speed; velocityY = Math.sin(current + turn) * speed;
    }
  }
  return { velocityX: stable(velocityX), velocityY: stable(velocityY + profile.projectileGravityPx * delta) };
}

export interface WeaponMechanismState {
  weaponId: WeaponId;
  modelId: string;
  heat: number;
  overheated: boolean;
  magazineRemaining: number;
  reloadRemainingSeconds: number;
  deployment: number;
  /** Independent recovery for a real Wolf pair; old single-cannon saves omit it. */
  cooldownRemainingSecondsV2?: number;
}
export interface WeaponMechanicsState {
  version: 1;
  activeModelId: string | null;
  models: Record<string, WeaponMechanismState>;
  shieldModelId: string | null;
  shieldRemainingSeconds: number;
  stabilizerModelId: string | null;
  stabilizerRemainingSeconds: number;
  /** Optional for existing v1 mission checkpoints. Normalization supplies zero defaults. */
  droneModelId?: string | null;
  droneRemainingSeconds?: number;
  dronePulseRemainingSeconds?: number;
  /** One persistent mission instance per equipped identity; switching never refills it. */
  scoutsV1?: Partial<Record<HuntScoutKindV1, HuntScoutStateV1>>;
  /** Second physical Wolf cannon. Primary retains its existing models entry. */
  casterSecondaryV2?: WeaponMechanismState;
}
export function createWeaponMechanicsState(): WeaponMechanicsState {
  return { version: 1, activeModelId: null, models: {}, shieldModelId: null, shieldRemainingSeconds: 0,
    stabilizerModelId: null, stabilizerRemainingSeconds: 0,
    droneModelId: null, droneRemainingSeconds: 0, dronePulseRemainingSeconds: 0 };
}

export function isWeaponMechanicsSnapshot(raw: unknown): raw is WeaponMechanicsState {
  if (!object(raw) || raw.version !== 1 || !object(raw.models) || Object.keys(raw.models).length > 32 ||
    (raw.activeModelId !== null && !safeId(raw.activeModelId)) ||
    (raw.shieldModelId !== null && !safeId(raw.shieldModelId)) ||
    (raw.stabilizerModelId !== null && !safeId(raw.stabilizerModelId)) ||
    finite(raw.shieldRemainingSeconds, -1) < 0 || finite(raw.shieldRemainingSeconds, 99) > 1.4 ||
    finite(raw.stabilizerRemainingSeconds, -1) < 0 || finite(raw.stabilizerRemainingSeconds, 99) > 8) return false;
  if (raw.scoutsV1 !== undefined && (!object(raw.scoutsV1) || Object.keys(raw.scoutsV1).length > 3 ||
    Object.entries(raw.scoutsV1).some(([kind, scout]) => !isHuntScoutKindV1(kind) ||
      !isHuntScoutSnapshotV1(scout) || scout.kind !== kind))) return false;
  if ([raw.droneModelId, raw.droneRemainingSeconds, raw.dronePulseRemainingSeconds].some(value => value !== undefined) &&
    ((raw.droneModelId !== null && !safeId(raw.droneModelId)) ||
      finite(raw.droneRemainingSeconds, -1) < 0 || finite(raw.droneRemainingSeconds, 99) > 6 ||
      finite(raw.dronePulseRemainingSeconds, -1) < 0 || finite(raw.dronePulseRemainingSeconds, 99) > 1.2)) return false;
  if (raw.casterSecondaryV2 !== undefined && (!object(raw.casterSecondaryV2) ||
    raw.casterSecondaryV2.modelId !== "wolf-plasma-caster-avpr" || raw.casterSecondaryV2.weaponId !== "plasma-caster")) return false;
  const mechanisms = [...Object.entries(raw.models), ...(raw.casterSecondaryV2 === undefined ? []
    : [["wolf-plasma-caster-avpr", raw.casterSecondaryV2]] as [string, unknown][])];
  for (const [key, state] of mechanisms) {
    if (!safeId(key) || !object(state) || state.modelId !== key || !WEAPON_IDS.has(state.weaponId as WeaponId) ||
      typeof state.overheated !== "boolean" || finite(state.heat, -1) < 0 || finite(state.heat, 101) > 100 ||
      !Number.isSafeInteger(state.magazineRemaining) || finite(state.magazineRemaining, -1) < 0 ||
      finite(state.magazineRemaining, 100) > 8 || finite(state.reloadRemainingSeconds, -1) < 0 ||
      finite(state.reloadRemainingSeconds, 99) > 3 || finite(state.deployment, -1) < 0 || finite(state.deployment, 2) > 1) return false;
    if (state.cooldownRemainingSecondsV2 !== undefined &&
      (finite(state.cooldownRemainingSecondsV2, -1) < 0 || finite(state.cooldownRemainingSecondsV2, 61) > 60)) return false;
    const profile = resolveWeaponModelGameplay(state.weaponId as WeaponId, key);
    if ((MODEL_TUNING[key] && MODEL_TUNING[key].weaponId !== state.weaponId) ||
      (state.magazineRemaining as number) > profile.magazineCapacity ||
      (state.reloadRemainingSeconds as number) > profile.reloadSeconds ||
      profile.heatPerUse === 0 && profile.magazineUsesReserve && ((state.heat as number) > 0 || state.overheated)) return false;
  }
  if ((raw.shieldRemainingSeconds as number) > 0 && (raw.shieldModelId === null ||
    (raw.models[raw.shieldModelId as string] as WeaponMechanismState | undefined)?.weaponId !== "wrist-shield")) return false;
  if ((raw.stabilizerRemainingSeconds as number) > 0 && (raw.stabilizerModelId === null ||
    (raw.models[raw.stabilizerModelId as string] as WeaponMechanismState | undefined)?.weaponId !== "articulated-arm")) return false;
  if (finite(raw.droneRemainingSeconds) > 0 && (raw.droneModelId === null ||
    (raw.models[raw.droneModelId as string] as WeaponMechanismState | undefined)?.weaponId !== "recon-drone")) return false;
  return (raw.activeModelId === null || Object.hasOwn(raw.models, raw.activeModelId)) &&
    (raw.shieldModelId === null || Object.hasOwn(raw.models, raw.shieldModelId)) &&
    (raw.stabilizerModelId === null || Object.hasOwn(raw.models, raw.stabilizerModelId)) &&
    (raw.droneModelId === undefined || raw.droneModelId === null || Object.hasOwn(raw.models, raw.droneModelId as string));
}

export function normalizeWeaponMechanics(raw: unknown): WeaponMechanicsState {
  if (!isWeaponMechanicsSnapshot(raw)) return createWeaponMechanicsState();
  return { ...raw, droneModelId: raw.droneModelId ?? null, droneRemainingSeconds: raw.droneRemainingSeconds ?? 0,
    dronePulseRemainingSeconds: raw.dronePulseRemainingSeconds ?? 0,
    ...(raw.casterSecondaryV2 ? { casterSecondaryV2: { ...raw.casterSecondaryV2 } } : {}),
    ...(raw.scoutsV1 ? { scoutsV1: Object.fromEntries(Object.entries(raw.scoutsV1)
      .map(([kind, scout]) => [kind, cloneHuntScoutV1(scout!)])) } : {}),
    models: Object.fromEntries(Object.entries(raw.models).map(([id, value]) => {
      const profile = resolveWeaponModelGameplay(value.weaponId, id);
      // Earlier checkpoints used heat for PHG portable casters. Preserve the hunt
      // and the empty magazine, but retire that superseded heat instead of rejecting the whole checkpoint.
      return [id, { ...value, ...(profile.magazineUsesReserve ? {} : { heat: 0, overheated: false }) }];
    })) };
}

/** Pausing cancels in-progress magazine swaps; ending the hunt also recalls temporary equipment. */
export function interruptWeaponMechanics(raw: unknown, endHunt = false): WeaponMechanicsState {
  const state = normalizeWeaponMechanics(raw);
  for (const model of Object.values(state.models)) model.reloadRemainingSeconds = 0;
  if (state.casterSecondaryV2) state.casterSecondaryV2.reloadRemainingSeconds = 0;
  if (endHunt) {
    state.shieldModelId = null; state.shieldRemainingSeconds = 0;
    state.stabilizerModelId = null; state.stabilizerRemainingSeconds = 0;
    state.droneModelId = null; state.droneRemainingSeconds = 0; state.dronePulseRemainingSeconds = 0;
  }
  return state;
}

function initialMechanism(profile: WeaponModelGameplay, totalAmmo: number): WeaponMechanismState {
  return { weaponId: profile.weaponId, modelId: profile.modelId, heat: 0, overheated: false,
    magazineRemaining: profile.magazineUsesReserve
      ? Math.min(profile.magazineCapacity, Math.floor(nonnegative(totalAmmo))) : profile.magazineCapacity,
    reloadRemainingSeconds: 0, deployment: 1 };
}

/** A slot change never clears stored heat, and explicitly interrupts a magazine swap. */
export function selectWeaponMechanism(raw: unknown, profile: WeaponModelGameplay, totalAmmo: number): WeaponMechanicsState {
  const state = normalizeWeaponMechanics(raw);
  if (state.activeModelId !== profile.modelId) {
    for (const model of Object.values(state.models)) model.reloadRemainingSeconds = 0;
    state.shieldRemainingSeconds = 0;
    state.shieldModelId = null;
  }
  if (!Object.hasOwn(state.models, profile.modelId)) state.models[profile.modelId] = initialMechanism(profile, totalAmmo);
  state.activeModelId = profile.modelId;
  return state;
}

export function tickWeaponMechanics(raw: unknown, deltaSeconds: number, totalAmmoByModel: Readonly<Record<string, number>> = {}): WeaponMechanicsState {
  const state = normalizeWeaponMechanics(raw), delta = nonnegative(deltaSeconds);
  if (delta <= 0) return state;
  for (const model of [...Object.values(state.models), ...(state.casterSecondaryV2 ? [state.casterSecondaryV2] : [])]) {
    const profile = resolveWeaponModelGameplay(model.weaponId, model.modelId);
    model.heat = stable(Math.max(0, model.heat - profile.coolingPerSecond * delta));
    if (model.cooldownRemainingSecondsV2 !== undefined)
      model.cooldownRemainingSecondsV2 = stable(Math.max(0, model.cooldownRemainingSecondsV2 - delta));
    if (model.heat <= 35) model.overheated = false;
    if (model.reloadRemainingSeconds > 0) {
      model.reloadRemainingSeconds = stable(Math.max(0, model.reloadRemainingSeconds - delta));
      if (model.reloadRemainingSeconds === 0) {
        model.magazineRemaining = profile.magazineUsesReserve
          ? Math.min(profile.magazineCapacity, Math.floor(nonnegative(totalAmmoByModel[model.modelId])))
          : profile.magazineCapacity;
      }
    }
    const deployed = state.activeModelId === model.modelId;
    model.deployment = stable(Math.max(0, Math.min(1, model.deployment + (deployed ? 1 : -1) * delta / Math.max(0.08, profile.deploySeconds))));
  }
  state.shieldRemainingSeconds = stable(Math.max(0, state.shieldRemainingSeconds - delta));
  state.stabilizerRemainingSeconds = stable(Math.max(0, state.stabilizerRemainingSeconds - delta));
  state.droneRemainingSeconds = stable(Math.max(0, (state.droneRemainingSeconds ?? 0) - delta));
  state.dronePulseRemainingSeconds = stable(Math.max(0, (state.dronePulseRemainingSeconds ?? 0) - delta));
  if (state.shieldRemainingSeconds === 0) state.shieldModelId = null;
  if (state.stabilizerRemainingSeconds === 0) state.stabilizerModelId = null;
  if (state.droneRemainingSeconds === 0) { state.droneModelId = null; state.dronePulseRemainingSeconds = 0; }
  return state;
}

export interface WeaponMechanismRequest {
  state: WeaponMechanicsState;
  accepted: boolean;
  reason: "ready" | "overheated" | "reloading" | "reload-started" | "empty" | "deploying" | "grounded-required";
}

export function weaponMechanismMessage(reason: WeaponMechanismRequest["reason"]): string {
  return reason === "overheated" ? "Arme en surchauffe : attends la ventilation."
    : reason === "grounded-required" ? "Le gantelet sonique exige un appui au sol."
    : reason === "reload-started" ? "Rechargement engagé. Changer d’arme l’interrompt."
      : reason === "reloading" ? "Rechargement en cours."
        : reason === "deploying" ? "Arme en cours de déploiement." : "Munitions épuisées.";
}
export function weaponMeleeDeploymentSeconds(raw: unknown, profile: WeaponModelGameplay): number {
  const model = normalizeWeaponMechanics(raw).models[profile.modelId];
  return stable(profile.deploySeconds * (1 - (model?.deployment ?? 1)));
}
/** Called only after target-independent costs/cooldowns have passed; it never creates ammunition. */
export function requestWeaponMechanismFire(raw: unknown, profile: WeaponModelGameplay, totalAmmo: number, chargeRatio = 0,
  deployDuringMeleeStartup = false, context: { grounded?: boolean } = {}): WeaponMechanismRequest {
  if (profile.requiresGrounded && context.grounded === false) {
    return { state: normalizeWeaponMechanics(raw), accepted: false, reason: "grounded-required" };
  }
  const state = selectWeaponMechanism(raw, profile, totalAmmo);
  const model = state.models[profile.modelId];
  if (!deployDuringMeleeStartup && profile.deploySeconds > 0 && model.deployment < 1) return { state, accepted: false, reason: "deploying" };
  if (model.reloadRemainingSeconds > 0) return { state, accepted: false, reason: "reloading" };
  if (profile.magazineCapacity > 0) {
    if (profile.magazineUsesReserve) {
      if (totalAmmo <= 0) return { state, accepted: false, reason: "empty" };
      model.magazineRemaining = Math.min(model.magazineRemaining, Math.floor(nonnegative(totalAmmo)));
    }
    if (model.magazineRemaining <= 0) {
      model.reloadRemainingSeconds = profile.reloadSeconds;
      return { state, accepted: false, reason: "reload-started" };
    }
  }
  const heat = profile.heatPerUse * (1 + Math.max(0, Math.min(1, finite(chargeRatio))) * 0.85);
  if (model.overheated || model.heat + heat > 100) {
    model.overheated = true;
    return { state, accepted: false, reason: "overheated" };
  }
  model.heat = stable(model.heat + heat);
  if (model.heat >= 100) model.overheated = true;
  if (profile.magazineCapacity > 0) model.magazineRemaining -= 1;
  return { state, accepted: true, reason: "ready" };
}

/** Reuse the real model's acceptance rules with a separately owned mechanism.
 * No fabricated model identity and no modification of the primary's heat. */
export function requestCasterSecondaryFireV2(raw: unknown, profile: WeaponModelGameplay, totalAmmo: number,
  chargeRatio = 0): WeaponMechanismRequest {
  const base = normalizeWeaponMechanics(raw);
  if (profile.weaponId !== "plasma-caster" || profile.modelId !== "wolf-plasma-caster-avpr")
    return { state: base, accepted: false, reason: "empty" };
  const isolated = normalizeWeaponMechanics(base);
  isolated.models[profile.modelId] = base.casterSecondaryV2 ? { ...base.casterSecondaryV2 } : initialMechanism(profile, totalAmmo);
  const result = requestWeaponMechanismFire(isolated, profile, totalAmmo, chargeRatio);
  return { ...result, state: { ...base, casterSecondaryV2: { ...result.state.models[profile.modelId] } } };
}

/** Entering the paired weapon must respect recovery left by another weapon.
 * This is a gate on existing mechanisms, never a heat reset or a new shot. */
export function deferCasterPairRecoveryV2(raw: unknown, seconds: number): WeaponMechanicsState {
  const profile = resolveWeaponModelGameplay("plasma-caster", "wolf-plasma-caster-avpr");
  const state = selectWeaponMechanism(raw, profile, -1);
  state.casterSecondaryV2 ??= initialMechanism(profile, -1);
  const remaining = Math.min(60, nonnegative(seconds));
  for (const model of [state.models[profile.modelId], state.casterSecondaryV2])
    model.cooldownRemainingSecondsV2 = Math.max(model.cooldownRemainingSecondsV2 ?? 0, remaining);
  return state;
}

export function weaponModelImpactControl(weaponId: WeaponId, modelId?: string | null) {
  const profile = resolveWeaponModelGameplay(weaponId, modelId);
  return { restrainSeconds: profile.restrainSeconds, pullSpeedPx: profile.pullSpeedPx, pushSpeedPx: profile.pushSpeedPx };
}

/** Shared simulation/render anchor, including the first and last 0.4 seconds of deployment. */
export function weaponReconDronePose(player: { x: number; y: number; width: number; height: number; facing: -1 | 1 },
  remainingSeconds: number): { x: number; y: number; deployment: number } {
  const remaining = Math.min(6, nonnegative(remainingSeconds));
  const deployment = Math.max(0, Math.min(1, (6 - remaining) / 0.4, remaining / 0.4));
  return { x: player.x + player.width / 2 + player.facing * 68 * deployment,
    y: player.y + player.height * 0.24 - (46 + player.height * 0.24) * deployment, deployment };
}

/** Front-facing cone selection; the caller checks actual world geometry before applying an event. */
export function weaponSonicConeContains(origin: { x: number; y: number }, target: { x: number; y: number },
  angle: number, range: number, halfAngle = Math.PI / 5): boolean {
  if (![origin.x, origin.y, target.x, target.y, angle, range, halfAngle].every(Number.isFinite) || range < 0) return false;
  const dx = target.x - origin.x, dy = target.y - origin.y;
  const error = Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle));
  return Math.hypot(dx, dy) <= range && Math.abs(error) <= halfAngle;
}

export function resolveWeaponShieldBlock(raw: unknown, incomingDamage: number, energy: number,
  playerX: number, facing: -1 | 1, incomingX: number): {
    state: WeaponMechanicsState; damage: number; energy: number; blocked: boolean; overloaded: boolean;
  } {
  const state = normalizeWeaponMechanics(raw);
  const damage = nonnegative(incomingDamage), reserve = nonnegative(energy);
  if (!state.shieldModelId || state.shieldRemainingSeconds <= 0 || !Number.isFinite(incomingX) ||
    (incomingX - playerX) * facing < 0) return { state, damage, energy: reserve, blocked: false, overloaded: false };
  const wanted = damage * 0.9, absorbed = Math.min(wanted, reserve / 0.4);
  const nextEnergy = stable(Math.max(0, reserve - absorbed * 0.4));
  const overloaded = absorbed < wanted || nextEnergy <= 0;
  if (overloaded) { state.shieldModelId = null; state.shieldRemainingSeconds = 0; }
  return { state, damage: stable(damage - absorbed), energy: nextEnergy, blocked: absorbed > 0, overloaded };
}

# Arsenal PHG, pièges mimicry et reprise des vocalisations — V275

Audit du 9 décembre 2026. Base du chantier : branche publiée de la PR #291,
commit `290284a`. Le périmètre est l'arsenal **Predator** de *Predator: Hunting
Grounds*, avec les ajouts jusqu'à l'épée de Father en 2026. Les armes de la
Fireteam ne sont pas incluses dans cet inventaire.

## Ce que l'audit a trouvé

Le catalogue contenait déjà beaucoup de modèles PHG. Leur présence ne
garantissait pas le comportement attendu : le canon plasma portatif et l'Œil de
Râ utilisaient le tir chargé générique, le Trident ne pouvait pas être lancé,
les doubles épées conservaient le secondaire générique et le gantelet sonique
n'exigeait pas d'appui au sol.

Le lot distingue les références officielles, les règles de **La Longue Chasse**,
le raccord au jeu, et la validation artistique. Aucune valeur numérique ci-dessous
ne constitue une donnée canonique ni une mesure extraite de PHG.

## Inventaire de comparaison

| Arme PHG | Identité du jeu | Contrat mécanique |
| --- | --- | --- |
| Wrist Blades | famille `wristblades` | Lames, déploiement, mêlée, riposte. |
| Plasma Caster | famille `plasma-caster` | Tir d'épaule, charge, verrouillage, chaleur. |
| Combistick | `city-combistick`, variantes de la famille | Mêlée, lancer consommant l'arme, récupération et lames de secours. |
| Smart Disc | `smart-disc-phg`, `city-smart-disc` | Guidage, rappel, contact limité par cible, récupération physique de sécurité. |
| Yautja Bow | `yautja-bow-phg` | Tension, tir et récupération des flèches. |
| Net Gun | équipement `netgun`, modèle `net-gun-phg` | V275 : vrai filet lancé, collision avant capture, une cible, résistance Apex et immobilisation visible. |
| Hand Held Plasma Caster | `handheld-plasma-caster-phg` | V275 : tir immédiat, chargeur énergétique, courbe de projectile. |
| Elder Sword | `elder-sword-phg` | V275 : séquence distincte de l'épée d'ancien, sans plasma ni saignement. |
| War Club | `war-club-phg` | V275 : fin de combo lourde et brise-garde. |
| Alpha Sickle | `alpha-sickle-phg` | V275 : trois coupes de faucille, sans traction automatique. |
| Katana | `samurai-katana-phg` | Déploiement et saignement déjà raccordés ; rester distinct du modèle NECA. |
| Battle Axe | `viking-battle-axe-phg` | V275 : deux coups légers puis fin de chaîne ; secondaire vertical lent. |
| Norse Hammer | `valkyrie-norse-hammer-phg` | V275 : dernier impact engagé et frappe lourde avec recul. |
| Hook | `exiled-hook-war-club-phg` | Variante du War Club ; séquence LLH de deux coups et coup lourd séparé. |
| Crossbolt Gun | `feral-crossbolt-gun-phg` | V275 : guidage borné vers une visée perceptible, pénétration, munitions limitées. |
| Trident | `gladiator-trident-phg` | V275 : une arme portée, mêlée ou lancer, récupération, lames de secours. |
| Eye of Ra | `anubis-eye-of-ra-phg` | V275 : tir immédiat plus rapide et moins courbe, cadence plus lente, chargeur réduit. |
| Dual Swords | `exalted-dual-swords-phg` | V275 : coupes multiples, secondaire croisé avec fente, brise-garde et longue récupération. |
| Shock Gauntlet | `jotun-shock-gauntlet-phg` | Cône, interruption, recul ; V275 : refus en l'air avant coût ou mutation. |
| Yautja Sword | `father-yautja-sword-phg` | Chauffe de l'arme ; V275 : brûlure sur contact de lame, indépendante du saignement. |

Identités nouvelles dans V275 : Elder Sword, Alpha Sickle, Crossbolt PHG,
Chain Whip d'Oni et Wrist Launcher. Une identité enregistrée dans le profil
mécanique doit aussi exister dans le catalogue sélectionnable et posséder son
visuel raccordé avant d'être annoncée comme disponible en chasse.

| Équipement | Contrat à contrôler |
| --- | --- |
| Audio Decoy | Appât sonore localisé ; capture mimicry choisie avant déploiement. |
| Bear Trap | Lancer, armement, capture, libération, destruction ; le piège détruit ne se déclenche plus. |
| Motion Detector | Appareil posé, détection locale et relevé temporaire. |
| Wrist Launcher — `city-wrist-launcher-phg` | Projectile thermique, réserve finie, impact et brûlure. |
| Healing Kit | Soins, animation, interruption et stock limité. |
| Drone — `witch-scout-drone-phg` | Appareil jetable camouflé, impulsions et positions observées temporaires. |
| Shield — `feral-wrist-shield` | Absorption frontale contre énergie, surcharge et repli. |
| Chain Whip — `oni-chain-whip-phg` | Saisie à distance d'une cible, attraction et étourdissement. |

Le classement ci-dessus est fonctionnel. Les textes officiels appellent le
fouet-chaîne tantôt « gear », tantôt « weapon » ; la table ne certifie pas les
emplacements du loadout PHG.

### Variantes et éléments à ne pas confondre

- **City Hunter Combistick** et **Feral Spear** restent des variantes du Combistick.
- **Cleopatra Ancient Disc** est une variante visuelle du Smart Disc.
- **Hook** est annoncé comme skin War Club dans le patch 2.28. Les différences de
  timing de cette adaptation sont celles de LLH ; le texte officiel ne suffit
  pas à en déduire les frames de PHG.
- **Eye of Ra** est une variante du canon portatif avec des différences
  mécaniques explicitement décrites par IllFonic.
- `feral-spear-gun-neca` garde son profil historique. Le guidage PHG appartient
  à `feral-crossbolt-gun-phg`, sans déduire une mécanique de trois commandes
  indépendantes à partir des trois canaux visibles de la figurine.
- Le fouet de **Wolf** conserve son identité AVPR et sa mêlée ; celui d'**Oni**
  possède une action de saisie à distance distincte.
- Le drone **Witch** n'est pas renommé drone Falconer. Les deux contrats existent
  séparément dans `huntScoutV1.ts`.

## Réglages et contrats de V275

`weaponModelGameplay.ts` expose une seule résolution pour la simulation et les
indications de commandes :

- `weaponModelChargeRatio` supprime la fausse charge maintenue des deux canons
  portatifs PHG. Le canon d'épaule et les autres armes conservent leur charge.
- Canon portatif : six tirs avant réarmement de 1,4 s ; Œil de Râ : trois tirs
  avant 1,65 s. Les tirs continuent de payer leur coût énergétique. Il ne s'agit
  pas d'une réserve de munitions cinétiques créée par le rechargement.
- Changer d'arme ou interrompre le geste annule le rechargement en cours et
  conserve le contenu du chargeur. Le temps de pause n'avance aucun compteur.
- Les anciens checkpoints Eye of Ra/portatif à chaleur sont acceptés : cette
  ancienne chaleur est retirée, sans remplir gratuitement un chargeur vide.
- `weaponModelAmmunitionCapacity` fixe un Trident et dix projectiles de Wrist
  Launcher. Cette capacité sert à l'initialisation, aux limites de sauvegarde
  `weaponAmmoLimitsV275` et à `maximumAmmo` sur le projectile récupérable. Une
  sauvegarde ne peut contenir deux Tridents ni simultanément une copie portée
  et la même copie lancée. Le retry rembourse puis retire les projectiles ; la
  reprise conserve leur position et ne rembourse pas.
- `weaponModelMeleeWeaponFor` rend les lames disponibles quand le Trident est
  lancé ; les autres armes d'hast ne deviennent pas lançables.
- `stepWeaponModelProjectileV275` fournit gravité et guidage. Il ne sélectionne
  aucune cible : l'appelant doit fournir un point qu'il peut réellement viser,
  vérifier les obstacles puis conserver les collisions ordinaires du projectile.
  Le raccord exige une visée active, le biomask et une trajectoire de visée
  dégagée ; il ne transfère aucun guidage au fusil de la figurine Feral.
- `requestWeaponMechanismFire(..., false, { grounded })` refuse le gantelet
  Jotun sans appui au sol, avant changement de modèle, chaleur ou consommation.
- `huntMeleeComboLengthV275` donne le vrai nombre de coups pour l'affichage.
  `huntMeleeLungeVelocityV275` renvoie une vitesse signée pendant les frames
  actives du secondaire Exalted. Elle passe par le solveur de collision du joueur.

La brûlure utilise `phgWeaponBurnV275.ts`. Elle est propriétaire de la victime,
séparée des plaies du katana, sérialisable et bornée. Une nouvelle application
renouvelle la durée sans retarder la prochaine impulsion. Une projection de corps
n'applique pas le tranchant plasma de Father. La brûlure suit la tête frappée de
l'Hydre, disparaît avec cette tête ou sa victime et ne progresse pas en pause.
Le helper accepte également une extinction explicite ; aucun nouveau milieu
extincteur n'est inventé par ce lot.

Le Net Gun utilise désormais un projectile de gadget (`weaponId: null`), sans
créer une seconde réserve d'arme ni un piège téléporté à la cible. Une activation
valide dépense une charge, puis le filet traverse la scène à 860 px/s. Le premier
corps touché est immobilisé sans dégât d'impact ; une couverture, un mur ou le sol
intercepte le tir. La durée tient compte des résistances existantes et de la
vitesse de la cible. Une cible Apex résiste davantage. La capture interrompt les
télégraphes ; les attaques nouvelles restent bloquées pendant l'entrave, tandis
que les effets environnementaux déjà engagés conservent leur traitement existant.
Le maillage en vol puis sur la victime, le projectile et le temps de capture
survivent à une reprise. La distance parcourue reste bornée même avec un grand
pas de simulation ; un tir manqué ne crée aucune capture distante.

Le Trident utilise le même balayage de collision et la même chute récupérable
que les armes déjà lancées. Le secondaire Exalted traverse le solveur ordinaire
du joueur et ne franchit pas les murs. Un projectile qui détruit un dispositif
est arrêté au premier contact avant un acteur ou une couverture plus éloignée ;
les objets récupérables restent récupérables au point d'impact.

Oni est enregistré comme boîtier de poignet. Sa pose, la convergence de sa visée
et son origine de tir utilisent le muzzle et la transformation de l'avant-bras
réellement dessinés. Le boîtier ne vole jamais : la ligne de chaîne est un effet
de simulation, sans fausse pièce photographique ajoutée au sprite généré.

## Pièges mimicry : référence et adaptation

Le patch 2.11 confirme que le leurre PHG émet notamment des sons de soins et de
repas du Predator. Le choix préalable d'une capture vocale précise, sa copie dans
le dispositif et un mode de lecture au déclenchement sont des **extensions
demandées pour La Longue Chasse**.

Pour le leurre placé sur un cadavre, la référence est **Cuchillo** (Danny Trejo)
dans *Predators*. Dans l'entretien du 30 juillet 2010, la sound designer Paula
Fairfield décrit l'appel à l'aide utilisé pour attirer les autres personnages,
puis les clics Predator associés au piège. Cette source ne nomme pas un modèle
de gadget programmable équivalent à celui de PHG.

Le son doit provenir du dispositif ou du corps, avec portée et obstruction. Une
voix enregistrée ne donne pas une signature thermique vivante à son émetteur. Le
piège conserve la capture choisie au lancement même si le joueur sélectionne
ensuite une autre capture. Une destruction pendant le déploiement annule les
déclenchements à venir.

## Vérification enregistrée

Commandes exécutées pour les modules d'armes :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/weapon-model-gameplay.test.mjs tests/hunt-melee-combat.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/phg-arsenal-v275.test.mjs
```

Résultat de la passe modules : **46 tests réussis** (37 contrôles existants et
9 scénarios V275). Ils vérifient les ressources, états persistants, temps de
simulation, différences de profils, contrôle aérien, guidage, fin de combo et
brûlure. Ils ne constituent pas une revue artistique, une mesure de performance,
un parcours navigateur ni une certification de fidélité 1:1.

La recette native `tests/phg-arsenal-native-v275.test.mjs` exécute les vraies
fonctions privées de `HuntCanvas.tsx` dans un bundle de test, avec le catalogue
installé et les ennemis issus de la fabrique de mission : **13 scénarios réussis**.
Elle couvre les deux chargeurs portatifs, le Trident et ses checkpoints, la
restriction sol de Jotun, la fente d'Exalted contre un mur, Father et ses
brûlures, Crossbolt contre l'ancien fusil Feral, la saisie d'Oni contre Wolf,
le Wrist Launcher et les contacts Alpha/Elder. Parmi ces treize scénarios, quatre
vérifient le Net Gun : activation et coût réels, une cible au maximum, mur et
sol, portée des tirs manqués, rendu Canvas du filet, reprise en vol et après
capture, pause, snapshots invalides et neutralisation des attaques Apex.

Les tests natifs existants de collisions et réactions ont également réussi :
**16 scénarios**, dont les contacts de 28 modèles de mêlée et les tirs de 24
modèles contre couverture et mur. Les tests de reprise des armes et de
récupération contrôlent les anciens chemins ; les harness AST ont seulement
été raccordés aux nouvelles dépendances ou aux capacités du loadout de fixture.
La dernière passe consolidée des neuf suites d'armes a réussi **117 tests sur
117, sans échec ni test ignoré**, en 24,7 s :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/phg-arsenal-v275.test.mjs tests/phg-arsenal-native-v275.test.mjs \
  tests/weapon-model-gameplay.test.mjs tests/hunt-melee-combat.test.mjs \
  tests/weapon-model-checkpoint.test.mjs tests/weapon-model-recovery-physics.test.mjs \
  tests/weapon-model-world-collision.test.mjs tests/weapon-model-reaction-physics.test.mjs \
  tests/produced-arsenal-hunt-runtime.test.mjs
```

Une passe distincte a également validé **24 tests de visée native et 5 tests de
poignet**. Le nouveau contrôle Oni mesure le point de tir contre la matrice
réellement utilisée par Canvas, pour deux orientations et trois angles. Les
contrôles historiques incluent 1 152 placements de canons et 320 trajectoires
après changement de visée. Cela vérifie transformations et raccords physiques,
pas la fidélité artistique. Les cinq nouvelles images restent marquées
`generated-unvalidated` et `not-certified-1-to-1`.

Les résultats globaux du navigateur, du catalogue, des pièges sonores et des
vocalisations sont enregistrés avec le lot principal.

## Sources primaires consultées

1. [IllFonic — armes et technologie du Predator](https://predator.illfonic.com/the-predator/).
2. [IllFonic — pièges, détecteurs et mimicry](https://predator.illfonic.com/about/).
3. [Patch 2.11 — sons du leurre](https://forum.predator.illfonic.com/t/patch-notes-2-11/17309).
4. [Patch 1.16 — City Hunter, Wrist Launcher et variantes](https://forum.predator.illfonic.com/t/patch-1-16/12536).
5. [Patch 2.0 Part I — pièges destructibles](https://forum.predator.illfonic.com/t/patch-2-0-part-i/13475).
6. [Patch 2.20 — pièges détruits pendant le déploiement](https://forum.predator.illfonic.com/t/patch-notes-2-20-hotfix/21626).
7. [Patch 2.36 — canon plasma portatif](https://forum.predator.illfonic.com/t/patch-notes-2-36/26716).
8. [Samurai et Katana — texte IllFonic sur PlayStation Blog](https://blog.playstation.com/2020/06/30/the-samurai-predator-arrives-in-predator-hunting-grounds/).
9. [Battle Axe — combo et secondaire](https://blog.playstation.com/2020/10/27/october-free-update-and-new-paid-dlc-arrive-in-predator-hunting-grounds/).
10. [Norse Hammer — secondaire lourd](https://blog.playstation.com/2021/02/16/new-year-new-mode-new-content-for-predator-hunting-grounds/).
11. [Patch 2.28 — Hook explicitement classé skin War Club](https://forum.predator.illfonic.com/t/patch-notes-2-28/24642).
12. [Patch 3.1.0 — Crossbolt, Shield et Feral Spear](https://forum.predator.illfonic.com/t/patch-notes-3-1-0/34699).
13. [Gladiator — Trident](https://forum.predator.illfonic.com/t/gladiator-predator-is-here/34743).
14. [Patch 3.2.0 — Eye of Ra](https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078).
15. [Exalted — Dual Swords et attaque secondaire](https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265).
16. [Witch — Drone](https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352).
17. [Oni — Chain Whip et état stunned](https://forum.predator.illfonic.com/t/oni-predator-is-here/36985).
18. [Jotun — Shock Gauntlet, 20 janvier 2026](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412).
19. [Father — Yautja Sword et restriction aérienne du gantelet, 28 avril 2026](https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649).
20. [Actualités officielles Steam — Yautja Sword disponible le 28 juillet 2026](https://steamcommunity.com/app/1556200/allnews/).
21. [Paula Fairfield et Carla Murray — son de Predators](https://designingsound.org/2010/07/30/predators-exclusive-interview-with-paula-fairfield-carla-murray/).

Les listes du forum affichent la date de dernière activité, pas toujours celle
du premier message. Les suggestions de joueurs intitulées « Thought Experiment:
Patch Notes 2.39 Remaster » ne sont pas des patchs officiels : leurs mines laser,
mines plasma et pièges soniques ne prouvent aucun ajout à l'arsenal de PHG.

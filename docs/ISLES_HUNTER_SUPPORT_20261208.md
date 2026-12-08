# The Isles — partenaires et techniques de chasse

## Portée

Le module [`islesHunterSupportV268.ts`](../app/game/isles/islesHunterSupportV268.ts)
adapte les partenaires et techniques du Hunt au plan horizontal métrique de
The Isles. Il contient un comportement exécuté : ordres, déplacements, marquage,
rabattage, morsures, défense des partenaires, dommages, soins et démarrage des
techniques du moteur commun. Il ne contient aucun catalogue de compagnons
accordés par défaut ni nouveau déblocage de carrière.

Les règles sources sont celles de
[`huntingHoundsV147.ts`](../app/game/systems/huntingHoundsV147.ts),
[`houndKennelV147.ts`](../app/game/systems/houndKennelV147.ts),
[`planetInsertion.ts`](../app/game/systems/planetInsertion.ts),
[`companionResidence.ts`](../app/game/systems/companionResidence.ts),
[`huntInsertion.ts`](../app/game/systems/huntInsertion.ts) et
[`huntMeleeCombat.ts`](../app/game/systems/huntMeleeCombat.ts).
Le facteur de conversion est celui de l'arsenal Isles : **40 pixels Hunt pour
un mètre**. Cette conversion et le comportement de terrain sont des adaptations
du jeu, pas des dimensions canoniques de la franchise.

## Possessions et admissions

`createIslesHunterSupportSnapshotV268(save, { shipId })` copie les éléments
admissibles depuis la campagne réellement chargée. Il ne lit aucun stockage et
ne modifie pas la sauvegarde. Le propriétaire du mode fournit la coque réellement
sélectionnée après contrôle du sidecar de progression.

- Le chien doit être celui déjà sélectionné au chenil, connu, vivant et apte.
  Une date de décès garde son autorité même si une condition a été altérée.
  Un chien résident exige aussi l'admission sur cette coque par les règles du
  chenil et de la résidence. Sans coque prouvée, ces chiens résidents sont exclus.
- Le registre d'expédition doit appartenir à la campagne. Chaque partenaire doit
  être prêt, affecté à cette coque et accepté par `expeditionBoardingIssue`.
  Les membres issus du clan gardent leurs conditions d'accord et d'alcôve.
  Un simple identifiant ajouté au registre ne remplace pas ces preuves.
- La session admet au maximum deux partenaires. `companionIds` permet une
  sélection explicite, y compris une liste vide ; à défaut, les deux premiers
  partenaires admissibles du registre rejoignent la session. Une identité absente
  du snapshot est refusée.
- Apparence, équipement, nom, identité du chien et peinture éventuelle restent
  ceux des sources existantes. L'inventaire d'armes débloquées et le chargement
  équipé sont copiés pour contrôler les requêtes de techniques.

## Comportement des partenaires

| Système | Comportement exécuté | Condition conservée |
| --- | --- | --- |
| Revenir | Le chien rejoint physiquement le joueur. | Disponible au lien 0, sauf mort. |
| Pister | Suit la trace et marque une cible pendant 6 secondes. | Lien 25 ; signature de pisteur plus longue selon le moteur commun. |
| Rabattre | Rejoint le flanc et émet un déplacement réel vers le joueur. | Lien 50 ; destination praticable et dégagée. |
| Attaquer | Morsures de 12 points, cadence native de 0,9 s. | Lien 75, cible au sol, à portée et hors boss. |
| Signature | Emploie le rôle réel du chien : pisteur, rabatteur ou gardien. | Lien 100 et aptitude identifiée ; charge du gardien : une morsure de 20 points. |
| Suivre | Les chasseurs suivent la formation sans se téléporter. | Partenaire actif, relief et passage autorisés. |
| Tenir | Le partenaire garde sa position et peut se défendre à proximité. | Aucun engagement contre une proie paisible. |
| Aider | Une charge de médicomp stabilise un partenaire, y compris à terre. | Joueur au sol, à portée, passage dégagé et charge réelle disponible. |

Les chasseurs n'attaquent que des menaces vivantes **effectivement observées**.
Le simple voisinage d'une proie ou une ancienne alerte ne vaut pas autorisation
d'engagement. Les boss restent exclus du soutien offensif des partenaires et des
morsures/rabattages du chien ; le pistage reste possible.

Les points d'appui viennent de `groundAt`. `null` refuse l'eau non praticable,
une sortie de carte ou un appui interdit. `clear` consulte les vraies obstructions.
Une variation de sol supérieure à 0,75 m bloque la courte marche des partenaires.
Un obstacle laisse le partenaire en place ; aucun rattrapage instantané vers le
joueur ne masque une impasse. Cet adaptateur n'ajoute pas de navigation complète
autour d'un obstacle, d'escalade ou de nage aux compagnons.

Les morsures sont retournées au moteur de combat propriétaire. Il appelle ensuite
`resolveIslesSupportHitV268` avec l'état réel de la proie après l'impact : les
représailles natives ne frappent le chien que si la proie survit. Les dommages
directs utilisent `damageIslesHunterSupportV268`. Une blessure du chien annule son
attaque et le ramène ; sa mort interdit tout nouvel ordre dans cette session.
Les chasseurs conservent les règles natives d'invulnérabilité et de mise à terre.
Pendant la mort puis la reprise du joueur, le groupe est suspendu : déplacements,
ordres, attaques et dommages adverses contre les partenaires restent gelés. Ce
cycle conserve l'interruption du Hunt et évite un combat allié autonome pendant
que le joueur ne peut agir. Il est distinct d'un trajet en véhicule avec un
joueur vivant : les compagnons et leurs blessures continuent d'évoluer, tandis
que les commandes de chasse du conducteur sont bloquées.

## Attaques adverses contre les partenaires

L'audit du raccord initial a relevé qu'un partenaire pouvait attaquer sans être
une cible des adversaires. Le raccord final expose les partenaires actifs aux
**attaques existantes** des modes libre, inversé et monde. Le helper commun
`visibleIslesCompanionTargetV268` transpose `visibleHuntCompanionTarget` du Hunt :
partenaire vivant, dans un rayon de 460/40 m, plus proche que le joueur visible,
devant l'adversaire sauf à moins de 145/40 m, et avec une ligne de vue dégagée.
Le hound reste soumis à sa représaille de morsure native ; il n'est pas ajouté
au registre des escortes humanoïdes.

Dans `islesFreeHuntV1.ts` et `islesReverseHuntV1.ts`, les champs optionnels
`supportTargetsV268` et `damageSupportV268` raccordent cette sélection à la vraie
santé du partenaire. Un tir, son jet de précision et son cooldown ne sont exécutés
qu'une fois, pour le joueur **ou** le partenaire choisi. Le pistolet d'un humain
à terre, les morsures et les pièges inversés suivent le même principe. Une
morsure conserve sa portée et refuse un partenaire hors de sa hauteur de contact.
Un piège se désarme après son déclenchement et ne révèle pas le joueur lorsqu'un
partenaire l'a déclenché. Le duel garde le joueur comme adversaire exclusif.

Voir seulement un partenaire ne remplit ni `lastSawAt` du joueur en chasse libre,
ni son marquage/sa position partagée en chasse inversée. Les rapports d'alerte
utilisent la position réellement observée. La mise à terre passe par
`damageIslesHunterSupportV268`, puis par `hurtHuntCompanion` ; l'ordre Aider emploie
donc un véritable état blessé, une charge de médicomp réelle et l'invulnérabilité
native après soin.

Les personnes et la faune du mode monde utilisent le même sélecteur. Leurs
événements de tir/morsure indiquent la cible partenaire et le mode applique les
dommages une seule fois à cette cible. Leur preuve relève de la suite
et de la recette intégrées The Isles ; la suite ciblée ci-dessous couvre les cycles
réels libre et inversé.

## Techniques

Le Hunt ne dispose pas d'un registre de compétences de carrière à débloquer pour
ces gestes. Les cinq techniques reprises sont : **attaque lourde, frappe aérienne,
brise-garde, projection et exécution**. Leurs conditions proviennent de
`requestHuntMeleeTechniqueAttack` : appui, cible, portée, télégraphe ou seuil de
santé de 20 % suivant le geste. Une projection/exécution sur boss reste refusée.

`requestIslesHunterTechniqueV268` vérifie l'arme effectivement équipée et
débloquée, résout l'arme de mêlée via `hunterMeleeWeaponFor`, reprend ses
améliorations et l'armure puis dépense le coût d'endurance natif une seule fois.
La requête écrit dans **`equipment.melee`**, déjà piloté par
`stepIslesEquipmentV268`. Ce dernier garde la responsabilité du démarrage, de la
fenêtre active, des cibles touchées, des obstructions et des impacts ; aucun
deuxième compteur de frappe n'est ajouté.

## Réactions physiques

Les helpers de projection exposent un état transitoire par cible dans une `Map` :

```ts
const reactions = createIslesHunterReactionsV268();
applyIslesHunterReactionV268(reactions, attacker, target, {
  knockbackSpeed,          // m/s
  verticalKnockbackSpeed,  // m/s, positif vers le haut
  hitStunSeconds,
  breaksGuard,
});
const frames = stepIslesHunterReactionsV268(reactions, {
  dt, targets, groundAt, clear, paused,
});
```

Le propriétaire applique les `x/z` retournés aux NPC, utilise `offsetY` dans les
vues **et** les cibles de collision, et raccorde `hitStunSeconds` à leur
immobilisation. Les positions réelles des NPC restent l'autorité horizontale à
la frame suivante. Le propriétaire du combat garde la santé, la mort, l'honneur,
l'annulation de garde et les conséquences de la frappe.

La réponse verticale réutilise `stepHuntMeleeVerticalReaction` dans ses unités
d'origine. L'amortissement horizontal est celui du Hunt, `exp(-8,5 × dt)`.
Le helper applique le facteur boss natif **0,48** : l'appelant ne doit pas
l'appliquer une seconde fois. Des sous-pas d'au plus 1/120 s contrôlent les
obstacles, le plafond et le sol. La réception revient exactement à son appui ;
les cibles mortes ou absentes sont retirées. La pause fige entièrement les
impulsions et les horloges.

## Limites de persistance et validation

Cet état est celui d'une session The Isles. Aucun recrutement, soin de campagne,
gain de lien, récompense, droit de carrière ou reçu d'extraction n'est écrit par
l'adaptateur. Les blessures et décès de cette session ne sont pas déclarés comme
une nouvelle mort permanente de campagne. Une nouvelle session repart du
snapshot réel de campagne. Les commandes et impulsions ne sont pas sérialisées
comme des entrées à rejouer.

La suite [`isles-hunter-support-v268.test.mjs`](../tests/isles-hunter-support-v268.test.mjs)
exécute les modules de production :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/isles-hunter-support-v268.test.mjs
```

**25 tests passent.** Ils couvrent les admissions et refus réels, la copie sans
mutation de campagne, les seuils de lien, le marquage et son expiration, la
morsure/signature, le rabattage, les représailles après impact, les blessures,
la mort de session, les obstacles, la furtivité du soutien, les soins, la pause,
les cinq techniques à travers le vrai contrôleur d'équipement, ainsi que la
projection physique, son retour au sol, son facteur boss et ses collisions.
Le premier passage a relevé une comparaison flottante trop stricte dans le test
de soin (55 contre 55,00000000000001), corrigée par une tolérance numérique.

La suite [`isles-companion-threats-v268.test.mjs`](../tests/isles-companion-threats-v268.test.mjs)
ajoute **14 tests** du vrai cycle AI libre/inversé. Elle vérifie la destination
unique d'un tir, sa cadence et ses dégâts natifs, la priorité du joueur plus
proche, l'exclusion des partenaires à terre, les obstacles, la portée, la
visibilité distincte du joueur, la mise à terre réelle, le pistolet, les morsures,
le piège unique et le duel. Les **38 tests historiques** de ces deux modes passent
également, avec leurs règles et générateurs de production.

```bash
node --test tests/isles-companion-threats-v268.test.mjs
node --test tests/isles-reverse-hunt-v1.test.mjs tests/isles-free-hunt-v1.test.mjs
```

Les contrôles TypeScript stricts ciblés passent pour le module de soutien et pour
les deux modes AI. Le premier montage du nouveau test AI manquait le repère
`site:epreuve` dans sa petite carte : ce défaut de fixture a été corrigé avant le
passage final. La tentative de consultation du guide `game-ai` épinglé a échoué
via GitHub et son URL raw ; la règle de sélection retenue a été relue directement
dans le Hunt, avec les contraintes du `GAMEDEV_AGENT_GUIDE.md` local.

La revue ciblée du mode a également vérifié le contexte de coque propriétaire
en lecture seule, l'absence de doublon d'impact, les callbacks d'ordres, la
suspension audio/entrées et le nettoyage du moteur. Elle a corrigé deux autres
raccords : les commandes en attente sont vidées pendant mort, trophée ou
transport ; le hound reçoit aussi les sujets morts afin de constater réellement
la fin de son attaque. La preuve du HUD, du rendu natif, des clics et des cycles
de vie dans le navigateur reste distincte des tests de modules et appartient à
la revue intégrée The Isles de cette restauration.

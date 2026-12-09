# Gadgets de terrain de Wolf — V1

**Suite V3 :** les gestes décrits ici conservent leurs règles. La
[mallette Wolf](field-supply-v3.md) ajoute leur stock persistant au poste de
reconnaissance et le transfert des doses dans les vrais slots de chasse. Le
bridge distingue désormais l’identité stable de la rencontre de la session
navigateur renouvelée à la reprise. La [note d’intégration](hunt-support-continuation-v3.md)
consigne ces raccords, les corrections de sauvegarde et leur validation finale.

## Portée et audit

Travail du 8 décembre 2026, sur la base de l’arsenal de la PR 268 (`bf2f02d`).
L’inspection a porté sur `app/game/data/producedArsenal.json` (219 modèles à cette
base), `data.ts`, `HuntCanvas.tsx`, `systems/arsenal.ts`, `systems/huntSystems.ts`
et les rites de chasse. Ce relevé n’est pas un inventaire exhaustif de la franchise.

| Équipement | État observé avant ce lot | Décision |
| --- | --- | --- |
| Capteur de mouvement | `motion-sensor`, charges, activation et révélation dans la chasse | Conserver le système existant. |
| Leurre audio | `audio-decoy`, pose, bruit perçu, réactions des patrouilles et règles de boss | Conserver le système existant. |
| Mine laser | Simulation dédiée de réseau de mines ; accès artistique encore préparé dans cette base | Ne pas construire un second réseau. |
| Drone de reconnaissance | Famille `recon-drone` et début de runtime | Étendu par le chantier compagnon/drone associé. |
| Seringue de traçage Wolf | Absente des définitions d’équipement et des actions runtime | Nouveau prélèvement de trace réelle et calibration. |
| Liquide dissolvant Wolf | Aucun consommable dédié ; `erase` existe déjà dans `ritesOfHuntV77.ts` | Nouveau consommable ; le propriétaire de scène efface le corps existant. |
| Medicomp et Flaying Tool | Traitement interruptible et outil de prélèvement existants | Aucun remplacement ni attribution de ces actions à la seringue. |

## Sources et fidélité

Le set licencié **Wolf Predator Heavy Weaponry** documente une seringue de
traçage, du liquide dissolvant et une mallette de nettoyage :
[Sideshow / Hot Toys, MMS443](https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/).
Leur présence et leurs silhouettes sont des références de représentation ; les
charges et chiffres ci-dessous sont des règles originales du jeu.

La seringue de *AVP Requiem* sert à prélever un échantillon puis à lire les traces
correspondantes avec le biomask. Elle n’est pas un fusil tirant un traceur. La
description de scène est recoupée dans la section **Collecting Syringe** de
[l’inventaire AvP Galaxy](https://www.avpgalaxy.net/predator/weapons/), source
secondaire clairement identifiée. L’adaptation choisie demande des traces
existantes, fraîches et accessibles, avec une ligne de vue réelle.

Le liquide sert ici au nettoyage de traces ou de restes autorisés par la scène.
Le module n’ajoute pas de dégâts de combat, de préparation de trophée à distance
ou d’effacement automatique d’objectifs. Les éventuels usages offensifs du film
ne sont pas livrés dans cette première mécanique.

Les nouveaux PNG attendus sont :

- `/assets/hunt-support-v1/wolf-trace-syringe.png` ;
- `/assets/hunt-support-v1/wolf-cleaner.png`.

Ces chemins sont reliés au catalogue d’équipement. L’atlas V6 historique reste
inchangé : il ne contient aucune cellule correspondant à ces objets. Les sprites
doivent conserver leur statut de génération en attente de validation artistique
tant qu’une revue de fidélité n’a pas été effectuée. La génération n’établit pas
une certification « 1:1 ».

## Règles jouables du moteur

| Règle | Seringue `wolf-trace-syringe` | Dissolvant `wolf-cleaner` |
| --- | --- | --- |
| Charges de base | 3 | 2 |
| Action au contact | 1,6 seconde | 1,8 seconde |
| Portée de contact | 86 pixels de simulation | 86 pixels de simulation |
| Interruption | Déplacement supérieur à 12 px depuis le début, dégât, saut, obstacle, disparition/remplacement de la trace ou déséquipement | Mêmes règles |
| Débit | Une charge à la fin réussie | Une charge à la fin réussie |
| Effet | Profil de signature valable 45 s | Événement de nettoyage de l’objet réellement visé |
| Information | Traces visibles à 520 px, relevé au plus 4 fois par seconde, mémoire de 6 s | Aucune information supplémentaire sur les ennemis |
| Objectif/trophée | Aucune récompense attribuée | Protection de quête et trophée non traité bloquent l’action |

Les améliorations de l’arsenal augmentent la réserve portée et réduisent le
cooldown. Elles ne rallongent pas le contact ni la durée du geste. L’interface
reprend les statistiques effectivement appliquées.

Une observation contient la position **de la trace observée**, son auteur, sa
signature, sa date de création, la date d’observation et l’expiration. Quand la
trace est masquée, sa dernière position reste fixe jusqu’à expiration. Aucune
position d’ennemi invisible n’est consultée. Le profil de signature ne prouve
pas qu’une cible est toujours à proximité.

Le moteur limite à 64 observations et à 256 identités nettoyées par chasse. Il
refuse de nouveaux nettoyages lorsque ce dernier registre est plein ; il ne
réutilise pas des identités anciennes pour attribuer un effet plusieurs fois.

## Intégration et propriété de l’état

`systems/fieldGadgetsV1.ts` possède les opérations, le profil et les observations.
Il ne possède **aucune réserve indépendante**. Les deux slots de
`systems/arsenal.ts` restent l’autorité pour l’équipement, les charges et les
cooldowns. Créer un état de terrain ne recharge rien.

Au début de la chasse :

```ts
const fieldGadgets = createFieldGadgetsV1(runId, missionId);
```

Lors d’une touche d’équipement, avant l’activation générique d’une arme/piège :

```ts
if (isFieldGadgetV1(slot.gearId)) {
  const command = commandFieldGadgetV1(fieldGadgets, {
    kind: slot.gearId === "wolf-trace-syringe" ? "sample" : "clean",
    targetId: selectedRealTrace.id,
  }, { ...context, slots: arsenal.slots });
  // Le propriétaire stocke command.state et affiche command.message.
  // Aucune charge n’est débitée à ce stade.
}
```

À chaque tick de simulation actif :

```ts
const next = stepArsenalFieldGadgetsV1(arsenal, fieldGadgets, context);
arsenal = next.arsenal;
fieldGadgets = next.fieldGadgets;
// Appliquer next.events une seule fois dans la scène.
```

`stepArsenalFieldGadgetsV1` ne valide le nouvel effet que si le débit du même slot
réussit. Un changement de slot pendant le geste interrompt celui-ci. Les
événements ne sont pas stockés en file dans la sauvegarde, ce qui empêche leur
relecture après une restauration.

Le contexte fournit `runId`, `missionId`, `now` en secondes de simulation,
`actor`, `traces`, `canSee` et éventuellement `suspended` et `scanEnabled`. Le
biomask retiré arrête le prélèvement et les nouveaux relevés ; le dissolvant
reste utilisable. Une trace doit contenir
des coordonnées et dates finies, une identité stable, un auteur, une signature,
son type et ses autorisations de prélèvement/nettoyage. Une trace de corps exige
en plus `trophyResolved: true` avant dissolution ; `protected` désigne la
protection d’un objectif. Ce champ ne remplace pas le système moral Yautja.

Pour `cleaned`, la scène supprime la trace existante ou marque son corps
existant comme effacé, en conservant l’identité et les invariants de
`ritesOfHuntV77` (`erase:<corpseId>`, désengagement d’un corps porté, absence de
récompense supplémentaire). Elle ne lance pas un second geste chronométré et
ne construit pas un nouveau registre de cadavres. Les corps de quête et leurs
trophées doivent être déclarés protégés avant de proposer l’action.

Pour `noise`, `fieldGadgetNoiseV1(event, "hunter")` produit un `NoiseEvent`
compatible avec `huntSystems.perceivedNoise`. La scène applique sa politique
habituelle, notamment l’absence de propagation sonore dans le vide. Le leurre
audio existant reste le seul système de distraction par appareil sonore.

La scène conserve les commandes mutuellement exclusives avec les soins, les
rites et les actions d’arme. Elle fournit ses obstacles réels à `canSee`, ses
traces natives et ses horloges, puis sauvegarde l’état de terrain à côté de
l’arsenal dans le même checkpoint. `normalizeFieldGadgetsV1` rejette une identité
de chasse étrangère, les nombres non finis, des observations impossibles et
les opérations corrompues. Il ne rend jamais des charges à l’arsenal.

## Pont vers la scène native

`huntFieldGadgetBridgeV1.ts` expose une vue structurale du `GameState`, sans
importer la scène React ou sa boucle d’IA.

| API | Responsabilité |
| --- | --- |
| `buildHuntFieldGadgetContextV1(state)` | Identité d’insertion, horloge réelle, pieds du joueur, slots d’arsenal, plateformes solides et couvertures survivantes. |
| `nearestHuntFieldGadgetTraceV1(context, kind)` | Cible autorisée la plus proche dans les 86 px, après contrôle de visibilité et de contact. |
| `applyHuntFieldGadgetEventsV1(state, events)` | Suppression de la vraie empreinte ou effacement du vrai corps, bruit natif et message. |
| `drawHuntFieldGadgetsV1(context, bank, state, hand?)` | Relevés datés aux positions constatées, progression de contact et accessoire tenu à la vraie main du rig si fournie. |

Les empreintes reprennent les champs `sourceId`, `createdAtSeconds` et
`lifetimeSeconds` de `createTrackMark`. L’auteur doit exister dans la scène ;
seule son identité est consultée lorsqu’il vit. Les coordonnées relevées sont
celles de l’empreinte, sans lecture de la position de cet ennemi.

Un corps exige un enregistrement du rite correspondant exactement à un acteur
actif, mort, à santé nulle, avec la même identité, le même archétype, la même
espèce, la même date de mort et la même ancre physique. Les boss ne fournissent
aucun corps nettoyable. Un trophée natif non collecté ou une protection de quête
bloquent le nettoyage ; ces droits sont vérifiés de nouveau à la fin du geste.

Le pont conserve `honorDelta`, `awareness`, `fear`, les témoins et l’historique de
suspension des rites. Il marque seulement `erased`, ajoute une fois
`erase:<id>` et libère `carryingCorpseId` si nécessaire. Cela préserve les
invariants de `normalizeRitesOfHuntV77` et `restoreRitesRuntimeV77`. Aucun acteur
vivant, butin, compteur de morts ou point de vie n’est modifié. Les bruits du
contact utilisent `NoiseEvent` ; le vide d’Acheron les supprime.

Le raccord de `HuntCanvas` appelle le pont avant l’activation générique, puis
après les projectiles et les rites dans le tick actif. La manipulation utilise
les règles d’exclusion natives des soins, du menu de rite, du portage, des
trophées et de l’embarquement. Le checkpoint contient une copie indépendante
de `fieldGadgetsV1`, à côté des réserves d’arsenal déjà existantes.

## Vérification réalisée pour ce module

```sh
node --experimental-strip-types --test tests/arsenal-system.test.mjs tests/field-gadgets-v1.test.mjs tests/hunt-field-gadget-bridge-v1.test.mjs tests/hunt-field-gadgets-native-v1.test.mjs
node_modules/.bin/tsc --noEmit --target es2022 --module esnext --moduleResolution bundler --strict --skipLibCheck app/game/systems/fieldGadgetsV1.ts
```

Résultat : **36 tests passés**, dont 11 consacrés au moteur de gadgets, 8 au
pont natif, 12 à la scène raccordée et 5 à l’arsenal. Ils exécutent
portée/occlusion, interruption, débit atomique, observation puis perte de vue,
expiration, protection des corps, nettoyage idempotent, bruit réellement soumis
à la perception native, restauration et conservation des charges de l’arsenal.
Les tests du pont exécutent également les validateurs natifs des rites après
nettoyage. Le contrôle TypeScript ciblé du moteur passe.

`tests/hunt-field-gadgets-native-v1.test.mjs` exerce séparément la vraie fabrique
de chasse, l’entrée d’équipement, `stepGame`, `damageEnemy`, les interruptions
et le pipeline complet de capture/sérialisation/restauration. Ce test n’utilise
pas une réplique de ces fonctions ; il les exporte dans un bundle de test
isolé, sans modifier leurs exports de production. Il vérifie le débit en fin
de canal, l’absence de piège fantôme, l’interruption par déplacement/dégâts/saut/
changement d’arme, la pause, les protections de trophée et de boss, les copies
profondes des sauvegardes et la reprise sans double débit. Une capacité
falsifiée, une dose négative ou fractionnaire, un doublon de slot et une
identité de chasse étrangère sont refusés même si le checksum est recalculé.

Ces résultats valident le moteur, le pont et les actions de la scène raccordée. Ils ne constituent
pas une preuve du parcours navigateur, du rendu des gestes ou de la fidélité
artistique. Les vérifications du parcours navigateur et des sprites doivent être
consignées dans le compte rendu du lot parent.

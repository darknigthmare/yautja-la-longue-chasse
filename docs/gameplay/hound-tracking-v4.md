# Pistage des molosses V4 — contrat de simulation

## Portée et statut

Cette extension reprend l’ordre **Pister** et la signature des pisteurs V147. Le
chemin précédent alimentait le chien avec la position courante des ennemis actifs,
pondérée par `lastTrackAt`. V4 remplace cette connaissance par des observations
d’empreintes natives. Le chien, les proies, les déplacements, les fournitures et
la chaîne restent ceux de la chasse existante.

Les distances, les durées, le crédit d’ordre et le transfert d’une signature Wolf
au molosse sont des **adaptations originales de gameplay**. Ce document ne les
présente pas comme des comportements canoniques certifiés.

## Sources de connaissance

- Les empreintes viennent de `state.tracks`, produites par `emitEnemyFootprint` et
  validées par `buildHuntFieldGadgetContextV1`. Une identité absente ou un `ownerId`
  incohérent ne crée pas de piste. Les traces du chasseur sont exclues.
- Le chien observe une preuve dans son rayon de détection et selon les obstacles
  réels de la scène. Il ne consulte pas la position d’une proie vivante.
- Un prélèvement Wolf valide restreint la signature recherchée. Les relevés optiques
  déjà observés peuvent donner une destination supplémentaire, seulement si le
  relevé correspond encore exactement à une trace réelle : identité, signature,
  coordonnées, date de création et durée de validité.
- Les corps sont validés par les preuves de décès du bridge Wolf existant. Leur
  existence ne révèle aucune position d’acteur vivant et ne déclenche pas d’attaque.
- Les `scentNodes` du chasseur, destinés à la perception ennemie, ne sont pas utilisés
  comme un deuxième réseau de proies.

Une destination est donc un **point d’empreinte fixe**. Déplacer son propriétaire
sans émettre de nouvelle empreinte ne déplace ni le point ni le chien vers lui.
Le nettoyage retire le point disponible ; une piste expirée n’est jamais recréée
à partir de la position de son propriétaire.

## États et comportement

| État | Condition et comportement |
| --- | --- |
| `idle` | Rappel, autre ordre ou chien indisponible ; destination effacée. |
| `seeking` | Recherche d’une observation locale ou d’un relevé Wolf valide. |
| `following` | Déplacement vers une empreinte constatée, au sol. |
| `sniffing` | Contact avec la preuve, courte inspection sur place. |
| `lost` | Plus de nouvelle empreinte ; aucune poursuite de l’acteur caché. |
| `blocked` | Obstacle solide ou laisse tendue ; attente sans traversée ni téléport. |

Le rayon de base vaut 180 pixels de monde, avec 45 pixels supplémentaires pour
l’aptitude pisteur. Le contact horizontal vaut 18 pixels, la portée verticale
42 pixels, la mémoire locale huit secondes et l’inspection 0,65 seconde. Sans
nouvelle observation, la piste est perdue après cinq secondes. Les lectures Wolf
conservent leurs durées natives ; le pistage ne les renouvelle pas.

Le curseur `{traceId, createdAt}` empêche de renifler indéfiniment la même empreinte
ou de remonter vers une trace plus ancienne. Une signature acquise reste suivie
jusqu’à un nouvel ordre explicite ou une nouvelle calibration ; une trace récente
d’un autre propriétaire ne détourne pas le chien. Une preuve nouvelle peut relancer
une piste perdue. Un même propriétaire ne donne qu’un crédit de pistage par chasse,
via l’historique `markedIds` existant ; répéter l’ordre ne cultive pas le lien.

Le déplacement réutilise `stepHoundFieldV147` et son solveur physique de laisse.
Seule sa destination de locomotion est temporairement une empreinte. Aucun objet
`FieldPreyV147` artificiel n’est fourni au combat. Les murs solides et couvertures
encore présentes sont testés même quand la laisse est détachée ; les plateformes
à sens unique restent traversables. V4 ne prétend pas ajouter un calcul de chemin
contournant un obstacle : le chien attend que le passage ou l’ordre change.

## Raccordement à HuntCanvas

```ts
const step = stepHuntHoundTrackingV4(state, field, {
  dt: delta,
  player,
  prey: mode === "track" ? [] : houndPreyV147(state, attackTargetId),
  leash,
  restart: acceptedExplicitTrackOrder,
});
state.houndTrackingV4 = step.state;
field = step.field;
```

Le type de scène est `HuntFieldGadgetBridgeStateV1`, augmenté de `world.floorY` et
du champ optionnel `houndTrackingV4`. `restart` est vrai seulement après acceptation
d’un ordre Pister ou d’une signature pisteur. Le wrapper préserve les résultats
natifs du rappel, du rabattage et de l’attaque.

Les `events` sont les événements natifs pour les autres ordres. En pistage ils sont
vides : aucun `marked` ne peut révéler la position courante d’une proie. Les nouveaux
`trackingEvents` décrivent le contact avec une preuve, la perte de piste, le blocage
ou l’interruption. Ils servent aux retours de scène, sans nouvelle file persistante.

L’ancien `houndMarkV147` doit être effacé à l’entrée dans Pister et lors d’une reprise
de ce mode. Un événement `evidence-reached` ne doit pas être converti en marqueur
d’ennemi. `houndTrackingUiV4` fournit `phase`, `label`, `detail`, `sourceId` et un point
`target` copié, utilisable comme repère d’empreinte ou comme choix de pose.

## Checkpoint et pause

`snapshotHoundTrackingV4` copie seulement les champs reconnus et les deux preuves
bornées : destination et curseur atteint. Il ne conserve ni acteur, ni tableau de
proies, ni événement à rejouer. `restoreHoundTrackingV4(raw, scope)` valide la version,
la chasse locale, la mission, le chien, les horloges, les phases et leurs relations.

Après restauration des traces et gadgets, utiliser de préférence
`restoreHuntHoundTrackingV4(raw, scene, field)` : cette forme vérifie également la
preuve native exacte et rejette une destination nettoyée, expirée ou inventée.
Le `runId` local de `insertion` est prioritaire sur l’identité de session navigateur.
Un ancien checkpoint sans V4 ne crée aucune observation par lui-même.

La pause conserve les objets précédents sans avancer déplacement, laisse, mémoire
ou inspection. Un delta nul, une horloge reculant ou une scène suspendue ne provoque
pas de progression. Une reprise ne renouvelle aucune date d’expiration.

## Vérification ciblée

Commande exécutée le 8 décembre 2026 :

```sh
node --max-old-space-size=1536 --experimental-strip-types --test --test-concurrency=1 tests/hound-tracking-v4.test.mjs
node --max-old-space-size=1024 node_modules/eslint/bin/eslint.js app/game/systems/houndTrackingV4.ts app/game/huntHoundTrackingBridgeV4.ts
```

Résultat : **21 tests comportementaux réussis**, lint ciblé réussi. Les tests
comprennent un ennemi dont les getters `x`/`y` lèvent une erreur s’ils sont consultés,
une proie mobile sans nouvelle trace, un vrai prélèvement et débit Wolf, une laisse
physique courte puis libérée, les obstacles natifs, le rappel/attaque, la pause,
la perte de piste et les corruptions du checkpoint. La validation visuelle et le
parcours navigateur appartiennent à l’intégration de scène, pas à ce seul module.

Le guide local `docs/GAMEDEV_AGENT_GUIDE.md` et les contrats natifs ont été lus.
Les deux références externes épinglées `custom-engines` et `game-ai` n’étaient pas
accessibles par le service de lecture durant ce passage ; aucune lecture externe
réussie ni validation artistique n’est revendiquée.

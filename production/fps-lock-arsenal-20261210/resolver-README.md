# Résolveur fermé de l’arsenal FPS — 10 décembre 2026

`fpsArsenalV1.ts` résout seulement la présentation d’un objet explicitement fourni par l’hôte. Il ne consulte pas la possession, ne débloque rien, ne sélectionne aucun équipement, ne crée aucune statistique ni aucun effet de combat. L’hôte reste responsable de fournir uniquement l’arme ou l’outil réellement porté et l’état réellement atteint.

## Inventaire vérifié

- 20 armes jouables dans `WEAPONS`, six équipements dans `GEAR`. Le vingt-et-unième `WeaponId` est `laser-mine`, isolé dans `PREPARED_WEAPONS` et volontairement non équipable tant que son art manque.
- 235 modèles produits : 231 d’armes, quatre d’équipement (`city-net-launcher`, `net-gun-phg`, `wolf-trace-syringe`, `wolf-cleaner`). Toutes les entrées ont une route visuelle identifiée.
- 255 masters, 248 références visuelles, 246 masters référencés. 241 masters distincts de rôle `main`/`paired` peuvent être tenus ou montés. Les sept références d’autres rôles ne sont pas présentées comme l’arme tenue ; deux de leurs assets sont aussi utilisés en `main` ailleurs.
- 63 kits articulés pour 62 modèles et 233 pièces. Tous les kits sont atteignables par une vue `main`/`paired`, avec les mêmes pixels maîtres et sans ajustement indépendant des pièces.
- Neuf masters restent sans entrée liée. `coverage.json` les énumère sans leur attribuer un objet d’inventaire ou un pouvoir.

L’ancien code FPS ne résolvait que les armes. Il ignorait les quatre entrées produites d’équipement et les trois familles sans modèle produit (`motion-sensor`, `audio-decoy`, `snare`). Il choisissait uniquement l’état plié des lames, sinon le master par défaut. Le nouveau résolveur expose tous les états `main` réellement fournis : combi et épée pliés, fouet enroulé, bouclier replié, gantelet ouvert, etc. Les doubles lames Alpha restent une seule identité avec son visuel `paired`.

## Contrat

```ts
type FpsActiveItemV1 =
  | { kind: 'weapon'; id: WeaponId; modelId?: string | null; state?: ProducedArsenalVisualState }
  | { kind: 'gear'; id: GearId; modelId?: string | null; state?: ProducedArsenalVisualState };
resolveFpsArsenalItemV1(item, appearance?) // FpsArsenalItemV1 | null
fpsArsenalAssetPathsV1(item, appearance?, {allStates?: boolean})
```

La résolution donne l’identité, la provenance `produced`/`legacy`, l’état demandé/résolu, les états disponibles, `usedStateFallback`, les visuels `main`/`paired`, leur kit éventuel et leurs chemins fermés. Une identité explicitement inconnue, une URL, une mauvaise famille ou un état invalide retourne `null`. Sans modèle explicite, les sélections et modèles par défaut du catalogue natif sont conservés. Une vue demandée mais non fournie revient au master par défaut en signalant le fallback ; elle n’est pas déclarée disponible.

Les cinq anciens IDs d’armes sont conservés. Le combistick compact utilise son vrai WEBP, avec l’ID complémentaire `legacy-combi-folded`. Les quatre dispositifs natifs possèdent de vrais crops alpha et des pivots mesurés. Les témoins RGBA et SHA Git de la source `fac494d6` sont dans `native-source-witnesses.json` et `native-git-source-index.txt`.

## Fichiers réels et limites

`source-requests.json` ferme 500 sources uniques : 255 masters, 233 pièces, 11 visuels legacy et une flèche auxiliaire. La flèche est une pièce d’arc, jamais une arme ajoutée. Après restauration par QA, le dernier audit a vérifié la présence, les bytes et le SHA256 de 500/500 sources. Les ledgers Git de matérialisation sont fournis séparément par QA ; aucune image n’a été créée ou substituée par le résolveur.

Cette couverture n’est ni une certification artistique, ni la preuve de 235 mécaniques différentes, ni celle de 235 actions réellement jouées. Les masters produits gardent leur statut natif `generated-unvalidated` / `not-certified-1-to-1`. Les captures et gestes navigateur appartiennent aux preuves QA distinctes.

La mine laser préparée retourne `null` : `nativeLaserMineAsset` exige le futur master `wolf-laser-mine-avpr` et un kit avec trois vrais ports `laser-emitter` fixes. Le correctif concret est de livrer cet art, mesurer ces trois ports, puis publier son entrée et son kit avant d’en autoriser le port. Le résolveur n’emprunte pas une autre mine ni un autre appareil. Aucun outil de terrain supplémentaire n’est ajouté : les images non liées ne constituent pas une identité d’équipement autorisée.

## Vérification et reproduction

Huit tests ciblés passent : toutes les familles jouables, 235 modèles et états, les 63 kits, lames appariées, exclusions de rôles, six équipements, refus de payloads arbitraires, préchargement partagé, et vraie alpha des quatre appareils natifs. Eslint ciblé passe. Aucun build ni typecheck global n’a été exécuté pour ce helper.

```sh
node tests/fps-arsenal-v1.test.mjs
npx eslint app/game/fps/fpsArsenalV1.ts tests/fps-arsenal-v1.test.mjs production/fps-lock-arsenal-20261210/audit.mjs
node production/fps-lock-arsenal-20261210/audit.mjs
```

`audit.mjs` utilise les témoins natifs archivés et les sources présentes ; il ne dépend pas de `/tmp` ni d’un autre checkout au rejeu. Une première attestation depuis un checkout natif peut être fournie par `--native-source-root`, mais ses bytes doivent correspondre aux blobs Git archivés. Le rejeu réécrit explicitement les rapports de métadonnées ; conserver les attestations avant de le lancer sur une nouvelle source. `resolver-freeze.json` et `resolver-CHECKSUMS.sha256` décrivent le gel courant du résolveur, pas celui des fichiers possédés par les autres agents.

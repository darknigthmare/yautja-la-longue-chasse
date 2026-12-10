# Prochain lot de PR — lecture préparatoire

Source de référence : `d9338db893c5ac937aed83f5053fc651f95e2572` (arbre `528186b7be06cf7076cc1c0b577510f015916e4c`).

Têtes observées à 2026-12-10T16:17:39.229Z, reconfirmées sans mouvement à 2026-12-10T16:27:16.859Z. Ces heures sont en UTC ; le 10 décembre, Paris est à UTC+1.

## Résultat principal

Les six têtes déjà composées sont des ancêtres de d933. Aucune des six têtes actuelles ne l’est encore. Le lot représente **14 commits supplémentaires hors ancestry de d933**. Les PR #314 et #318 ont de nouveau avancé depuis le relevé tardif fourni ; leurs nouvelles têtes sont incluses ici.

La lecture n’a effectué ni fusion, ni retarget, ni fermeture/publication de PR, ni modification du checkout qualifié. Aucun test ou navigateur n’a été lancé.

## Têtes et deltas exacts

Les comptes ci-dessous comparent la tête déjà composée à la tête actuelle, avec `--no-renames`. Ils ne sont pas les comptes globaux affichés par GitHub contre main.

| PR | Tête composée → actuelle | Commits du delta / encore nouveaux | Chemins | App | Scripts | Tests | PNG publics |
|---|---|---:|---:|---:|---:|---:|---:|
| [#312](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/312) | `e719cf69` → `e181d65f` | 4 / 4 | 401 | 22 | 7 | 27 | 1 |
| [#314](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/314) | `08ac600f` → `9a01d9cb` | 2 / 2 | 235 | 26 | 8 | 15 | 17 |
| [#315](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/315) | `c44faab3` → `768d1810` | 7 / 4 | 435 | 45 | 12 | 34 | 0 |
| [#318](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/318) | `16084af4` → `3b700d2e` | 2 / 2 | 608 | 32 | 12 | 22 | 11 |
| [#319](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/319) | `338ffbe9` → `8a535b48` | 1 / 1 | 111 | 27 | 4 | 14 | 0 |
| [#320](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/320) | `78cd94e8` → `aea581fc` | 1 / 1 | 12 | 3 | 1 | 1 | 0 |

Les volumes incluent beaucoup de preuves : 340 fichiers sous production pour #312 ; 164 documents QA pour #314 ; 335 pour #315 ; 506 fichiers de production et 14 fichiers art-source pour #318 ; 59 fichiers de production pour #319. Ce ne sont pas autant de modules exécutés. Tous les deltas observés contiennent des ajouts et modifications, sans suppression ni renommage.

### Déjà présent dans l’ancestry de #315

Son delta contient sept commits, mais trois sont déjà dans d933 via main :
- `74a2032654278ad877e38f68ececc9d2a208ab14` — feat(dev): expose recent work and an isolated native reserve session
- `f34c9ac2cf167ee07fd9d630f9dda3f4db83682a` — docs(qa): admit the exact developer-page runtime inventory
- `47e43fe35612d761af98f25980b3b424db43290c` — Improve /dev discovery and add isolated Reserve exercise (#313)

Le contenu final de 61 chemins du delta #315 est déjà identique à d933. Il reste quatre commits propres à composer ; une comparaison naïve de la PR entière compterait à nouveau le travail /dev de #313.

## Dépendances communes

| Chemin ou groupe | PR concernées | Point de raccord |
|---|---|---|
| `GameClient.tsx` | #314, #315, #319 | Hôtes de réserve, succession/chronologie, boarding/capture biomask et writer campagne |
| `save.ts` | #315, #319 | Contrats d’import, succession et protection des registres biomask |
| `HuntCanvas.tsx` | #312, #315, #319 | PHG/Isles, guidage de l’apprenti et impacts biomask |
| `HunterRigPreview.tsx` | #312, #314, #315 | Présentation commune du chasseur |
| `IslesModeV1` + scène/pairs | #312, #319 | Activations/statuts PHG, vocalisations et cycle physique réseau du masque |
| `ReserveHuntCommandV1` / `ReserveHuntFieldV2` | #314, #315 | Nouveaux acteurs/filets/faunes et exercice isolé |
| `scripts/runtime-v113-inputs.json` | #312, #315 | Déclarations à recomposer avant une nouvelle qualification |
| Audio logique | #312 | `sceneAudio`, `yautjaVocalAudio`, `islesRemoteAudioV270` ; dépend du cycle physique traité dans #319 |
| `app/game/sound.ts` | Aucune | Le correctif audio additif de d933 n’est pas modifié dans ces deltas |
| `/dev/recent-additions*` | #315, #320 | Éviter de remplacer les guides rétablis par une version antérieure |

Les chemins modifiés également depuis la composition vers d933, avec un résultat différent, sont au nombre de **11 / 5 / 30 / 3 / 7 / 0** pour #312 / #314 / #315 / #318 / #319 / #320. Ce sont des points de risque identifiés par leurs OID ; aucune fusion n’a été simulée et ce compte n’affirme pas que chaque hunk entre en conflit.

## Raccords à préserver

1. **Campagne et récupération.** Conserver les gardes fraîches de propriétaire/sortie, le reçu correspondant exactement au patch, l’absence du registre biomask legacy, la séparation affichage/transaction de l’atelier et les états clinique/Enforcer de d933. #319 ajoute des hôtes boarding/capture ; #315 ajoute succession et mémoire.
2. **Isles et voix.** Examiner #312 et #319 ensemble pour les états porté/rangé/online, les impacts locaux et leur diffusion au pair. Les fichiers audio ne sont pas tous communs, mais ils dépendent du même état physique.
3. **Réserve et /dev.** Composer les vues partagées de #314/#315 et les guides #320. La carte d’intégration ajoutée dans #320 pointe encore à d361 ; sa mention doit rester datée jusqu’au nouvel état réellement publié.

### Q de #315 reste une archive

Les neuf chemins actifs ci-dessous diffèrent de d933 :
- `docs/qa/current-integration-20261208/README.md`
- `docs/qa/current-integration-20261208/admission.json`
- `docs/qa/current-integration-20261208/candidate-review.json`
- `docs/qa/current-integration-20261208/previous-admission-archive.json`
- `docs/qa/current-integration-20261208/root-review.json`
- `docs/qa/current-integration-20261208/runtime-generator-receipt.json`
- `docs/qa/current-integration-20261208/runtime-generator.log`
- `docs/qa/current-integration-20261208/runtime-inputs.json`
- `docs/qa/current-integration-20261208/runtime-reproduction.log`

Ces preuves concernent leur propre source et doivent être archivées comme telles. Elles ne doivent jamais remplacer l’admission courante de d933 ou celle du futur source combiné.

### Nouveau raccord de catalogue dans #318

Le nouveau module `hunterOfficialCitySupportV261.ts` ajoute **une entrée** `city-neca-short-mount-study-v261-reference`, puis V181 l’inclut dans le registre. Aucun changement correspondant du CSV courant ni du test V186 n’est présent dans ce delta. La composition sur d933 ferait donc passer le registre de 407 à **408 entrées**, avec un CSV encore à 407 tant que ce raccord n’est pas fait.

La source existe déjà : étude générée distincte à partir du support court NECA, classée `reference-a-illustrer`, sans remplacement du canon HCG ni certification des surfaces cachées. Le prochain lot doit reprendre cette provenance et actualiser les cardinalités pertinentes ; il n’appelle pas la création d’un nouvel asset ou une promotion artistique.

## Prothèses : jambes et yeux

**Aucune des six suites examinées n’ajoute cette projection clinique.** Aucun delta ne touche `playerProstheticsVisualV1.ts` ni les autres sources portant le nom prosthetics. Le helper réel de d933 expose toujours `arms` et `missingArms`, uniquement pour `left-arm` / `right-arm`. #315 modifie un test de retour clinique, ce qui ne constitue pas un nouveau rendu.

La vérification complémentaire couvre les hunks des 155 chemins applicatifs cumulés, la lecture des contextes correspondant aux termes cliniques, le helper actuel et le module complet de repose-pieds V262. Les textes /dev/soins n’ajoutent pas de projection. Les footplates V262 de #318 déplacent des surfaces de véhicule suivant les contacts des pieds : les `fixedEye` / `movingEye` sont les œillets de vérins. Ce travail voisin existe, mais ne règle pas l’absence/reconstruction d’une jambe ou d’un œil du chasseur.

Cette conclusion porte sur le code ajouté dans ce lot ; aucun parcours navigateur ou examen artistique n’a été effectué.

## Nouveaux assets et source hors lot

Les deltas ajoutent **29 PNG publics** : 1 dans #312, 17 dans #314, 11 dans #318. Aucun son public n’est ajouté ou modifié. La liste complète des chemins et des OID Git figure dans `summary.json`. Aucune image n’a été téléchargée, ouverte ou générée. La provenance et l’état artistique de ces 29 images restent à examiner lors du lot concerné ; les anciens pins ne doivent pas être réécrits pour faire entrer un nouveau candidat.

[PR #322](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/322) — **Planètes : 92 astres, orbites persistantes et 40 reconnaissances natives**, branche `feature/planetes-vivantes-suite-20261210`, tête `b07e94055244da175d0cc0c535fdc4709c3bdb55` : ouverte, en brouillon, **hors lot et non auditée**.

## Preuves et limites

- Métadonnées API : `api-observations.json`, puis contrôle de stabilité `final-metadata-check.json`.
- Les API compare plafonnent leurs listes à 300 chemins ; les comptes exacts viennent des diff de tous les arbres, sans renommage.
- Fetch de métadonnées : 5 commits + 208 arbres, 757 394 octets dans `/home`, aucun blob.
- Clarification clinique : 61 blobs exclusivement applicatifs TS/TSX/JSON, 593 423 octets dans un magasin séparé sous `/home`. Aucun blob public, art-source ou production n’est inclus.
- Les listes exhaustives, hunks et reçus intermédiaires sont sous `/home/agent/next-source-pr-metadata-20261210/`, avec empreintes dans `summary.json`.
- Pas de mutation de checkout, référence GitHub, PR, workflow ou admission ; pas de test lourd. La lecture ne constitue ni une qualification comportementale des continuations ni une admission de leur combinaison.

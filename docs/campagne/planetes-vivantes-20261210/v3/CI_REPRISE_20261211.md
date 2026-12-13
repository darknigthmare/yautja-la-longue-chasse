# Reprise CI du 11 décembre 2026 — dépendance de test planétaire

Observation effectuée le 11 décembre 2026 à 00 h 35, heure de Paris
(10 décembre à 23 h 35 UTC). Ce relevé est distinct des admissions et des
attestations historiques. Il ne qualifie pas le gameplay V3 ni son art.

## État des sources publiées

- Source S2 : `70d8f6f58d964b885b858bd61bc6a830b9ae7904`.
- Admission D : `d390d16e99d6abdd9d750ed6e2830df5ee2c6b22`.
- [PR 322](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/322)
  encore ouverte en brouillon à la lecture.

Sur S2, le [job planétaire 149555791979](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48659347819/job/149555791979)
est terminé avec succès ; ses journaux contiennent les 245 tests V2, dont les
240 parcours régionaux natifs. Les échecs du
[job intérieur 149555763461](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48659347368/job/149555763461)
et du [job dialogue 149555756920](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48659347221/job/149555756920)
étaient dus à la comparaison avec l'ancien inventaire engagé : le candidat
officiel faisait 1 300 420 octets, SHA256
`078087e36b5f8daf4cf2bd18388b9003809275dfd73d008e313a8d797d037242`.
Ces résultats historiques restent des échecs.

Sur D, deux étapes du
[job intérieur 149593233696](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48670006296/job/149593233696)
sont désormais réellement `completed/success` : génération et contrôle de
l'inventaire officiel ; build de production incluant TypeScript. Le
[job dialogue 149593233025](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48670006230/job/149593233025)
a lui aussi passé le contrôle officiel de l'inventaire et le typage complet.
Les deux jobs sont encore en cours au relevé : ces succès d'étape ne sont pas
présentés comme une validation des parcours navigateur suivants.

Le relevé D compte 57 workflows : 18 réussis, 8 en cours, 4 en attente et 27
en file. Aucun workflow D terminé n'est alors en échec. La suite planétaire
V1/V2 D est encore en file ; le parcours médical D attend son exécution.

## Dépendance absente du checkout médical

Le [job médical S2 149564008226](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48659347330/job/149564008226)
s'arrête avant les parcours navigateur : `tests/player-prosthetics-return-v1.test.mjs`
importe `tests/helpers/game-client-planetary-write-v1.mjs`, mais le checkout
partiel de ce workflow omettait ce fichier. Le journal indique
`ERR_MODULE_NOT_FOUND`, 37 tests réussis et un fichier de test en échec.
Le helper est présent dans le dépôt ; il importe l'horloge de production,
déjà comprise dans `/app/`.

Le correctif de `.github/workflows/player-prosthetics-v1.yml` ajoute exactement
quatre lignes : le helper aux filtres de déclenchement PR et push, au checkout
partiel et à la liste des fichiers dont l'empreinte lie la recette à sa source.
Aucune assertion, condition de succès, permission, commande de recette ou
limite de temps n'est modifiée.

## Vérification locale du correctif

Le YAML a été relu avec un parseur, les deux déclenchements et le checkout
incluent le helper, et la liste Python `sources` le lie aux preuves. Tous les
fichiers de cette liste existent dans les objets Git. Le checkout de travail
reste partiel : `desktop/LocalLink.tsx` y est absent, alors que son objet Git et
sa sélection dans le workflow existent. Ce relevé n'annonce donc aucune
exécution locale complète du parcours navigateur médical.

La suppression des quatre lignes ajoutées restitue exactement les octets du
workflow de départ. Les treize fichiers protégés listés dans
[la revue indépendante S2](../../../qa/current-integration-20261208/planetary-s2-70d8f6f5/candidate-review.json)
sont inchangés. Le workflow médical n'appartient pas à cette liste.
Le dossier d'admission courant n'a pas été modifié par cette correction.

Commande exécutée avec Node `v24.22.3` dans la copie V3 reprise :

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/player-prosthetics-v1.test.mjs \
  tests/player-prosthetics-browser-reload-v1.test.mjs \
  tests/player-prosthetics-return-v1.test.mjs \
  tests/campaign-checkpoint-navigation-v1.test.mjs
```

Résultat : **47 tests réussis, aucun échec, aucun test sauté**. Ces tests
exécutent les transactions et callbacks natifs concernés ; ils ne remplacent
pas les parcours navigateur médicaux CI à exécuter sur la prochaine source
publiée.

## Ressources historiques du parcours navigateur V3

La reprise du banc local a retrouvé 136 ressources historiques avec leurs octets
Git exacts sur D : chasseur classique, équipement, HUD, jungle, capsule,
trophées et ennemis. Le checkout partiel de
`.github/workflows/planetary-regressions-v2.yml` sélectionne maintenant ces
ressources au moyen de **21 motifs bornés**, regroupés par version et par
famille visuelle. Cette intervention ne modifie que le bloc `sparse-checkout`
de ce workflow ; les suites, assertions et permissions restent inchangées.

La couverture a été vérifiée avec le moteur de règles Git lui-même :
`git sparse-checkout check-rules --no-cone --rules-file ...`. Les **136 chemins
restaurés sur 136** sont sélectionnés. Le manifeste de restauration contenant
les emplacements locaux n'est pas copié dans le dépôt.

Les deux chemins historiques `gauntlet-native-base.png` et
`gauntlet-native-lid.png`, dans
`public/game/assets/v3/actors/yautja/hunter/accessories-fitted/classic/`,
n'ont pas été retrouvés. Leur absence reste explicite ; aucune image de
remplacement n'a été produite ni comptée dans les 136 ressources.

Une revue statique des imports relatifs, utilisant le préprocesseur TypeScript,
a suivi **30 points d'entrée**, **3 396 imports** et **978 fichiers**. Tous les
modules relatifs sont présents, et les règles Git du workflow sélectionnent les
978 fichiers. Les **51 imports nommés** vers les quatre nouveaux modules V3
référencent des exports existants. Cette revue ne remplace pas le typage complet
ni l'exécution des scénarios et des captures ; aucun test lourd supplémentaire
n'a été lancé pour cette correction de checkout.

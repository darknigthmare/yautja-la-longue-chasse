# Autosauvegarde et trajet médical — preuve du défaut et du correctif

## Exécution distante initiale

La recette médicale du vrai `GameClient` a été exécutée sur la source exacte
[`886d455016dc14517590e6bd6018c2a8325c5ef6`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/886d455016dc14517590e6bd6018c2a8325c5ef6),
dans le [run 48301230769](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48301230769),
[job 148293752482](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48301230769/job/148293752482).
Le résultat est **un échec**, après deux contrôles navigateur réussis : ouverture
de la campagne déclarée et arrivée physique dans la salle médicale par les portes
confirmées. Le poste de traitement n'a pas été atteint. Les 23 tests cliniques de
ce job ont réussi ; ils ne remplacent pas le trajet navigateur.

L'artefact officiel **16284880571**, `github-artifact-16284880571.zip`, est conservé
octet pour octet : **140 998 octets**, SHA-256
`d61067898bebac1062feeee342ccede91b2e6d7fa36de03dad2bfb9f9ca84619`.
Le rapport brut contient **98 événements passifs**, aucun événement supprimé,
aucune exception JavaScript et aucune ressource manquante. Un seul contexte avec
une seule page existe avant le trajet et à l'échec. Aucune capture d'écran n'a été
produite par cette recette exécutée sans captures.

## Cause observée

Les temps ci-dessous viennent de `performance.now()` dans la page originale.

| Événement | Temps depuis l'origine de la page | Observation |
| --- | ---: | --- |
| 84 | 31 380,1 ms | Commande visible d'approche terminée ; trajet actif, scène et document focalisés. |
| 85 | 31 433,2 ms | Le chasseur se déplace vers le poste. |
| 86 | 31 660,4 ms | `suspended` passe à `true` ; déplacement et trajet passent simultanément à `false`, avec le focus encore présent. |
| 87 | 31 679,1 ms | Le premier `blur` arrive après l'annulation du trajet. |
| 91 | 31 687,5 ms | La suspension est terminée ; la position et le trajet vide restent inchangés. |
| 92 | 61 699,8 ms | Une nouvelle suspension apparaît 30 039,4 ms après la précédente. |
| 98 | 76 388,6 ms | Échec de l'attente de 45 secondes ; le chasseur est toujours en `(246,76 ; 579,84)`, hors du poste. |

La suspension, et non le changement de focus ultérieur, est l'événement initial.
Le code explique cette trace : l'autosauvegarde périodique appelle
`saveManagedCheckpoint("auto")`, qui active `campaignSaveBusy` pendant son écriture.
Cette valeur faisait partie de la prop `suspended` de `ShipInterior25D`. Son effet
de suspension appelle `stop()`, qui vide le trajet. La fin de la suspension rend
le focus, mais ne reconstitue pas le trajet. La répétition à environ 30 secondes
correspond à l'intervalle d'autosauvegarde du code.

Le `source-binding.json` inclus dans le ZIP atteste le `GameClient.tsx` réellement
exécuté : SHA-256
`ed631864dc407b1e7e57d07ff5cca7f24c710ddc1fc3b054a9000f6ff3ca48d8`.
Cette empreinte a été comparée au fichier avant correction. `diagnosis.json`
conserve les événements exacts qui établissent l'arrêt et la reprise de suspension.

## Correctif et contrôles ultérieurs

Le correctif remplace l'état booléen du checkpoint par un état unique
`"auto" | "manual" | null`. `campaignSaveBusy` reste dérivé de cet état et conserve
tous ses consommateurs transactionnels. Seule la suspension du déplacement dans
le vaisseau exclut le checkpoint de fond `"auto"`. Une sauvegarde manuelle, un
overlay, une intervention médicale, un transfert, une récupération ou une perte
de focus garde ses protections. Le contrôleur physique, les durées, les trajets
et les commandes de la recette restent inchangés ; aucune relance automatique ne
masque l'arrêt.

Le test de régression exécute les vrais callbacks `saveManagedCheckpoint` et
`commitPlayerProstheticsV1`, ainsi que les expressions JSX réelles de suspension
et de disponibilité clinique. Les promesses de stockage et les setters React
sont des frontières contrôlées. Avant le correctif, **9 cas passent et un cas
échoue**, précisément sur la suspension de navigation pendant l'autosauvegarde.
Après le correctif, **les 10 cas passent**. La suite combinée passe **38 cas sur
38** : ces 10 cas, les 5 cas du menu et les 23 cas médicaux existants.

Les tests vérifient également le verrou pendant une écriture, le refus clinique,
les sept autres causes de suspension, le refus d'une écriture concurrente et la
libération dans `finally` après un refus ou un rejet. Le seul binding existant
adapté est celui de `campaign-menu-ui.test.mjs` ; ses assertions sont conservées.

| Fichier après correction | SHA-256 |
| --- | --- |
| `app/game/GameClient.tsx` | `9e51830f4e823228a7cf13a9cf92a8c9cb16ad15cc115ace9e3d9d7e41e77b7e` |
| `tests/campaign-checkpoint-navigation-v1.test.mjs` | `a451ef570c938b6d21abd9f3acca2c7afb27d75f6a9289aa271ea35a61876270` |
| `tests/campaign-menu-ui.test.mjs` | `c25a4c46152282939f4f510c6532bc868d00e899f50f77bba29cfdb58c3be63c` |

ESLint des deux fichiers de tests et `git diff --check` passent. La tentative de
lint complet de `GameClient` a épuisé sa limite locale de 768 MiB ; une seconde
tentative à 1 536 MiB a été interrompue sur consigne avant répétition du travail.
Ces limites sont conservées et ne constituent pas une réussite du lint complet.
La [revue indépendante](../medical-autosave-independent-review.json) est favorable.

## Conservation et portée

`archive-integrity.json` liste les empreintes des copies et du journal gzip. La
décompression de `job-148293752482.log.gz` reproduit exactement le journal distant.
Les fichiers suivants conservent leurs octets d'origine :

| Preuve d'origine | Copie dans ce dossier |
| --- | --- |
| `medical-16284880571/artifact.zip` | `github-artifact-16284880571.zip` |
| `medical-16284880571/recipe-report.json` | `recipe-report.json` |
| `medical-16284880571/ci-context.json` | `ci-context.json` |
| `checkpoint-navigation-fix/diagnosis.json` | `diagnosis.json` |
| `checkpoint-navigation-fix/verification.json` | `verification.json` |
| `checkpoint-navigation-fix/before.tap` | `tests-before.log` |
| `checkpoint-navigation-fix/after.tap` | `tests-after.log` |
| `checkpoint-navigation-fix/combined-tests.log` | `tests-38.log` |
| `checkpoint-navigation-fix/tests-eslint.log` | `tests-eslint.log` |
| `checkpoint-navigation-fix/eslint.log` | `eslint-environment-limit.log` |
| `checkpoint-navigation-fix/eslint-1536.log` | `eslint-interrupted.log` |

Les chemins temporaires présents dans les JSON sont conservés comme provenance,
sans réécrire les preuves. Les autres fichiers de la recette, notamment les
empreintes des entrées du bundle, restent accessibles dans le ZIP officiel.

**Cette archive ne transforme pas le premier échec en réussite.** Les 38 tests
réussis portent sur le correctif ultérieur. Au moment de cet archivage, la recette
médicale complète sur
[`06ce89577d40f76aca8a8afa3aa1e5c37ef7e286`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/06ce89577d40f76aca8a8afa3aa1e5c37ef7e286)
est en cours. Son résultat doit rester une preuve distincte. Aucune de ces preuves
ne qualifie une chasse intégrale jouée, les sprites définitifs, la fidélité
artistique 1:1, un build Next ou le déploiement Vercel.

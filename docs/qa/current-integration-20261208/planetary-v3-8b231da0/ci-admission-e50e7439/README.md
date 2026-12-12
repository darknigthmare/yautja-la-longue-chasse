# Inventaire admis et production Next — preuve après admission V3

Le workflow `pod-systems` a terminé avec succès sur le commit documentaire `e50e74396db848d02850e6fceccf8decec92fc01`, le 11 décembre 2026 à 01:11 UTC. Il qualifie cette révision, dont l’arbre applicatif `12ddd4dc0f8e8982f97bebbc3c972cbd31496f21` est identique à celui de la source V3 `8b231da0f4eb6768df0185f0a6de7b266b076617`.

[Run 48685204524, job 149646022690](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48685204524/job/149646022690).

## Résultats

| Étape | Résultat observé |
|---|---|
| Inventaire officiel admis | PASS ; 1 301 124 octets ; SHA256 `cb66dfb4a797a90f34fcd1776b7b94ed7c49eb76b24716ec7d20ef1a9d87398d` |
| Nouveau candidat généré par le script officiel | Exactement les mêmes octets que l’inventaire admis dans ce commit |
| Typage complet et lint ciblé | Succès |
| Régressions de comportement et sauvegarde | 316 tests réussis ; aucun échec ni test sauté |
| Tests du producteur des entrées DLC | 9 tests réussis ; aucun échec ni test sauté |
| Build de production | Succès de `npm run build:production` et du binaire Next installé |
| Recette navigateur native | 10 contrôles réussis ; aucun échec |
| Exceptions JavaScript, console et ressources manquantes | 0 dans chacun de ces relevés |
| État des sources pendant la recette | Commit exact, arbre de travail propre, 16 empreintes de source vérifiées |

Le journal atteste la chaîne `npm run build:production` → `scripts/build-production-v94.mjs` → `next build --webpack`. Next.js 16.3.5 compile en 74 secondes, effectue son contrôle TypeScript et génère les 16 pages statiques. La recette lance ensuite le véritable serveur `next start`. Le succès du build ne vient pas de la commande générique `npm run build`, qui utilise Vinext dans ce dépôt.

## Parcours réellement observés

La recette traverse une arrivée complète de 62 secondes : les volets des trois capsules restent fermés dans l’espace, chauffent et s’ouvrent pendant l’atmosphère, puis les trois capsules existent physiquement à l’atterrissage. L’armement est refusé près des capsules ou lorsqu’un compagnon reste dans le rayon de sécurité. L’éloignement de la triade permet l’armement ; une seconde commande l’annule.

La pause et la suspension/reprise en mémoire conservent le compte à rebours exact. Sa reprise aboutit à une seule destruction et le point de contrôle natif ne permet pas un nouvel armement. Une sortie solo possède une capsule ; une chasse après atterrissage en vaisseau ne crée ni capsule ni commande associée.

Le rapport final contient huit captures et ne relève aucune écriture de sauvegarde au cours de ces essais isolés. Cette recette `/dev` qualifie les interactions et la reprise en mémoire. Elle ne revendique pas la durabilité d’une campagne, une validation artistique humaine 1:1 ou une mesure de performances.

## Provenance et intégrité

[Artefact 16474704680](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48685204524/artifacts/16474704680) : 45 794 029 octets ; SHA256 `443419daf2175201a54b623d29fe1575cb85b64d0ec6333cd23b7ef979238c8b`. Les octets téléchargés correspondent au digest GitHub et le contrôle CRC de l’archive réussit.

`pod-artifact/` conserve les seuls rapports, le candidat officiel et le journal du serveur, extraits sans modification. Les PNG et la vidéo restent dans l’artefact d’origine. `report.json` est le rapport terminé ; `report.partial.json` conserve le dernier état intermédiaire, marqué `running`, sans le réécrire en succès.

`pod-job-149646022690.log` conserve le journal complet décodé. `pod-build-inventory-excerpts.log` en extrait les lignes décisives. `pod-review-summary.json` documente les comparaisons avec Git, les identifiants des contrôles et leurs limites. Les résultats ne sont pas attribués automatiquement à un futur commit source.

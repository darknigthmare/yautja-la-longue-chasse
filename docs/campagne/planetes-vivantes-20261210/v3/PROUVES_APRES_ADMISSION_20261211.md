# Preuves après admission — 11 décembre 2026

## Sources publiées

La faune V3 est portée par `8b231da0`, l'admission officielle par `e50e7439`,
et le correctif du test d'arrivée par `71c55f15`. Ces commits conservent
le même arbre applicatif `12ddd4dc0f8e8982f97bebbc3c972cbd31496f21`.
Le correctif ajoute seulement l'atlas existant à la fixture Wolf, avec trois
mises à jour du suivi. Le candidat admis reste inchangé.

Ce dossier documentaire est publié séparément pour conserver les résultats
sans interrompre la vérification distante de la branche fonctionnelle.
Il ne change aucune source de jeu, recette ou garde de validation.

## Inventaire, build et parcours de production réussis

Le [job capsules 149646022690](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48685204524/job/149646022690)
a terminé avec succès sur e50. Les [preuves exactes](../../../qa/current-integration-20261208/planetary-v3-8b231da0/ci-admission-e50e7439/README.md)
conservent le journal, le candidat, les rapports et les métadonnées de l'artefact.

| Contrôle | Résultat |
| --- | --- |
| Inventaire officiel | PASS ; candidat identique aux octets admis |
| Typage et lint | Réussis |
| Comportement et sauvegardes | 316 tests réussis |
| Producteur DLC | 9 tests réussis |
| Build de production | Next.js, webpack ; compilation et typage réussis ; 16 pages générées |
| Parcours réel Next | 10 contrôles réussis, 8 captures |
| Erreurs JavaScript, console ou ressources absentes | 0 / 0 / 0 |
| Source du parcours | Checkout e50 propre ; 16 empreintes vérifiées |

Le parcours couvre la descente complète de 62 secondes, les trois capsules,
leurs volets et leur chauffe, l'atterrissage, les protections d'armement,
la pause/reprise en mémoire et la destruction unique. Il utilise une recette
isolée dans `/dev` ; il ne démontre pas à lui seul la durabilité d'une campagne,
une validation artistique humaine ou des performances mesurées.

## Arrivée Wolf : correction publiée, requalification ouverte

La fixture corrigée est publiée en [71c55f15](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/71c55f15722b0b7cad3264535c14950b07da59b7).
Les 391 chemins sont sûrs et uniques ; l'image ajoutée est le blob original du
dépôt. Les anciennes assertions restent actives.

La [tentative locale sur ce commit public](wolf-local-71c55f15/README.md)
a échoué dès l'ouverture : Chromium a signalé `Page crashed` avant tout contrôle
réussi. Les sources sont restées inchangées. L'origine du plantage n'est pas
établie ; cette tentative ne valide pas la recette.

La [vérification distante 48688656435](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48688656435/job/149658046979)
est encore en attente au relevé de préparation. Le correctif n'est pas présenté
comme un succès navigateur avant son exécution. Les résultats antérieurs des
451 tests planétaires et 56 contrôles de faune restent attachés à leurs sources.

Aucune fusion, mise en production ou validation artistique humaine n'est
attribuée à ce dossier de preuves.

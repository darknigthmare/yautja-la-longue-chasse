# Admission de l’inventaire — point de reprise V4

## État observé

Le code examiné est `c1895947d6bd14afdb6126fe999bf6544f574d1d`, arbre `4f51333bcf76fe66bb507e2951f3b046846d4a7e`. La branche principale intégrée est `47e43fe35612d761af98f25980b3b424db43290c`.

À **2026-12-10 10:06:57 UTC**, les 22 workflows du commit étaient en attente. Les jobs du producteur officiel avaient `runner_id: 0`, un nom de runner vide et aucune étape exécutée. Le déploiement Vercel correspondant était `QUEUED`. Ces observations ne démontrent pas un quota précis du compte ; elles établissent seulement qu’aucun runner n’avait commencé ces jobs. Les états bruts et normalisés utiles sont conservés dans [remote-queue-observation.json](remote-queue-observation.json).

Les fichiers de ce dossier sont des **précontrôles et des outils de reprise**, sans admission du nouvel inventaire. Aucun inventaire courant ni historique n’a été remplacé par cette branche de preuves. La branche de code de la PR #314 conserve son head pour ne pas annuler le producteur officiel en attente.

## Précontrôles accomplis

- **6 342 fichiers source**, **202 593 721 octets**, vérifiés octet par octet contre leurs objets Git dans le checkout exact. Empreinte canonique SHA-256 : `53dfcf6c8ce9eff1b11b7a70771791309c63329217e2f99268a0dd23b6a50401`.
- Comparaison de l’inventaire admis sur la base intégrée : **6 678 entrées inchangées**, **13 modifiées**, **8 nouveaux fichiers applicatifs**, aucune suppression ni modification d’asset natif.
- **716 objets Git** d’admission et d’historique protégés restent inchangés.
- L’admission actuelle a pour source `74a2032654278ad877e38f68ececc9d2a208ab14` et comporte **43 fichiers directs**. Son inventaire de **6 691 entrées** pèse **1 297 106 octets**, SHA-256 `2d10352a02539aeb35fea216161bb529939f769fc4877fce98263724987748de`. Cette admission doit être archivée exactement avant son remplacement.

Les résultats détaillés sont [source-precheck.json](source-precheck.json), [root-source-inputs.json.gz](root-source-inputs.json.gz) et [runtime-delta-precheck.json](runtime-delta-precheck.json). Les 6 699 entrées attendues sont une prévision arithmétique, pas un candidat officiel.

## Reprise requise

1. Relire le head de la [PR #314](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/314) et le [run officiel 48518920797](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48518920797). Vérifier que source et arbre correspondent toujours à ce dossier ; sinon reprendre la revue pour les nouvelles identités.
2. Attendre la production effective puis récupérer les métadonnées officielles du run, du job et de l’artefact, le ZIP, son reçu brut et ses journaux. Ne pas remplacer ces preuves par une production locale.
3. Exécuter [reserve-v4-inventory-review.py](reserve-v4-inventory-review.py) en mode `review`, avec la base intégrée exacte. Faire une seconde revue indépendante des octets, empreintes, entrées, delta et historique. Vérifier la concordance avec l’empreinte officielle des sources.
4. Employer [reserve-v4-prepare-admission.py](reserve-v4-prepare-admission.py) d’abord en prévisualisation, puis avec `--apply` seulement après les deux revues réussies. Il exige un checkout propre du commit source, les mêmes identités et l’admission antérieure inchangée. Ces scripts sont conservés hors du checkout source pendant cette opération ; la branche de preuves ne doit pas servir de nouveau head d’entrée.
5. Contrôler le contenu concret de l’archive des 43 fichiers précédents et du nouvel inventaire avant publication. Relire ensuite les contrôles requis du nouveau commit ainsi que le déploiement correspondant. Aucune réussite d’un ancien head ne remplace celle du nouveau.

Les tests locaux de gameplay sont décrits dans le [rapport V4](../README.md). Ils sont déjà terminés ; l’attente distante ne justifie pas de relancer des tests locaux identiques.

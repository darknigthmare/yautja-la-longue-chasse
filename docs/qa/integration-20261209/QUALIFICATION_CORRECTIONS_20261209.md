# Corrections de la première qualification des 26 PR

## Sources et portée

La première tête complète de la PR291 est `290284a2580baf1058cb027208977b5da9cd9639`. Ses 73 workflows sont terminés : **56 réussites et 17 échecs**. Ces résultats restent attachés à cette source ; les contrôles ciblés ci-dessous ne les réécrivent pas.

La tête corrective `06ce89577d40f76aca8a8afa3aa1e5c37ef7e286` contient les corrections de qualification, le maintien du déplacement pendant l’autosauvegarde, le périmètre Tailwind explicite et la dernière publication de la PR267 (`6dba1779ac733f1c1893a4b5de2642891e1ae2e4`). Les 26 têtes publiées sont conservées dans l’ascendance. Une nouvelle génération officielle V113, son examen indépendant et la qualification globale de la PR restent des opérations séparées.

## Erreurs et corrections

| Cause observée | Correction et preuve ciblée | Limite de cette preuve |
| --- | --- | --- |
| Mutation d’un objet de retour régional déjà transmis au hook de sauvegarde | Remplacement du conteneur dans la ref ; 11 tests de refus, rapprochement et unicité réussis. | Le lint intégral du GameClient doit repasser sur GitHub ; le budget local de 2 304 MiB a été épuisé. |
| Harnais conservation privé des vraies fonctions de hash | Liaisons réelles et empreinte du GameClient extrait ; 12 tests réussis. | Vérifie le harnais et ses assertions, pas une campagne complète. |
| Fixture de corps porté supposant un déplacement instantané | Vrais ticks de transport V277 avant la comparaison des distances ; 22 tests réussis. | Aucun déplacement direct ni retrait de garde de portée/identité. |
| Garde de lieu Badlands atteinte avant les gardes trophées/checkpoint | Contexte de lieu fourni ; expression réelle du message exécutée avec priorité Badlands conservée ; 55 tests trophées réussis. Le menu garde ses 5 assertions. | Pas de simplification des règles de sauvegarde. |
| Copie historique TSX entraînée dans la compilation courante | Exclusion de cette seule copie ; fixture active et 2 014 sources applicatives présentes conservées. | La sélection du graphe n’est pas un typecheck complet. |
| Prélèvement arrêté par une attente de 12 secondes réelles | Observation bornée des horloges natives, du travail restant, du reçu et du résultat physique ; 20 tests de l’observateur réussis. Les 12 contrôles lifecycle réussissent sur `886d455` puis `06ce895` ; sur cette dernière source, les 17 contrôles du GameClient natif et les trois jobs du workflow réussissent également. | Ni tick injecté, ni règle accélérée ; les arrêts de progression restent des échecs. |
| Autosauvegarde interrompant et effaçant le trajet médical | Type de checkpoint `auto/manual/null`, verrou transactionnel conservé ; seule l’autosauvegarde cesse de suspendre la marche. Régression reproduite avant correction ; 38 tests après correction réussis, dont 10 nouveaux cas, 5 cas du menu et 23 cas médicaux existants. | Sur `06ce895`, 19 contrôles navigateur réussissent avec les deux rechargements exacts ; deux campagnes déclarées, sans revendication de chasse complète ni de validation artistique. |
| Analyse de milliers d’archives par Tailwind et concurrence native distincte | Sources applicatives explicites, imports locaux couverts, Rayon borné indépendamment de libuv ; 35 tests réussis et six recettes CSS raccordées. | Le succès d’un build Next sur un runner de 15,3 GiB ne qualifie pas la limite Vercel de 8 GiB. Le nouveau déploiement est une vérification distincte. |

Les totaux de suites peuvent se recouper avec ceux des workflows. Ils ne sont pas additionnés en un total artificiel.

## Archives

- [`ci-290284a/`](ci-290284a/) : premières erreurs, corrections ciblées, observateur des rites renforcé et fusion des archives V274.
- [`ci-886d455/`](ci-886d455/) : parcours lifecycle officiel réussi, trace de l’arrêt médical avant correction et revue indépendante.
- [`build-memory-20261209/`](build-memory-20261209/) : mesure de découverte Tailwind, preuve du compilateur et de Rayon, 35 tests, OOM Vercel initial et classification finale des 73 workflows.
- [`ci-06ce895/`](ci-06ce895/) : parcours navigateur de la version corrective, avec reçus et rechargements contrôlés sur cette source.

Les documents et captures historiques restent conservés avec leurs limites. La couverture V274 historique demeure partielle (9 contrôles sur 11) et aucun résultat automatisé ici n’accorde une validation artistique humaine 1:1.

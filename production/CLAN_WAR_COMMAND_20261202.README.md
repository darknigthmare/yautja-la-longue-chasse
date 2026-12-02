# Avenant de commandement — état de qualification

Le classeur `CLAN_WAR_COMMAND_20261202.xlsx`, son JSON et son CSV sont les
octets exacts générés et relus par le run
[46941055865](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46941055865),
sur `3be24d0c90d2bf30f4ccabdf0f3698dd2fe51f8c`.

Ils conservent les résultats du **premier passage**, avant les deux corrections
de focus et d'horloge UI. Ils ne certifient pas le candidat corrigé
`2b0980a63d357a453e23f8c007bbaeab6be6574d` (arbre app `5976e0f3525f319c0d961dd93d7a9b5eab5784d7`).
Son état actuel est **INTEGRATED_PENDING_REQUALIFICATION**, détaillé dans
`CLAN_WAR_COMMAND_20261202.pending-qualification.json`.

Le passage exécuté compte 557 tests Node réussis, une compilation Next et les
contrôles TypeScript/lint/images réussis, six parcours navigateur réussis et deux
en échec. Le classeur à sept feuilles a été généré puis relu ; ses 90 fiches de
sprites, 40 modèles mobilité, 99 poses réservées et sept exigences historiques
partielles sont conservés. Les six illustrations du conseil sont suivies
séparément et ne constituent aucune nouvelle unité de combat.

Les corrections sont commitées dans la [PR248](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/248).
Leur nouveau passage est bloqué par la [panne officielle GitHub Actions/Webhooks](https://www.githubstatus.com/incidents/121bhnw0ptrb)
et l'indisponibilité de l'executor Cloud. Aucun résultat n'est promu en PASS.

La production READY `ccef5165` est distincte : la nouvelle interface de PR248
n'y est pas publiée. Les anciens classeurs SPRITES restent inchangés.

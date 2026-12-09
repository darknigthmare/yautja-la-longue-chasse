# Badlands, Réserves et persistance après consolidation

Les suites sont exécutées sur les sources fusionnées, sans modifier le gameplay, les fixtures ou les assertions. Les 24 échecs initiaux proviennent de fichiers suivis Git mais non matérialisés ; leur restauration exacte est documentée et chaque cas a ensuite réussi. Les lots se recoupent : leurs nombres ne s’additionnent pas.

| Lot | Résultat et portée |
| --- | --- |
| Persistance initiale | 73 tests : 71 réussis, deux images Warp absentes. |
| Réserve initiale | 311 tests : 289 réussis, 22 contrôles d’images absentes dans trois fichiers. |
| Revalidation | 321/321 réussis : workflow Badlands complet, Warp et les trois fichiers Réserve concernés. |
| Amengi | 1/1 : les vingt entrées du catalogue ne remplacent pas un corps Yautja. |

Le dernier lot complet commence et finit sur la révision locale `1db12c046776c653ea6c431b53e362de84555e46`. Les sources effectivement testées et les changements intermédiaires sont consignés dans les relevés. Node local : 24.22.3, heap 640 Mo, concurrence des tests limitée à un. Les gates officielles sous Node 22 restent distinctes.

## Preuves conservées

- [Résumé complet](consolidation-node-scope-20261209.md)
- [Portée, commandes et empreintes des 42 fichiers](consolidation-node-scope-20261209.json)
- [Journal des 321 réussites](consolidation-node-followup.log)
- [Contrôle Amengi](consolidation-node-amengi.log)
- [Diagnostic initial de persistance](consolidation-94bd52a57-persistence.log)
- [Diagnostic initial Réserve](consolidation-94bd52a57-reserve.log)
- [Métadonnées de la revalidation](consolidation-node-followup-metadata.json)
- [Première restauration exacte](consolidation-94bd52a57-materialize.json)
- [Restauration des images Réserve](reserve-materialization-missing-paths.json)
- [Empreintes des preuves copiées sans modification](files.json)

Les chemins `/tmp/` conservés dans les relevés bruts décrivent les emplacements d’exécution. Leurs fichiers sont archivés dans le présent dossier. Aucun navigateur, build, typage global ni contrôle artistique n’est revendiqué par cette sélection Node.

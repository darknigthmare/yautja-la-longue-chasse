# SPEE V12 — Expéditions 21–23 et consolidation
Références à vérifier individuellement : https://www.nomanssky.com/release-log/ ; https://www.nomanssky.com/2026/09/expedition-twenty-three-our-journey-continues/ ; https://www.nomanssky.com/2026/11/holiday-expeditions-2026/ . Cette tranche reprend les thèmes du registre précédent, sans nouvelle consultation web ni certification des dates, récompenses ou jalons NMS. Jalons SPEE ORIGINAL. Norme SPEE_NORME_FIDELITE_AAA_V120.md.

## 21 Remnant — candidat HUNTEXP-22 Convoi des vestiges
Thème indicatif : récupération industrielle, manutention gravitationnelle, transport et recyclage.
R01 recevoir contrat; R02 localiser débris; R03 identifier pièces et masses; R04 déplacer cargaison avec outil fictif; R05 charger transport; R06 livrer et recycler; R07 bilan et récompense.
Contrat technique : SalvageId unique, états libre/attaché/chargé/livré/recyclé, masse et capacité, repères véhicule, transaction de transformation avec conservation des quantités selon recette. Tester interruption pendant chargement, inventaire plein, perte véhicule, double livraison. Auditer #437/#462/#466 et annexes économie/véhicules. Récompenses originales proposées : module utilitaire, peinture et trophée industriel.

## 22 Swarm — candidat HUNTEXP-23 Alliance des chasseurs
Thème indicatif : menace spatiale collective et coopération.
S01 briefing; S02 choisir escadrille; S03 préparer flotte; S04 reconnaître anomalie; S05 participer à rencontre collective fictive; S06 valider contribution et secours; S07 bilan interclans.
Contrat : EventId, phase, contribution idempotente, autorité réseau, agrégation distante, fallback solo explicitement distinct, reconnexion et budget GPU. Tester départ tardif, interruption, contribution répétée, récompense de groupe, sauvegarde et retour. Auditer #455/#457/#474 et annexes coopération/flottes. Récompenses originales proposées : emblème, armure et trophée collectif.

## 23 Our Journey Continues — candidat HUNTEXP-24 Chroniques de la Longue Chasse
Thème indicatif : rétrospective historique et exploration.
J01 consulter archives; J02 choisir époque; J03 revisiter site; J04 retrouver équipement historique; J05 rejouer défi; J06 constituer collection; J07 exposer et clôturer.
Contrat : ArchiveEntryId, source et continuité, AssetVersion, instance de rejeu isolée, RewardId stable, migration des anciennes sauvegardes. Aucun asset NMS importé; fidélité 1:1 pour les objets officiels AVP, variantes originales séparées. Tester rejeu sans mutation du canon, déblocage unique et compatibilité 2D/3D.

## Consolidation des identifiants
NMS 01–16 → HUNTEXP-01–16; NMS 17–20 → HUNTEXP-18–21; NMS 21–23 → candidats HUNTEXP-22–24. HUNTEXP-17 reste alias historique Redux de HUNTEXP-02, pas famille indépendante. 21 concepts historiques moins 1 alias = 20 familles; 3 candidats portent la cible à 23 familles, sous réserve de déduplication du code et des autres annexes. Ne pas modifier les IDs existants ni additionner aux 1448 fiches avant validation.
23 expéditions rapprochées au niveau thématique, 161 jalons SPEE proposés cumulés. Aucun audit exhaustif des jalons/récompenses NMS, aucun test runtime ni fusion.

## Porte de sortie vers audit code
Pour chaque famille relever SHA, chemin, symbole, test, PR, fiche et statut. P0 : sauvegarde isolée, transfert, récompenses, autorité des instances. P1 : EVA, construction navale, manutention et coopération. P2 : archives, records et cosmétiques. Une mention documentaire ne prouve ni présence ni absence. Préserver 2D/3D/PIT/RTS.

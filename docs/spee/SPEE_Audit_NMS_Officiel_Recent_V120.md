# SPEE V12 — Audit officiel NMS, tranche récente

Source primaire consultée le 24/12/2026 : https://www.nomanssky.com/release-log/ . Lecture des résumés officiels, pas des notes intégrales. Les numéros de familles abrégés ne sont pas un inventaire de patches. Les adaptations ci-dessous sont originales, pas du canon Predator. Les PR sont des pistes historiques, non preuves runtime.

| Version | Mise à jour | Capacités résumées | Rapprochement SPEE | Vérification restante |
|---|---|---|---|---|
| 7.16 | Holiday 2026 | Corrections; reprises Aquarius, Remnant, Our Journey Continues, Swarm | Expéditions; récompenses uniques | Non testé |
| 7.10 | Forsaken | Marchands atypiques, colis, corvettes thématiques, warp continu, iOS | Économie; vol #455/#484; contrats | Warp continu et mobile à vérifier |
| 7.x | Cosmos | Gestion station, alliance, base spatiale, carte système, récupération physique de grandes épaves | Stations; factions; #462 | Autorité station et fret physique à vérifier |
| 6.4 | Swarm | Combat spatial collectif, menace majeure, coopération technologique | Guerres; coopération; #457 | Boss collectif et progression partagée à vérifier |
| 6.3 | Xeno Arena | Combat de compagnons au tour par tour, génétique, défis quotidiens | Compagnons et arènes; #456/#468 | Tour par tour distinct du PIT à vérifier |
| 6.2 | Remnant | Manipulation gravitationnelle de déchets, transport Colossus, modules et recyclage | Véhicules; économie; #437 | Fret physique et recyclage à vérifier |
| 6.1 | Breach | Exploration d'épaves en apesanteur, modules de corvette | Vaisseaux; #462 | EVA et récupération modulaire à vérifier |
| 6.0 | Voyagers | Corvettes modulaires habitables, équipage coopératif | Chantier naval; #473 | Construction habitable et coop à vérifier |
| 5.7 | Beacon | Gestion de plusieurs colonies, améliorations et infestations | Bases; #448 | Autorité multi-colonies à vérifier |
| 5.6 | Relics | Fossiles assemblables et gardiens de pierre | Archéologie; souterrains | Assemblage et exposition à vérifier |
| 5.50 | Worlds II | Géantes gazeuses, océans, reliefs et rendu | Univers; fluides; #484 | Géantes gazeuses et profondeur à vérifier |
| 5.25 | Cross-Save | Transfert de sauvegarde et profil console | Persistance; rendu | Conflits de sauvegarde à vérifier |
| 5.20 | The Cursed | Altération de réalité et expédition | Anomalies; campagnes | État alternatif à vérifier |
| 5.10 | Aquarius | Pêche, appâts, skiff, élevage et cuisine | Océans; artisanat | Boucle pêche complète à vérifier |
| 5.0 | Worlds I | Diversité planétaire, eau et nuages | Climat; PCG; #471/#484 | Qualité GPU non validée |

## Priorités de contrôle
P0 : sauvegarde et transactions, transitions de vol, autorité des instances. P1 : EVA, fret physique, corvette habitable, gestion station/colonies, combat de compagnons au tour par tour. P2 : fossiles, pêche, défis et événements. P3 : récompenses cosmétiques et profils matériels. Priorités proposées, pas verdicts d'absence.

## Méthode de consolidation
Chaque capacité reçoit un ID NMS, URL officielle, version, preuve code au SHA, test, PR et fiche SPEE existante. Statuts : NON AUDITÉ, DOCUMENTÉ, PARTIEL PROUVÉ, IMPLÉMENTÉ TESTÉ, ABSENT PROUVÉ, NON APPLICABLE. Une fiche documentaire ne vaut pas implémentation. Ne pas additionner ces lignes aux 1448 fiches. Examiner notes intégrales et anciennes versions dans les prochaines tranches.

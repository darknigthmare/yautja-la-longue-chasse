# SPEE V12 — Coopération, crossplay, cross-save et hubs

Références NEXT, Beyond, Crossplay, Cross-Save. Appliquer obligatoirement SPEE_NORME_FIDELITE_AAA_V120.md. Audit du moteur, sauvegardes et backend avant choix; aucune migration imposée. Les capacités sont proposées, non absences confirmées.

## Coopération
- NET12-NET-01 — Session solo intacte : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-NET-02 — Création et invitation de groupe : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-NET-03 — Autorité serveur et validation : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-NET-04 — Synchronisation positions et actions : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-NET-05 — Passagers en vol et changement de scène : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-NET-06 — Chasses collectives et contribution : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-NET-07 — Reconnexion et reprise : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-NET-08 — Gestion latence et interpolation : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-NET-09 — Permissions et expulsion : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-NET-10 — Tests deux clients : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.

## Cross-save
- NET12-SAVE-01 — Schéma versionné : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SAVE-02 — Export et import vérifiés : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SAVE-03 — Synchronisation optionnelle : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SAVE-04 — Conflits de versions : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SAVE-05 — Journal idempotent : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SAVE-06 — Sauvegarde atomique : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SAVE-07 — Migration 2D/3D explicite : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SAVE-08 — Restauration et corruption : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.

## Hubs et partage
- NET12-SOC-01 — Conseil interclans : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SOC-02 — Visite de bases : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SOC-03 — Partage de plans : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SOC-04 — Coordonnées et découvertes : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SOC-05 — Expéditions collectives : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SOC-06 — Modération et confidentialité : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SOC-07 — Droits de propriété : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.
- NET12-SOC-08 — Mode privé et hors ligne : définir contrat de données, droits, état observable, refus, interruption, reprise, tests solo et deux clients; preuves et rollback.

## Contrats
Autorité serveur pour mutations partagées, IDs stables et révisions, validation des entrées, limitation de débit, aucune confiance dans récompenses client. Propriété et inventaires séparés, transactions idempotentes, intérêt spatial et snapshots/deltas, prédiction uniquement si justifiée. Ne pas partager secrets ni données privées. Crossplay seulement entre plateformes réellement testées; cross-save avec résolution explicite des conflits. Parcours : invitation→embarquement→FTL→chasse→extraction→reconnexion→bilan; partage de plan sans duplication de propriété. Aucun test runtime effectué.

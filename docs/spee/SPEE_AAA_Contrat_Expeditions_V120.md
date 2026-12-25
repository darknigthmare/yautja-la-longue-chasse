# SPEE V12 — Contrat technique des expéditions

Source fonctionnelle : https://www.nomanssky.com/expeditions-update/ et annonce expédition 23. Norme SPEE_NORME_FIDELITE_AAA_V120.md. Réutiliser moteur de quêtes, grandes chasses et transactions. Architecture proposée, non implémentée.

### EXPTECH-1
Identité : ExpeditionId stable, revision et RunId distinct pour chaque Redux.

### EXPTECH-2
Définition : phases, jalons, dépendances, conditions et récompenses versionnés.

### EXPTECH-3
Départ : seed et état initial contrôlés; sauvegarde isolée ou branche de campagne explicite.

### EXPTECH-4
Jalons : ordre libre sauf dépendance déclarée; validation de solvabilité.

### EXPTECH-5
Checkpoints : journal atomique, reprise après interruption.

### EXPTECH-6
Transfert : manifeste autorisé, validation de capacité, aucune duplication.

### EXPTECH-7
Récompenses : clé profil/expédition/récompense; rejouabilité sans double déblocage.

### EXPTECH-8
Communauté : agrégats autoritaires si réseau disponible, fallback solo explicite.

### EXPTECH-9
Calendrier : fenêtres UTC et mode archives permanent proposé, distinct du modèle NMS.

### EXPTECH-10
Redux : variantes de difficulté et durée, même identité de récompense.

### EXPTECH-11
Fin : bilan et conversion/export explicites, aucune écrasement de campagne.

### EXPTECH-12
QA : tester interruption, concurrence, reprise, changement de version et retour campagne.

Aucun test runtime effectué. Rapprocher les 21 concepts historiques par ID et preuve avant toute création de mission.

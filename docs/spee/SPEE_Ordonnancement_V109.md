# SPEE V10.9 — Ordre des travaux pour Codex

**Premier lot à reprendre dans le jeu, A01.** L’audit documentaire est disponible. La clôture nécessite la liste des écarts sur la révision choisie, des essais de référence plus larges et la qualification des ressources retenues. H01 reste bloqué pour un raccordement à la version actuelle de Base. Ce blocage n’empêche pas de préparer l’isolation du menu.

[tickets.csv](tickets.csv) comporte les quinze tickets de [V8.9](SPEE_Tickets_Codex_V89.md) et dix propositions d’extension. Les lignes sont ordonnées pour qu’aucun prérequis ne se trouve après son consommateur. Les numéros de tickets sont locaux au dossier. Aucune issue GitHub n’est ouverte automatiquement.

## 1. Ordre de référence

| Jalon | Tickets | Dépendance décisive | Démonstration attendue |
|---|---|---|---|
| M0 | A01 | Dépôts et sources figés | [G00](SPEE_G00.md) actualisé. Tests natifs rejoués, problèmes attribués, exclusions et droits des éléments P0 identifiés |
| M1 | A02 et H01, puis H02 et J01 | Sélection du mode et catalogue éprouvés avant l’écriture SPEE | Démarrage sans SPEE, annulation pendant le chargement, retour au menu et sauvegardes témoins intactes |
| M2 | B01 | H02 connaît le repère et son numéro de version | Erreur locale aller-retour mesurée, tests aux pôles et à l’antiméridien |
| M3 | C01 et I01 | Les tuiles ont un propriétaire. L’inventaire et le catalogue sont épinglés | Sol impraticable tant que la collision manque, rapport d’import et de provenance par fichier |
| M4 | D01 | Un pilote, une coque et un point d’amarrage valides | Du hangar au siège par le sas, annulation, retour à pied, essai de double prise de commande |
| M5 | E01 | Corps de référence complet dans une unité partagée | Passage équipé, casque ajusté, vues avant, profil, arrière et trois quarts. Inventaire stable au changement de vue |
| M6 | D02 et F01 | Le vol dépend de D01 et du terrain, le déplacement dépend de E01 et du terrain | Pose sur surface déclarée sûre. Marche, branche, réception et caméra sans double contact |
| M7 | F02 | D02 et F01 sont compatibles sur une même carte | Reconnaissance, renoncement, rapport, retour à la même coque puis au porteur. Aucun crédit historique |
| M8 | J02 | F02 et J01 validés sur la même révision | Vingt alternances, reprises, témoins PC et mobile, captures, écarts et verdict par profil |
| M9 | G01 | M8 examiné avant d’étendre la simulation | Population et événements reproductibles. Zéro progrès hors temps actif |

**Vocabulaire.** Le lot G01 de V5.0 correspond à la cohabitation de M1. Le ticket G01 de V8.9 correspond à la simulation de M9. De même, le blocage B01 de V5.0 concerne les classeurs alors que le ticket B01 concerne le globe. Les désignations I01 à I07 de V8.0 étaient des jalons. Les étiquettes du CSV utilisent exclusivement les tickets V8.9 et les extensions X de V11. Le prérequis J02 ajouté au ticket G01 matérialise l’ordre de V9.0. Les liens ne donnent aucune durée de développement.

## 2. Travaux pouvant avancer ensemble

- Après A01, **A02** possède la frontière du menu et du cycle de vie, **H01** possède les données hors ligne. Les deux utilisent une interface réduite. Dans le dossier de référence, aucun écran actif ne reçoit une seconde boucle graphique.
- Après A02 et H01, **H02** possède la sérialisation des instantanés SPEE. **J01** observe le résultat et suit chaque lot jusqu’à M8. Après H01, **I01** peut préparer ses manifestes indépendamment des coordonnées de B01.
- Le passage terrain par B01 et C01 rejoint la préparation de la coque en D02, et celle du corps en F01. Un ajustement de capsule doit être contrôlé à la fois sur un seuil de cabine et au contact d’une branche.
- Les changements touchant `GameClient.tsx` ou `IslesModeV1.tsx` sont à regrouper par propriétaire. Relire les [branches en cours](branches.csv) avant d’ouvrir le travail sur ces composants. La liste constitue un relevé daté.

L’ordre des scénarios dans un ticket réunit ses essais directs et ceux des critères dont il est responsable. Un scénario peut contrôler plusieurs lots. Enregistrer en premier la part exécutable. Rejouer le scénario complet à la jonction de ses dépendances et relever chaque cas encore non éprouvé. La présence d’un scénario d’extension dans un ticket P0 ne rend pas obligatoire l’intégralité de l’extension pour P0.

## 3. Premier ordre de travail prêt à reprendre

> Sur une copie isolée du jeu, relever le SHA de départ, actualiser la liste des PR et comparer les références de G00. Lire les consignes du dépôt, la Bible native, le fichier PROGRESSION et la matrice. Rejouer le témoin historique avant de modifier un seul composant. Consigner les divergences par rapport au relevé, les échecs préexistants et les ressources P0 dont l’usage est établi. Vérifier la révision du catalogue qui passe les contrôles. Maintenir les données du jeu en lecture seule. Rendre un verdict A01 et le périmètre précis du premier changement A02.

**Préparation A02.** Prévoir une branche propre avec un point d’entrée facultatif, un contrôle de disponibilité et une action de fermeture, avant de charger un monde. Utiliser un profil temporaire. Par défaut, ni import du moteur expérimental, ni requête de fichier SPEE, ni objet de sauvegarde SPEE. Après activation explicite, tracer l’ouverture et l’annulation du chargement. À la sortie, comparer les écouteurs, les tâches, les ressources et les clés au relevé de départ. Le menu historique reprend le focus, y compris au clavier et sur écran tactile.

| Cas de A02 | Manipulation à prévoir | Condition d’arrêt |
|---|---|---|
| Drapeau absent ou inactif | Démarrage à froid puis chargement d’une campagne témoin | Régression du menu, téléchargement imprévu ou nouvelle clé |
| Activation interrompue | Ralentir le chargement, sortir puis laisser arriver la réponse tardive | Affichage tardif, son persistant ou action résiduelle |
| Échec d’initialisation | Simuler une ressource indisponible | Écran bloqué ou sauvegarde historique touchée |
| Alternances | Rejouer vingt fois avec instrumentation J01 | Accumulation de contextes, d’abonnements ou d’instances |

Décrire le diff de chaque branche, les commandes réellement exécutées et les points non vérifiés. Une interruption doit conserver un chemin de retour. La décision de fusion reste distincte de l’ouverture de la demande de revue.

## 4. Extensions après la reconnaissance

| Lot | Tickets proposés | Règles à préserver |
|---|---|---|
| P1 | X01 actions et armes, X02 admissibilité, X03 prise et soute | Développer X01 et X02 séparément. X03 exige une décision d’éligibilité et une seule attribution |
| P1 | X04 compagnon, X05 soin, X06 capteur | Un propriétaire, une consommation, une position de reprise. Le refus et la perte de liaison sont des cas normaux |
| P2 | X07 atelier, X08 cérémonies et mandats, X09 variantes et montures | Ne pas déduire une identité d’une teinte, ni l’alignement d’une alerte. Tester la latéralité et les supports |
| P3 | X10 destinations | Préparer une destination à la fois. Refaire provenance, pose, sauvegarde et retour. Garder les continuités séparées |

I01 garde la responsabilité des exports même lorsque les modèles de [V10.7](SPEE_Production_Modeles_V107.md) sont destinés à une extension. Les 56 travaux de production ne constituent ni 56 tickets supplémentaires ni un décompte de modèles terminés.

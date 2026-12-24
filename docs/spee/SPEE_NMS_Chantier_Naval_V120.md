# SPEE V12 — Chantier naval et vaisseaux habitables

Référence fonctionnelle : Voyagers, Endurance, Orbital, Breach, Cosmos (https://www.nomanssky.com/release-log/). Réutiliser #428–431, #435, #457, #466, #473, V87/V89 et ShipBoardingV1. Recontrôler branches et code. Les tickets sont des exigences à rapprocher du runtime, non des absences confirmées.

## Architecture
Catalogue immuable de pièces avec ID Base, provenance, continuité, sockets, enveloppe collision, masse, consommation/production, compatibilités et ressources graphiques. Instance de coque avec propriétaire, modules installés, état d'usure, inventaire et révision. Graphe de connexions structurelles, électriques et de circulation; vérifier accès au cockpit, intégrité structurelle, énergie et évacuation avant validation. Les valeurs sont des paramètres de jeu, pas des mesures canoniques. Éditeur avec prévisualisation, rotation, accrochage, annulation, coût et validation atomique. Ne jamais modifier les coques officielles de référence pour autoriser une combinaison originale : créer une variante distincte.

## Coques et structure

### SHIP12-HULL-01 — Coque principale
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-HULL-02 — Nez et cockpit
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-HULL-03 — Ailes repliables
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-HULL-04 — Quille
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-HULL-05 — Blindage
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-HULL-06 — Train d'atterrissage
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-HULL-07 — Connecteurs structurels
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-HULL-08 — Peinture et gravures
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

## Systèmes fonctionnels

### SHIP12-SYS-01 — Réacteur
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-SYS-02 — Propulsion
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-SYS-03 — FTL
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-SYS-04 — Bouclier
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-SYS-05 — Camouflage
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-SYS-06 — Capteurs
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-SYS-07 — Canons plasma
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-SYS-08 — Harpon et filet
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-SYS-09 — Support vital
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-SYS-10 — Distribution électrique
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-SYS-11 — Navigation
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-SYS-12 — Autodestruction
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

## Modules habitables

### SHIP12-ROOM-01 — Passerelle
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-02 — Quartiers
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-03 — Armurerie
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-04 — Forge
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-05 — Salle des trophées
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-06 — Infirmerie
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-07 — Atelier prothèses
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-08 — Stase
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-09 — Confinement biologique
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-10 — Chenil
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-11 — Écurie
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-12 — Soute
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-13 — Hangar
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-14 — Capsules
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-15 — Sas
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-16 — Salle rituelle
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-17 — Mausolée
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-18 — Prison
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-19 — Réacteur
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-ROOM-20 — Salle de guerre
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

## Chantier et exploitation

### SHIP12-YARD-01 — Inspection
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-YARD-02 — Assemblage
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-YARD-03 — Validation structurelle
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-YARD-04 — Calcul masse et énergie
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-YARD-05 — Achat
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-YARD-06 — Capture
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-YARD-07 — Réparation
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-YARD-08 — Démantèlement
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-YARD-09 — Remorquage
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-YARD-10 — Essai en vol
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-YARD-11 — Sauvegarde de plans
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-YARD-12 — Transfert de cargaison
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

## Vie embarquée

### SHIP12-CREW-01 — Affectation équipage
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-CREW-02 — Déplacement en vol
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-CREW-03 — Passagers
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-CREW-04 — Loyauté
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-CREW-05 — Blessures
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-CREW-06 — Secours
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-CREW-07 — Pressurisation
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-CREW-08 — EVA
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-CREW-09 — Évacuation
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

### SHIP12-CREW-10 — Décontamination
- Gameplay : interaction physique ou commande depuis le poste approprié; préconditions de propriété, accès, compatibilité et état; retour visuel et sonore; refus explicite.
- Assets : modèle multi-angle, collision, sockets, matériaux, variantes intacte/usée/endommagée si applicable; source film/jeu/comic ou ORIGINAL.
- QA : installation ou accès, utilisation normale, panne ou refus, sauvegarde/reprise, retrait ou réparation sans duplication. Pour une salle, tester portes, circulation et poste fonctionnel; pour une pièce, tester raccord et effet réel sur le vaisseau.

## Variantes de référence
1987 et 1719 : conserver les coques déjà représentées, vérifier silhouette et pièces mobiles. Predator 2 : salle des trophées indépendante. AVP 2004 : vaisseau mère et capsules. AVPR : scout et transport biologique. Predators : Super Predators et réserve. The Predator : appareils Fugitive et adverses. Killer of Killers : appareil 1942 et armes spécifiques. Badlands : recensement scène par scène. Ne pas inventer dimensions ou intérieurs canoniques. Chasseur en U non sourcé et échelle duel ×3,3 restent des limites à traiter. Clan Ship composite conservé comme original.

## Tranches verticales
A: coque existante → inspection → modification d'un module → essai → reprise. B: chantier → assemblage original → validation → achat → entrée physique. C: intérieur → poste → déplacement en vol → sas → EVA → retour. D: duel → avarie → abordage → capture → remorquage → réparation. E: équipage → stase/confinement → incident → secours → bilan. Chaque tranche exige tests de refus, interruption, régression 2D et preuves navigateur. Pas de fusion ni déploiement automatique.

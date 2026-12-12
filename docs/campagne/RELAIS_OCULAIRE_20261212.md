# Relais oculaire en consultation

À la Maison des soins du clan ou au poste médical du vaisseau personnel, sélectionner **Œil gauche** ou **Œil droit**. Le schéma clinique montre le côté du chasseur, indépendamment de son orientation. Il remplace l’aperçu des membres pendant cet examen. Une légende écrite accompagne chaque forme.

| Dossier | Schéma à l’atelier |
| --- | --- |
| Œil naturel | Iris et état enregistré, y compris si la vision est diminuée |
| Œil perdu sans reconstruction | Emplacement vide en pointillé |
| Relais posé | Optique cerclée et connecteur |
| Relais endommagé | Optique barrée et demande de réparation |
| Stabilisation seule | Mention « État stabilisé · soins à poursuivre » tant que la réparation reste nécessaire |

Un dossier absent, étranger, invalide ou créé dans une version ultérieure ne fournit aucun schéma. Avec un dossier valide, seul un relais effectivement inscrit apparaît. La consultation n’accorde aucune capacité. La pose volontaire conserve le devis et le consentement au pavillon du clan. Les soins essentiels restent gratuits aux deux postes.

Le [dessin SVG](../../app/game/PlayerOcularDiagramV1.tsx) est une création originale pour l’interface de la campagne. Les [références des modèles](../../app/game/systems/playerProstheticsV1.ts) conservent leur statut `reference-only`. Le visage du personnage ne change pas. Un vrai raccord facial demandera des repères anatomiques propres aux corps, poses et masques.

## Vérification

- [Tests du dossier et du rendu](../../tests/player-prosthetics-visual-v1.test.mjs). Les cas préparés vérifient les deux côtés, la pose, le dommage, la stabilisation, la réparation et la relecture. Ils ne créent aucun événement de blessure dans une chasse.
- [Essai Chromium de l’atelier](../../scripts/qa-player-prosthetics-legs-v1.mjs). Lors du contrôle du devis volontaire, vérifier que l’œil naturel gauche est visible et qu’aucun relais anticipé n’apparaît.
- En jeu, vérifier la lisibilité à petite largeur et le retour à l’aperçu d’un membre en quittant l’examen de l’œil.

La reproduction artistique 1:1, le raccord au visage et un déclencheur de blessure oculaire en chasse restent ouverts.

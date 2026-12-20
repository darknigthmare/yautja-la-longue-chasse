# SPEE V9.7 — Prothèses et blessures persistantes

Statut : conception, aucun code modifié ni test runtime exécuté. 18 décembre 2026.

## Sources natives relues
- Yautja Base : 32018b8d4240b2ec550cffc3c40d43a3d111c01f.
- La Longue Chasse : d9d23e0ecc69d9c695de9da8afa4c85cd1298189.
- [Bible V180](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/docs/customisation-yautja-v180-bible.md) : six emplacements anatomiques leftArm, rightArm, leftLeg, rightLeg, leftEye, rightEye. Option none pour chacun. Membres : clan-forged, bionic-hunter, field-repair, relic. Yeux : optic-replacement, clan-sensor. Absence de cyberneticsV180 = naturel. Noms et découpes originaux du projet, Bionic Predator référence officielle de reconstruction rare. V180 cosmétique, C7 à produire, dos technique non 1:1. Ne pas modifier le comportement natif.
- README : 540 unités V180 à produire ou valider, toutes catégories confondues. Excel non lu.

## Contrat proposé
InjuryState : instanceId, anatomicalSlot, severity, status, onsetGameTick, treatmentId, scarId. ProsthesisInstance : instanceId, definitionId, slot, morphologyId, condition, attachmentRevision, appearanceId. Séparer identité, représentation et statistiques. Pas de diagnostic médical réel : simulation fictive.

## Parcours
Blessure temporaire → soins de terrain → évaluation au centre médical → choix volontaire de reconstruction si applicable → atelier/forge → adaptation → entretien. Aucun retrait imposé de membre. Mode cosmétique disponible indépendamment des blessures. Pas de gain gratuit de force ou de vitesse ni avantage PvP. Coûts et conditions d'honneur à équilibrer; pas de seuil canon inventé. Medicomp stabilise selon profil; réparation mécanique distincte. Prévoir annulation, ressources réservées puis consommées une seule fois à validation, sauvegarde atomique. Pas de progression hors ligne par défaut.

## Production
P0 : Jungle Hunter, bras gauche/droit, option naturelle, atelier de test, soins Medicomp. P1 : jambes et yeux, Bionic, cicatrices, compatibilité armures. P2 : autres morphologies, prothèses originales, réparation et quêtes. Modèles indépendants par gabarit incompatible; vérifier raccord peau, pivot coude/genou, sockets armes, IK, collisions, silhouettes face/profil/dos, FPS/TPS. Références PHG Bionic et films 1987/1990 pour soins; ne pas assimiler accessoires commerciaux et canon film. Aucun asset physique validé.

## Critères ouverts
- PRO97-01 — Préserver les six slots et leurs IDs natifs : ouvert.
- PRO97-02 — Conserver option naturelle et absence de champ : ouvert.
- PRO97-03 — Séparer cosmétique et fonctionnalité : ouvert.
- PRO97-04 — Vérifier latéralité anatomique : ouvert.
- PRO97-05 — Compatibilité par morphologie : ouvert.
- PRO97-06 — Raccord peau et armure sans trou : ouvert.
- PRO97-07 — Articulations et IK cohérentes : ouvert.
- PRO97-08 — Sockets armes et accessoires : ouvert.
- PRO97-09 — Soins de terrain et atelier distincts : ouvert.
- PRO97-10 — Choix volontaire et annulation : ouvert.
- PRO97-11 — Transaction de ressources idempotente : ouvert.
- PRO97-12 — Persistance blessures et cicatrices : ouvert.
- PRO97-13 — FPS/TPS sans duplication : ouvert.
- PRO97-14 — Aucun avantage PvP ni régression historique : ouvert.
- PRO97-15 — Preuves multiangles, tests et provenance : ouvert.

Blocages : Excel, inventaire physique, droits, références multiangles, tests runtime. Prochaine passe V9.8 pièges et technologies.

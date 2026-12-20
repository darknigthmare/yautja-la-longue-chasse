# SPEE V11.0 — Dossier de préparation consolidé

**Yautja — La Longue Chasse · 20 décembre 2026**

La prochaine démonstration recherchée est un trajet aller-retour à Verdant. Le joueur quitte le hangar du Clan Ship dans son appareil personnel, observe la faune au sol et revient avec un rapport unique. Il doit pouvoir s’interrompre à chaque transition et retrouver le même équipement. **Le dossier prépare cette démonstration. Le jeu reste dans son état historique.**

## État de décision

| Objet | Résultat du relevé | Suite |
|---|---|---|
| Référence du jeu | [7cf80860](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/7cf808603b674328b0146d313f4cbb0ee981ba26), [version du contenu V112, distribution 1.6.1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/buildInfo.ts#L2) | Comparer la révision retenue pour le premier changement avec les sources d’audit |
| Classeurs | 9 lus, 239 feuilles, 19 271 lignes renseignées avec en-têtes et historiques. 246 lignes R7 extraites | Conserver la date du relevé de chaque classeur. Revoir les 71 associations R7 principales |
| Code et données | 73 repères dans 48 fichiers. 236 lignes de correspondances et de contexte pour Base | Utiliser le code natif pour les comportements. Les notices partagées documentent les identités |
| Ressources | 322 fichiers contrôlés, dont 80 GLB. 17 sources Blender vérifiées en complément | Sélectionner les ressources autorisées, mesurer les appuis et valider les montages |
| Jeu historique | 97 tests du dépôt et 9 contrôles complémentaires réussis dans des copies ciblées | Rejouer les suites complètes sur un environnement du jeu avant clôture de A01 |
| Catalogue partagé | [77621eb9](https://github.com/darknigthmare/Yautja_Base/tree/77621eb9bcbe4db638edba7af91d1156cb71c1f1) échoue sur 130 erreurs. [f25ac689](https://github.com/darknigthmare/Yautja_Base/tree/f25ac689b62e9188aec6c489f7aac46fa9195203) reproduit l’ancien export et passe 12 tests sur 12 | Tester le repli hors ligne. Garder H01 bloqué pour l’export actuel |
| SPEE | 150 critères ouverts, 65 scénarios préparés. Aucune mesure de jeu SPEE | Joindre les preuves dans la [matrice](SPEE_Matrice_V11.xlsx) avant validation |

**Décision pratique.** La préparation du menu facultatif peut être étudiée indépendamment du catalogue. Le démarrage de la production 3D exige encore la sélection de l’appareil, la qualification des droits et la mesure d’un trajet témoin. Les deux moteurs doivent cohabiter. Aucune conversion automatique de profil ni écriture de progression croisée.

## Parcours à prouver

| Étape | Ce que voit ou fait le joueur | Invariant à enregistrer | Essais |
|---|---|---|---|
| 1 · Menu | Commencer normalement, puis choisir le mode expérimental et l’annuler | Mode natif par défaut. Aucune ressource expérimentale tant que l’option reste inactive | QA-003 à QA-006 |
| 2 · Hangar | Marcher vers l’appareil autorisé, franchir le sas, rejoindre le siège | Identifiants séparés du clan et de la coque personnelle. Une seule commande de pilotage | QA-015 |
| 3 · Descente | Choisir Verdant, tenter un secteur impraticable puis chercher un dégagement | La collision du terrain et la pente réelle gouvernent la pose. Conserver la soute | QA-013, QA-014, QA-016 |
| 4 · Reconnaissance | Sortir, franchir un obstacle et observer depuis un appui stable. Comparer les vues avec et sans masque | Un seul avatar. La végétation et le relief masquent réellement la vue. La perception reste distincte du camouflage | QA-017, QA-018, QA-026 à QA-035 |
| 5 · Retour | Retrouver la rampe, remonter en orbite, se réamarrer et déposer le rapport | Le même appareil revient avec le même équipement. Renoncer au combat demeure un résultat valide | QA-019, QA-061 à QA-063 |
| 6 · Reprise | Quitter et reprendre avant et après chaque transition, revenir au jeu historique | Un reçu, aucun gain répété, aucun changement des deux profils historiques imputable à SPEE | QA-005, QA-006, QA-009, QA-020, QA-022 à QA-025 |

La scène libre et l’archipel sont deux terrains d’essai indépendants. La graine commune ne permet pas de reporter les coordonnées de l’un sur l’autre. La fidélité visuelle demandera le rapprochement de références par œuvre et des vues capturées en situation. Toute face reconstruite, toute pièce provisoire et tout angle non vérifié restent identifiés.

## Comment reprendre

1. Lire [G00](SPEE_G00.md) et [l’ordre de réalisation](SPEE_Ordonnancement_V109.md). Comparer les neuf demandes de fusion relevées et les révisions actuelles. Une branche ouverte ne prouve aucune intégration.
2. Actualiser le témoin [historique](SPEE_Baseline_Historique.md). Comparer A01 à la liste des blocages. Ne jamais présenter le résultat des tests du jeu comme une validation de SPEE.
3. Préparer A02 avec le [prompt de reprise](SPEE_Prompt_Astra.md). Utiliser un profil temporaire. H01 reste une branche distincte. La suite passe par H02 puis J01.
4. Mettre à jour la Bible SPEE, la matrice, le registre des décisions et les preuves à chaque livraison. Conserver la différence entre les mesures observées et les objectifs. Décrire toute modification de périmètre.

## Historique et vérification

Le point de départ est `SPEE_Dossier_V10_0.zip`, 341 121 octets, SHA-256 `11b5187141219507f205fa6a32fda0714597da5b954c21286ef0d0ad6d81ee4e`. Ses 108 documents sont conservés dans le même répertoire. Quatre reçoivent une note V11 en fin de fichier. Les notes anciennes restent des constats datés. V11 précise l’état actuel sans réécrire les preuves historiques. Le projet de jeu, ses deux classeurs de pilotage principaux et le catalogue commun restent inchangés par cette livraison documentaire.

Le [sommaire](README.md) relie les dix livraisons V10.1 à V11.0, les registres et les outils. L’archive contient des références aux fichiers de jeu et une procédure de contrôle. Les modèles, images, sons, données de sauvegarde et dépendances du jeu ne sont pas inclus.

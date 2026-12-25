# SPEE V12 — Audit statique P0, tranche 01
Référence main e20fdbfb740b69dffa328ccc69da496baacad08c, fusion #474. Lecture réelle via GitHub des fichiers ci-dessous; aucun test exécuté. Statut PRESENT STATIQUE ne signifie pas testé. Branches ouvertes non incluses.

## AUD-01 stockage
app/game/spee/storage.ts (blob d39ada9fc45a419f707e04bca50ca30468dad7c2).
- PRESENT STATIQUE : IndexedDB yautja.spee, slots par profil, schéma spee/save-v1, catalogue v6, migrations v1–v5, SHA-256 canonique, limite 512 Kio.
- PRESENT STATIQUE : commit compare les octets attendus, transaction readwrite, rotation previous, file serial, structuredClone, refus autosave après changement de slot.
- PRESENT STATIQUE : previewImport/importCopy avec nouvel ID, previousCopy, exportSave; refus profil/catalogue incompatibles.
- PARTIEL PROUVÉ pour objectif Omega : ce module isole explicitement campagne/Isles/PIT/clan-war et ne fournit pas transfert de récompenses inter-mode. Ne pas supprimer isolation; chercher pont ailleurs avant verdict global. SHA-256 détecte corruption, ne prouve pas autorisation.
- Risque à mesurer : plafond 512 Kio avec univers persistant; ne pas augmenter sans budgets et migration.
- QA : conflit deux onglets, quota, corruption, version future, import annulé, interruption transaction, restauration backup.

## AUD-02 campagne
app/game/save.ts (blob f3db07a26dbf41fc2ea8a61650ea77dbcd948870), imports seulement inspectés : normalisation journal planétaire, garde cargo, identité apparence V3, acquisition V89, boarding journal V2 et resume V4, récompenses coop, honneur, prothèses. Indices de réutilisation, pas preuve de branchement complet. Lire corps et tests avant modifier.

## AUD-03 orchestration
app/game/spee/Expedition.ts (blob d0b1c5a7c1d1fa2f00f413ea685523c04679fe3c), début inspecté : sessions chasse, ruines, camps, missions, climat, événements, montures, chiens, villes, duels, avaries, récupération et siège. Ne pas créer de second orchestrateur. Persistance individuelle de ces sessions à vérifier.

## AUD-04 transition
app/game/spee/pilotTransition.ts (blob c4c26c1aef2bda46abbf3d2aa100c1620b0770e0).
PRESENT STATIQUE : enterAtmosphere conserve position, cap, tangage, roulis et vecteur ENU; valide finitude et limites. leaveAtmosphere refuse à pied/atterrissage/rappel; plafonne altitude à 20 millions et vitesse à SKIFF_LIMIT. Continuité exacte limitée par ces plafonds intentionnels; tester seuils, dérive latérale, aller-retour et reprise. Pas preuve de continuité universelle hors Terre.
## Axe contenu
app/game/spee/Deployment.ts (blob c2a32e3cdf6d04723aa3b0ea945c9ff4e8f47649), extrait : capsule procédurale Three.js, portes, harnais, balise, treuil, projection d'atterrissage, 40 instances d'échappement et 126 particules poussière. Présence graphique statique; aucune certification 1:1 sans provenance Base et comparaison visuelle. Ne pas remplacer avant inventaire des variantes. 
## Suite
Rechercher tests storage/pilotTransition et ponts de sauvegarde; lire simulation, hull et journaux. Priorités proposées P0, aucun absent global prouvé, aucun merge ni déploiement.

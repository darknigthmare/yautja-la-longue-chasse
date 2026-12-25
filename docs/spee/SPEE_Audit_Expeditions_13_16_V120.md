# Audit approfondi NMS 13–16 — SPEE V12
Sources officielles consultées le 24/12/2026 : https://www.nomanssky.com/2024/05/expedition-thirteen-adrift/ ; https://www.nomanssky.com/worlds-part-i-update/ ; https://www.nomanssky.com/2024/09/aquarius-update/ ; https://www.nomanssky.com/2024/10/expedition-sixteen-the-cursed/ ; https://www.nomanssky.com/2024/11/holiday-2024-expeditions/ .
Correspondances HUNTEXP-13 à 16. Jalons SPEE ORIGINAL, pas transcription exhaustive NMS. Norme SPEE_NORME_FIDELITE_AAA_V120.md.

## 13 Adrift — HUNTEXP-13 Le secteur silencieux
29/05/2024, univers alternatif sans commerce ni PNJ habituels, stations abandonnées, départ Iapezuk, faune hostile, communications brouillées. Récompenses : Iron Vulture, frégate spectrale, compagnon Gnawing Scuttler, peinture et éléments d'épaves.
SPEE : A01 déploiement isolé; A02 diagnostic; A03 refuge autonome; A04 explorer station désertée; A05 retrouver signal; A06 récupérer coque originale; A07 extraction. Contrat : WorldVariantId isolé, désactivation des services uniquement dans instance, économie autonome de secours, ressources accessibles sans marchand. Tests : aucun PNJ commercial parasite, sauvegarde principale inchangée, retour possible. Auditer #462/#466/#473.

## 14 Liquidators — HUNTEXP-14 Protocole Wolf
Worlds I 5.0 : combat de hordes biologiques, objectifs collectifs, trophées et armure arthropode, modules de Minotaur Liquidator. SPEE : L01 mandat; L02 reconnaissance de colonie; L03 identifier castes; L04 secourir survivants; L05 résoudre rencontre de ruche; L06 contribuer objectif collectif ou solo; L07 extraction et bilan. Récompenses originales : trophée, armure et module de marcheur compatible. Wolf est référence de style, pas événement canon AVPR. Contrat : HiveId, population agrégée, contribution idempotente, budget de foule, objectifs alternatifs; tester reprise, changement de LOD et récompenses. Auditer #450/#471/#474 et Alien_Base.

## 15 Aquarius — HUNTEXP-15 Les profondeurs
04/09/2024 : pêche, skiff avec stockage froid, appâts, pièges automatiques, cuisine, messages en bouteille et records. Récompenses : tenue de plongée, Lost Angler's Rig, Aquarius Flightpack.
SPEE : Q01 obtenir matériel fictif; Q02 pêcher depuis rive; Q03 explorer en skiff; Q04 identifier espèce rare; Q05 déployer collecteur automatique; Q06 retrouver message et préparer recette fictive; Q07 archiver records et retourner. Contrat : FishSpeciesId, habitat, heure, météo, CaptureId et stockage; récolte automatique bornée par population/capacité, transaction unique, option relâcher. Tester inventaire plein, tempête, reprise et absence de duplication. Réutiliser annexes fluides, faune et véhicules.

## 16 The Cursed — HUNTEXP-16 Le masque brisé
23/10/2024 : réalité instable, hyperdrive indisponible, déplacements par portails, jauge de stabilité remplaçant dangers habituels, anomalies spectrales et temps perturbé. Récompenses : Boundary Herald, compagnon bioluminescent, cosmétique mandibules, sceau décoratif et effets.
SPEE : C01 détecter anomalie; C02 stabiliser biomask; C03 localiser portail; C04 traverser réseau; C05 analyser voix et indices; C06 résoudre épreuve fictive; C07 rétablir stabilité et extraire. Contrat : graphe de portails solvable, règles d'instance isolées, stabilité bornée, fallback visuel sans flash ni distorsion, voix sous-titrées. Tester sortie sans FTL, reprise au portail, stabilité nulle et retour campagne. Récompenses originales distinctes des presets officiels.

## Redux 2024–2025
Adrift 11–25 décembre 2024; Liquidators 25 décembre–8 janvier 2025; Aquarius 8–22 janvier; The Cursed 22 janvier–5 février. RevisionId distinct et RewardId partagé pour récompenses identiques.
## Bilan
4 concepts existants enrichis, 28 jalons proposés, 16/23 expéditions approfondies et 112 jalons cumulés. Aucun nouveau concept ajouté au total 1448. Listes intégrales des jalons et récompenses NMS non vérifiées. Aucun audit runtime ni fusion.

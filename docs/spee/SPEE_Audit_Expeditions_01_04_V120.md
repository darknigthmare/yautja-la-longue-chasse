# Audit approfondi NMS 01–04 — SPEE V12
Sources primaires : https://www.nomanssky.com/expeditions-update/ ; https://www.nomanssky.com/2021/05/beachhead-expedition-update/ ; https://www.nomanssky.com/2021/09/no-mans-sky-expedition-3/ ; https://www.nomanssky.com/2021/10/no-mans-sky-expedition-4/ ; https://www.nomanssky.com/2021/11/expeditions-revisited/ ; https://www.nomanssky.com/2023/12/holiday-2023-expeditions/ .
Rapprochement vérifié avec SPEE_NMS_Grandes_Chasses_V120.md. Aucun verdict code. Les jalons SPEE ci-dessous sont ORIGINAL, non transcription exhaustive des jalons NMS.

## 01 Pioneers — HUNTEXP-01 Première Longue Chasse
NMS : lancement 31/03/2021, départ partagé, exploration de cinq planètes, commerce, construction, extraction, rendez-vous. Récompenses attestées : Golden Vector, casque doré, jetpack, drapeau et feux d'artifice.
SPEE : P01 briefing et équipement; P02 réparer appareil; P03 découvrir cinq sites distincts; P04 scanner faune/flore; P05 collecter et échanger; P06 installer refuge; P07 rapporter preuve et rejoindre clan. Récompenses originales : emblème, équipement cérémoniel, coque personnalisée. Vérifier #455, #462, #467 et inventaire. Tests : chaque site compté une fois, transfert sans duplication, refuge persistant.

## 02 Beachhead — HUNTEXP-02 Le Signal des Anciens
NMS : 17/05/2021, enquête collective, messages cryptés, monolithes, recherche Myth Beacon, récompense Normandy SR1. SPEE : B01 signal; B02 balises; B03 traduire glyphes fictifs; B04 réunir fragments; B05 contribution collective ou solo; B06 révéler vaisseau original; B07 retour et affectation à flotte. Ne pas importer Normandy. HUNTEXP-17 Archives du vaisseau perdu est une variante Redux de HUNTEXP-02, pas une expédition indépendante. Vérifier #462 et moteur biomask mémoire. Tests : indice manquant avec alternative, contribution idempotente, récompense unique.

## 03 Cartographers — HUNTEXP-03 Cartographes du clan
NMS : 08/09/2021, Gisto Major toxique, exploration locale et réparation spécialisée du vaisseau. Récompenses originales intégrales non vérifiées; Redux 2023 inclut Golden Vector issu d'une autre saison.
SPEE : C01 diagnostic; C02 trouver abri; C03 cartographier habitats; C04 récupérer pièces compatibles; C05 réparer modules; C06 essai au sol; C07 décollage et bilan. Vérifier #466/#467. Tests : ressources accessibles sans vaisseau, réparation atomique, aucune boucle bloquante.

## 04 Emergence — HUNTEXP-04 Les Vers titanesques
NMS : 20/10/2021, Wasan, tempêtes de poussière, sites de vers géants, collecte de preuves et récit de culte. Récompenses attestées : crâne constructible, compagnon ver, cosmétique parasitaire, titres, décorations et effets.
SPEE : E01 repérer traces; E02 scanner colosse; E03 suivre migration; E04 explorer vestiges; E05 résoudre rencontre fictive; E06 rapporter preuve; E07 exposer trophée ou adopter variante compatible. Vérifier #443/#445/#450/#471. Tests : même colosse après streaming, tempête et refuge, trophée unique, compagnon distinct du colosse sauvage.

## Redux
2021 : 01 24/11–07/12; 02 08–21/12; 03 22/12–04/01/2022; 04 05–19/01/2022. Routes et départs modifiés, durée réduite. Modèle SPEE : ExpeditionId stable, RevisionId et RunId distincts, RewardId partagé sauf variante explicitement nouvelle.
## Bilan
4 concepts existants enrichis, 1 doublon de référence identifié (HUNTEXP-17), 28 jalons proposés. Aucun nouveau concept ajouté au total 1448. Les listes intégrales de jalons et récompenses NMS restent à vérifier. Aucun test runtime ni fusion.

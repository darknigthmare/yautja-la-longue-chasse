# SPEE V3.2 — The Isles : migration de l'existant

Statut : spécification, pas de modification du jeu. Sources vérifiées au commit d9d23e0ecc69d9c695de9da8afa4c85cd1298189 ; Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f (recherche The Isles sans résultat, ne prouve pas l'absence).

## Sources primaires
- https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/app/game/data/islesArchipelagoV1.json
- https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/app/game/data/islesLivingWorldV1.json
- https://github.com/darknigthmare/yautja-la-longue-chasse/pull/350
- https://github.com/darknigthmare/yautja-la-longue-chasse/blob/550ceb16100fbabe974af1ec1e0bc63065001926/production/progression-20261214/BILAN.md
- Classeur de 47 feuilles référencé par le bilan : PROGRESSION.xlsx, non inspecté directement.

## Atlas existant
Version 3 du registre, plans du propriétaire 2022–2023. sizeKm [12,12.3], scale 4, tileMeters 2, seed 20261128. Emprise nominale après facteur 4 : 48 × 49,2 km (à confirmer par le constructeur natif), pas une superficie terrestre. 14 entrées principales, chaîne The Shallows (6 cayes, 5 zones), 7 îlots supplémentaires, 3 plateformes en mer, 17 liaisons, 102 zones nommées comptées dans les tableaux zones, hors plateformes. Nihon bonus hors carte, à produire selon registre.

| ID | Nom | Biome | Zones | Pic m (registre relief) |
|---|---|---|---:|---:|
| grayhaven | Grayhaven | quarantaine | 6 | 540 |
| redmesa | Redmesa | désert | 6 | 420 |
| hollowpine | Hollowpine | forêt de pins | 7 | 1850 |
| ember | Ember | volcan | 4 | 1480 |
| calder | Calder | métropole | 17 | 920 |
| steelwater | Steelwater | industriel | 10 | 25 |
| eastbank | Eastbank | commercial | 9 | 180 |
| highland | Highland Isle | lande | 4 | 310 |
| halcyon-cay | Halcyon Cay | tropical | 4 | 90 |
| verdant | Verdant | jungle | 8 | 380 |
| solana | Solana | méditerranéen | 5 | 760 |
| saltmarsh | Saltmarsh | marais | 4 | 6 |
| frost-isle | Frost Isle | toundra | 3 | 680 |
| tallgrass | Tallgrass | savane | 5 | 140 |
| shallows | The Shallows | mangroves/récifs | 5 | 4 |
| ironhook | Ironhook | îlot | 4 | non relevé |
| blackrock | Blackrock | îlot | 1 | non relevé |

Autres îlots : navigator, breakwater, gull-rock, cinder-rocks, little-ember. Plateformes sable-7, sable-9, sable-4. Grayhaven et Redmesa sont les parties nord et sud de l'île 1 dans le plan : ne pas les transformer arbitrairement en îles séparées.

## Réutilisation native
33 lignes de transport, 15 types de transport, 10 types de météo, 11 légendaires dans le registre LivingWorld (ne pas confondre avec les autres registres). Météo déterministe par blocs de 3 heures, effet camouflage et thermique. Préserver les tables de population jour/nuit, prédation, migration, événements, orientation du mobilier, routes maritimes et aériennes. PR350 décrit vent sur faune, tiroirs biomask, bourgs, routes, saisons et relève au repaire. Les tests de la PR mentionnent les réseaux souterrains, égouts, métro, grottes, intérieurs, inondations et visions ; leur couverture runtime 3D n'est pas acquise.

## Migration proposée
1. Importer les JSON natifs en lecture seule, valider références et empreintes. Ne pas dupliquer les définitions dans Base.
2. Vérifier la conversion native des coordonnées et le sens des axes ; appliquer scale une seule fois. Adapter x/z locaux vers ENU puis ECEF à partir d'une ancre géographique fictive approuvée. Aucun placement réel décidé.
3. Conserver les contours, les zones et les hauteurs ; générer maillage et collisions à partir des mêmes données. Pas de nouvelle carte indépendante. Comparer les distances et positions à des captures natives.
4. Adapter les routes, les 33 lignes, les arrêts, horaires et états de météo à un temps partagé ; aucun doublon de véhicule lors du streaming.
5. Relier les systèmes existants d'IA, biomask, honneur, missions, repaire et inventaire par adaptateurs ; ne pas rééquilibrer les stats automatiquement.
6. Importer les souterrains comme graphes de niveaux distincts ; préserver les accès et les liens, valider l'altimétrie et les collisions.
7. Convertir les assets 2D existants en références de production 3D ; un identifiant logique commun, fichiers distincts par représentation. Ne pas déclarer un sprite comme modèle 3D.
8. Prototype Verdant : choix proposé pour tester végétation et locomotion, puis Calder pour densité urbaine, puis Shallows pour mer. Confirmer les zones de pose fictives dans les données avant implémentation.

## Tests d'acceptation proposés
ISL-01 import 102 zones sans perte ni doublon ; ISL-02 facteur d'échelle vérifié ; ISL-03 contours et reliefs comparés ; ISL-04 33 lignes résolues ; ISL-05 météo identique à heure et seed identiques ; ISL-06 états de population conservés ; ISL-07 souterrains accessibles ; ISL-08 inventaire partagé ; ISL-09 sauvegarde aller-retour ; ISL-10 comparaison 2D/3D ; ISL-11 performances ; ISL-12 non-régression native.

## Rectification V3.1 — monde natal
Le bilan du 15 décembre documente dix régions existantes, 20 quêtes chacune : ash-marches, glass-desert, pillar-jungle, luminous-marshes, storm-chain, leviathan-coast, thermal-caves, cold-crown, first-city-ruins, forbidden-reserve. 200 retours sauvegardés rapportés pour le choix 2, dont 80 départs préparés. 253 essais dont 50 interruptions. Ne pas substituer la carte conceptuelle V3.1 à ces identifiants. Le bilan ne démontre ni validation 3D ni campagne continue. Les autres choix restent à vérifier.

## Limites
Pas de test exécuté ici, pas de capture native, pas de lecture directe du classeur, pas de vérification exhaustive des fichiers Base. Aucun changement GitHub. Les plans d'origine restent prioritaires sur les extensions proposées.

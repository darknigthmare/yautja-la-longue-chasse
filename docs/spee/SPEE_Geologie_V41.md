# SPEE V4.1 — Géologie et reliefs
17 décembre 2026 — spécification, non implémentée.

## Sources et priorité
Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Registre relu : app/game/data/islesLivingWorldV1.json. Les altitudes et formes natives priment sur la génération. Terre réelle : DEM géoréférencé sous licence vérifiée, jamais remplacé par une tectonique fictive. Mondes licenciés : contraintes attestées, inconnues explicites. Mondes originaux : génération déterministe.

## Ancrages The Isles
| ID | Sommet m | Formes |
|---|---:|---|
| hollowpine |1850| vallée glaciaire, lac, piémont ; neige 1300, arbres 1000 m |
| ember |1480| stratovolcan, cratère, basalte ; arbres 500 m |
| calder |920| lac de retenue, plaine urbaine, collines est |
| solana |760| calcaire, terrasses, calanques |
| frost-isle |680| glacier, crevasses, moraines |
| grayhaven |540| plateau, cuvette, plaine |
| redmesa |420| mesas, canyons 80–150 m, dunes |
| verdant |380| piton, gorge, cascades |
| highland |310| lande, falaises 80–120 m |
| eastbank |180| crêtes et cuvette |
| tallgrass |140| kopjes et point d'eau |
| halcyon-cay |90| butte, plage, récif |
| steelwater |25| terre-pleins, carrière |
| saltmarsh |6| levées, chenaux |
| shallows |4| cayes, lagons |
Tours Calder maximum 310 m, cheminée Steelwater 120 m, phare 33 m : hauteur bâtie distincte du terrain. Terrasse native 3 m : vérifier le sens dans le moteur avant conversion. Climat très contrasté sur archipel compact : conserver le choix artistique, ne pas prétendre à une climatologie terrestre naturelle sans justification.

## Génération
1. Définir rayon, gravité, âge, flux thermique, niveau marin et régime tectonique. Paramètres inconnus marqués hypothétiques.
2. Distribuer des plaques sur sphère par Voronoï géodésique, vitesse tangentielle ; convergence, divergence, coulissage. Option corps sans tectonique active.
3. Calculer soulèvement et subsidence à basse résolution, croûte, bassins, arcs volcaniques ; bruit multiscalaire borné, jamais seul responsable du relief.
4. Simuler érosion hydraulique et thermique, transport et dépôt, drainage cohérent entre tuiles. Pré-calcul hors runtime ; conserver masse approximative et sorties de bassin.
5. Ajouter glaciation, karst, dunes, cratères selon climat, substrat et histoire. Grottes par volumes locaux SDF, pas par simple heightmap.
6. Appliquer contraintes natives avec zones de transition ; ne jamais déplacer un lieu, route ou portail sans migration explicite. Calculer matériaux selon lithologie, pente, humidité et altitude.
7. Publier terrain, collision, navigation, ressources, habitats et acoustique depuis même version de données.

## Contrat candidat
```ts
interface GeologyProfile { bodyId:string; seed:number; generatorVersion:string; radiusM:number; regime:'active'|'stagnant'|'unknown'; sourceHash:string; }
interface GeologyTile { tileId:string; revision:number; heightDatum:string; elevationM:Float32Array; lithology:Uint16Array; drainage:Uint32Array; caveIds:string[]; }
interface TerrainAnchor { id:string; sourceId:string; positionECEF:[number,number,number]; elevationM:number; toleranceM:number; }
```
Les tableaux sont locaux, les coordonnées globales en double précision. Le datum est explicite. Les bordures de tuiles partagent des échantillons déterministes. Les grottes et falaises surplombantes utilisent des maillages/volumes distincts. Aucune collision issue uniquement du LOD visuel.

## Gameplay
Roche dure : adhérence et escalade selon équipement ; éboulis : bruit et instabilité ; cendres : visibilité et camouflage selon règles existantes ; grottes : acoustique et accès morphologiques ; glace : glisse et crevasses ; minerais : ressources selon lithologie, jamais récompense garantie. Volcanisme et glissements sont événements fictifs déterministes, avec avertissements et routes alternatives. Modifications locales journalisées, pas de simulation tectonique accélérée pendant une partie. Les espèces du lore gardent leurs habitats attestés ; aucune origine planétaire inventée présentée comme canon.

## Budgets et prototype
Candidats à mesurer : calcul géologique global hors ligne, tuiles 256x256 échantillons, cache borné, workers pour génération locale, publication atomique terrain/collision. Prototype Hollowpine–Ember–Redmesa : comparer sommets, profils de pente, vallées, cratère, routes et raccords côtiers aux données natives. Aucun objectif de performance déclaré atteint.

## Critères GEO
GEO-01 source/datum ; GEO-02 déterminisme ; GEO-03 ancrages natifs ; GEO-04 coutures sphériques ; GEO-05 drainage inter-tuiles ; GEO-06 cohérence lithologique ; GEO-07 cavités et surplombs ; GEO-08 collisions ; GEO-09 accès morphologiques ; GEO-10 persistance des mutations ; GEO-11 ressources et habitats ; GEO-12 performances mesurées ; GEO-13 comparaison visuelle multi-angle ; GEO-14 non-régression des routes et missions. Tous à tester.

## Reprise
Inspecter Bible et classeur 47 feuilles, moteur de relief natif et assets ; fixer les tolérances avec preuves. Prochaine V4.2 : hydrologie, bassins, rivières, nappes, marées et océans.

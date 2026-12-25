# SPEE V12 — Audit statique galeries 05
Main e20fdbfb740b69dffa328ccc69da496baacad08c. Six fichiers inspectés (quatre par extraits). Norme SPEE_NORME_FIDELITE_AAA_V120.md. Aucun test exécuté.
## Preuves
- gallery.ts 07518914a5b3d2029ba6bbae21124e5817425d6f : seconde couche praticable, demi-largeur 2,4 m, rampe 12 m, profondeur relative 5,2 m, six sections de 7 m, longueur totale maximale 54 m, plafond de 16 galeries dans le registre. Éboulements aux extensions 3 et 5, marge mur .39 m, entrée axiale, plafond courbe. Pas de chute depuis surface au-dessus du toit.
- exoGalleries.ts 78c2e4c1c50bd462a82dfb0779070caa00a72238 : validation astre et système, intersections capsules/axes refusées, forage à pied avec navette, départ 3 m devant, extension à 3 m du front, déblaiement, protection navette, validation du plancher à .0001 m. Limite de 16 globale au tableau, non par planète. Aucun branchement/intersection autorisé dans ce module. Ne pas confondre galerie linéaire et moteur voxel.
- exoTerrain.ts 4bac4a43b9d7320fab2babcb2e2b84c5133c6ef4 : ancrage géographique, repère tangent, filtrage système/astre, ouverture de rampe, passage et collision via galleryMove; excavation locale rayon 4,2 m.
- exoSurface.ts 95ce2c3a6b0e2f036761f3444879337c96137f8b : actions dig/bore, protection ruines, navette et galeries, perturbation biosphère, déplacement avec état underground, refus monture sous terre, resettleExo et validation sauvegarde. Extraits seulement.
- ExoGround.ts b58a89a0392a400e55d8b740f00752466d521987 : maillage de galerie construit dans repère d'entrée, reconstruction lors extension/éboulement, libération hors résidence, ouverture shader, matériaux ice/volcano/organic/rock. Pas preuve de lumière globale ni occlusion par portails.
- ExoVeinView.ts 8293db770ea98bc08f1fdab24fb9e6ff0f6dc4ce : pools de rendu minerai, commentaire trois draw calls, reconstruction si liste/repère/vision change. Mesurer draw calls effectifs et lire règles extraction.
## Backlog vérifiable
CAVE-A02 P0 : tester entrée axiale, passage au-dessus du toit, bord de rampe, collision mur/front et sauvegarde souterraine.
CAVE-A03 P0 : tester extension, éboulements 3/5, déblaiement, limite 16, refus croisement et absence de mutation au refus.
CAVE-A04 P1 : étudier graphe de chambres et branches versionné, migration sans modifier les galeries historiques; voxel/SDF uniquement si besoin confirmé.
CAVE-A05 P1 : mesurer streaming, mémoire GPU, éclairage local, occlusion par cellules, navigation IA, transitions et accessibilité.
CAVE-A06 P1 contenu : distinguer galeries originales, cavernes naturelles, mines, tanières, ruches Alien, installations Ingénieurs et pyramides Yautja; chaque asset officiel avec ID Base et source scène/page; ne pas transformer matériau organic en ruche canon.
CAVE-A07 P1 : vérifier extraction minerai, inventaire et récompense atomique, puis fossiles/artefacts Relics.
## Recette
Scénario 1 : creuser, atteindre section 3, déblayer, sauvegarder au front, recharger, atteindre section 6 et vérifier refus extension. Scénario 2 : traverser surface au-dessus de galerie sans changer couche; refuser croisement et forage sous navette. Scénario 3 : changer planète puis revenir, vérifier mêmes coordonnées, état et géométrie; tester repère aux pôles. Scénario 4 : mesurer p95 CPU/GPU, résidents et allocations après 20 entrées/sorties. Tous proposés, non exécutés.
Conclusion : galeries jouables à deux couches implémentées statiquement, limites structurelles confirmées dans les modules; grottes ramifiées et volumétrie globale non démontrées. Aucun changement gameplay, fusion ni déploiement. Total documentaire 1448 inchangé.

# SPEE V12 — Audit statique faune et compagnons 06
Main e20fdbfb740b69dffa328ccc69da496baacad08c. Cinq fichiers inspectés, quatre par extraits. Aucun test runtime.
## Bestiaire — exoBestiary.ts 5e7b8421cd49f166e577699878e205af1242fa38
Identité espèce = système/astre/niche, quatre niches de sélection alpha/stalker/runner/grazer. Génération déterministe par échantillons nommés, longueur, régime, tempérament, attaque, point faible, contraste thermique, valeur et HP. Protection jeune/gestante/allaitante/vulnérable/digne; gestation déduite par hash et repos, pas état reproductif réel (commentaire explicite). Relevé première observation, refus doublon, limite mondes sans éviction, bonus première découverte et complétion. Tester stabilité des cartes après changement tuning, saturation et attribution unique. Ne pas confondre niche et espèce canon.
## Rendu — ExoLife.ts ed9bb381aa03c6c12ec6387f2398a139890dff28
Extraits LivingPools, WildLife : InstancedMesh, attributs individuels gait/mood/pattern/tone, poses marche, respiration, attaque, blessures, LOD 0/1/2 observé pour habitants. Mesurer coût réel, animation et transition LOD, vérifier culling effectif et limites des pools; pas preuve de skinning AAA ni simulation hors écran.
## Chasse — exoHuntSession.ts 415ed132d4b76965bd7453adb6543b041cd53a15
Extraits : orchestration chasse, identifiants résidents, trophées et gestes transitoires; persist via EXO_HUNT_KEY localStorage et encodeExoHuntState(save,current). Inspecter encode avant verdict concurrence; aucun test de crash ni transfert. Vérifier intégration honneur, trophée et registre principal.
## Chiens — exoHounds.ts a49b3f9e436fe190c23fe82e83ff33e653d9b5fe
Registre V1, ID, race, seed, nom, santé, lien 0–100, ordre, état down et position monde. Adoption conditionnée par prises dignes et capacité chenil, validation unicité et actif. Ordres heel/stay/guard/seek/flush; meute de race compatible; rappel à la niche depuis monde distant explicitement prévu, pas perte définitive. ID dérivé race et compteur : vérifier réutilisation après libération avant étendre à héritage. Lire tuning et session pour nombres exacts et persistance. Ne pas assimiler races originales aux chiens officiels Predators/The Predator sans provenance.
## Montures — exoMounts.ts c23040985905c440601c183a8f5fc3219dddba1f
Registre V1, adoption sans doublon, écurie bornée, monture active, provenance système/astre, santé, lien, position, durée chevauchée, libération. IA sauvage graze/watch/bolt, confiance, réaction bruit/course/camouflage; rodéo déterministe left/right/rear, échec ou apprivoisement, allures stand/walk/trot/gallop, souffle et pente. Libération supprime entrée; vérifier si réapparition respecte intention. Pas preuve de génétique transmissible ni pertes définitives. 
## Recette et contenu
FAUNA-A01 P0 : stabilité SpeciesId/IndividualId, migration tuning, aucun bonus répété, saturation.
FAUNA-A02 P0 : vérifier encodeExoHuntState et atomicité trophée/honneur/inventaire.
FAUNA-A03 P1 : benchmark LOD/pools et continuité des animations, hors écran et catastrophes à vérifier.
FAUNA-A04 P1 : tests adoption/rappel/soins/meute/ID après libération et changement de monde.
FAUNA-A05 P1 : tests rodéo, pente, souffle, sauvegarde montée, libération et retour.
FAUNA-A06 P1 contenu : rapprocher chaque espèce officielle (chiens Predators, chiens The Predator, River Ghost, autres espèces attestées) de Yautja_Base/Alien_Base avec source et ID; originaux distincts; génétique originale proposée, jamais modifier anatomie canon. Les castes xéno ne sont pas prouvées par ces fichiers.
FAUNA-A07 P1 : Exobiology HUNTEXP-05, vérifier transport physique, habitat, nourriture, reproduction réelle et armures adaptées; distinguer mécanismes absents du module et absence globale non démontrée.
Total documentaire 1448 inchangé. Aucun changement gameplay, fusion ni déploiement.

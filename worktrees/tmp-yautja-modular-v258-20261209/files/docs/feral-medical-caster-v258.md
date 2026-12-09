# Reprise V258 — dispositif Feral et flash Jungle

## Provenance

Cette implémentation est reconstruite sur `main` après la récupération exacte du lot V254. Les fichiers de code et attestations V256/V257 perdus n’ont pas été retrouvés. Les contrôles de cette reprise portent sur les fichiers V258 ; les anciens nombres de poses et captures ne leur sont pas attribués.

Le dispositif utilise le fichier conservé `public/assets/produced-arsenal/feral-camo-medical-device.png` : 1322 × 1190, SHA256 `b75942cef966d533ff78bf092fc8dfcc35f79646b09bb8a4ef6bf1f8529736dd`. Sa référence est `v185-feral-prey-screen-gadget-feral-camo-reveal-dispositif-medical`, rattachée au Camo Reveal Feral de NECA dans le catalogue existant. Ses pixels ne sont pas modifiés. Le statut reste `generated-unvalidated` et `not-certified-1-to-1`.

La prise a été inspectée sur ce fichier : rail argenté en `(527, 578)`, bord d’application en `(700, 578)`. Il s’agit d’un raccord en pixels source. Le geste vers le torse est une interprétation pour le jeu, sans attestation d’un geste filmé 1:1.

## Sélection, corps et main

Le choix est enregistré dans le slot cosmétique `officialSelectionsV181.gadget`. Il peut rester enregistré quand le joueur change de corps, et son retrait conserve les autres sélections. Aucune arme, charge ou statistique n’est ajoutée.

L’affichage exige une main de prise mesurée correspondant à la main ou au gant réellement visible. Les propriétaires qualifiés sont les six corps natifs `classic`, `elder`, `super`, `feral`, `huntress`, `young`, ainsi que `series02-rhino-rider` et `series02-biomech-rider`. Un autre corps modulaire ou un gant emprunté sans source de prise correspondante conserve le choix sans afficher le dispositif. La main fermée réutilise sa source, son placement, ses couleurs et sa signature de vision.

## Propriétaire du soin

Le Medicomp actuel reste seul propriétaire du soin : préparation de 0,65 s, application de 1,25 s, consommation de dose, interruption, reprise, douleur et restauration d’intégrité. Le raccord ne crée ni minuteur ni charge. `sampleFeralMedicalUseV257` lit les deux phases existantes.

Le solveur conserve la posture Medicomp V270/V274, les pieds plantés, l’arrière, la boîte et les réactions du visage. Seules les rotations des trois articulations du bras avant sont adaptées ; leurs translations et longueurs restent intactes. L’identité de la trame retargetée est conservée. Le retrait se déroule sur les derniers 28 % de l’application, en revenant progressivement à la pose Medicomp existante. Il n’existe aucun outil Feral au repos.

Le bras reste indisponible pour l’accessoire pendant une ascension, un rite, une extraction, une garde, un déplacement, une visée ou une pose détenue par un autre acteur. Les gestes de gameplay interrompent toujours le soin dans leur propriétaire existant.

## Chargement et transparence

L’outil et sa main sont facultatifs pour la simulation. Une source absente ou de dimensions incorrectes laisse le soin fonctionner avec sa présentation actuelle. Le bouton de réessai recharge uniquement les images manquantes ; il ne reprend pas un soin terminé et ne consomme aucune dose.

Le cache de réessai conserve au plus neuf URL : le dispositif et ses huit mains. Chaque réessai utilise un nouveau paramètre d’URL, y compris après un PNG valide de mauvaises dimensions. La dernière URL est réutilisée lors de la recréation d’un `AssetBank` dans la même application. Les anciennes promesses ne mettent pas à jour une instance démontée.

La transparence du propriétaire est multipliée par la visibilité de l’outil. Le personnage complet est composé avant l’opacité globale. La composition V254 conserve maintenant le mode spectral, les signatures par partie et le propriétaire des performances du visage du `main` actuel.

## Flash Jungle

Le point `(177, 508)` est une nouvelle mesure V258 du centre de la bouche visible dans le PNG retenu `jungle-plasmacaster-barrel.png`, 1774 × 887. Le canon et le flash gardent leurs SHA256 et leur statut artistique. La mesure est documentée dans `app/game/data/casterMuzzleV256.json`.

La bouche et le projectile utilisent la même projection native du canon, y compris son assemblage modulaire existant. Le flash ne démarre qu’après l’émission effective d’un projectile dans `playerWeapon`, pour le propriétaire exact. Un refus par énergie, brouillage, cooldown ou fin de chasse ne l’arme pas. Le canon et l’effet doivent tous deux être chargés à leurs dimensions natives.

La durée est de 140 ms dans `state.elapsed`. La pause conserve la même image ; aucune horloge murale ne fait avancer l’effet. Le flash est attaché à la bouche et n’est plus réutilisé comme sprite volant du projectile. Un nouvel acteur après reprise n’hérite pas du reçu de tir de l’ancien.

## City

City conserve une admission `null` et zéro candidat accepté. L’adaptateur exige un propriétaire explicite, un canon complet aux dimensions natives, un point de bouche mesuré et la référence exacte de l’effet. Le canon Jungle, un support, un effet isolé ou un candidat rejeté ne peuvent satisfaire ces conditions. Cette reprise ne génère ni n’admet un nouveau candidat City.

## Vérification de cette reprise

Les commandes à exécuter séquentiellement, dans le créneau de ressources réservé, sont :

```sh
GOMAXPROCS=2 node --max-old-space-size=384 --test --test-concurrency=1 tests/feral-medical-v258.test.mjs
GOMAXPROCS=2 node --max-old-space-size=384 --test --test-concurrency=1 tests/produced-arsenal-hunt-runtime.test.mjs
GOMAXPROCS=2 node --max-old-space-size=384 scripts/qa-feral-medical-v258.mjs
```

Le fichier Node prépare 528 poses nouvelles sur les huit corps, deux orientations et trois échelles, ainsi que les cas de soin réel, reprise, priorité d’action et réessai. La recette Chromium utilise le vrai chargement de `HuntCanvas`, son bouton de réessai et une recréation de banque. Les images du corps sont des copies de rendu explicitement déclarées ; elles ne constituent pas une partie de campagne jouée. Les rapports d’exécution sont conservés dans `production/freeroam-recovery-v258/medical-runtime/` lorsqu’ils sont produits.

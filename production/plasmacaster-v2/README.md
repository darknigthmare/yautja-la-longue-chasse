# Plasmacasters V2 — deux instances Wolf et preuves de la reprise

Relevé du **11 décembre 2026**, sur la branche de la [PR 330](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/330). La V1 et ses preuves restent conservées sous `production/plasmacaster-v1/`. Ce dossier décrit une nouvelle passe, sans annoncer une fusion dans `main` ou un déploiement public.

## Résultat

L’établi **Pièces → Canon** permet de choisir le montage simple, les deux canons alternés ou la salve pour le modèle `wolf-plasma-caster-avpr`. La paire utilise deux épaules, deux bouches, deux servos et des états distincts de chauffe, récupération et charge. Elle ne s’active que lorsque le modèle Wolf et la famille `plasma-caster` sont réellement équipés. Le choix de configuration ne donne aucun objet à l’inventaire.

L’alternance peut tirer avec le second canon pendant la récupération du premier. La salve vérifie les deux mécanismes, la disponibilité des deux bouches et l’énergie des deux tirs avant toute dépense. Un obstacle devant l’une des bouches annule toute la salve. Les deux canons convergent vers le même point observé ; le tir suit leurs axes réellement atteints. Le tir manuel fonctionne sans biomask, tandis que le verrouillage exige toujours le masque.

La sauvegarde conserve le mode. Les checkpoints copient les états des mécanismes sans partager leurs objets et réinitialisent les poses/charges transitoires. Changer d’arme ne remet ni la chauffe ni la récupération à zéro. Un frame déjà enregistré sur un corps personnalisé conserve désormais son identité lorsque l’aperçu ajoute les paramètres du canon : ses attaches ne subissent plus une seconde transformation.

## Articulation, profondeur et effets

Le candidat de repli Wolf utilise **−180° sur le support et +90° sur le canon**. Les canons se rangent verticalement, bouche vers le haut, plus bas et plus près du dos que le premier réglage examiné. Le canon proche reste derrière le corps jusqu’à un déploiement de **0,55**, marge conservatrice après le dégagement de son enveloppe au-dessus de l’épaule ; il rejoint ensuite son plan proche, avant la tête. Le canon éloigné reste au plan arrière. Le rendu DOM, le Canvas et les bouches de tir partagent la géométrie.

Ces valeurs sont des réglages du kit du jeu. Les photos de répliques Bandai et Hot Toys servent à comparer les poses ; elles ne sont pas des mesures cinématiques du film. Le kit ne contient pas de glissière de recul mécanique.

Le fallback du projectile plasma possède maintenant un cœur clair, une couronne progressive et une traînée dans son axe. Son origine, sa collision, sa trajectoire et ses dégâts ne changent pas. Les effets dessinés déjà disponibles restent prioritaires. Les pigments du socle, des articulations et du canon ainsi que la couleur du plasma restent réglables ; le tri-laser conserve sa couleur propre.

## Reconstruction reproductible

Les bouches calibrées de Jungle et Boar avaient été ajoutées uniquement au catalogue généré. Le fichier [`muzzle-registration.json`](muzzle-registration.json) constitue maintenant l’entrée explicite du producteur : identité, dimensions et SHA-256 du PNG sont vérifiés avant application. Le producteur refuse un identifiant inconnu, une image différente, une bouche hors limites ou une calibration contradictoire.

Le catalogue et les reçus de pigments ont été reconstruits avec les producteurs existants. Le spec Wolf et son catalogue modulaire ont été régénérés ensemble. **Les pixels des assets natifs n’ont pas été modifiés.** Les entrées requises du workflow et du manifeste runtime sont déclarées ; aucun contrôle de fraîcheur n’est retiré.

## Vérification de cette passe

| Recette | Résultat et portée |
| --- | --- |
| `npm run test:plasmacaster:v2` | **121/121**, sortie 0, treize fichiers exécutés séquentiellement. Dont **15 tests V2** : deux orientations, corps natif/personnalisé, égalité DOM/Canvas, transitions de profondeur, alternance, salve atomique, bouches et checkpoints. [Journal](targeted-tests.log). |
| Navigateur V2 | **7/7**, le 11/12/2026 à `18:30:42.818Z` ; **68 assets**, aucun manquant, aucune exception JavaScript. Le rapport empreinte **936 sources** de bundle. [Rapport](browser/browser-report.json). |
| Producteur et calibration | **2/2** : reconstruction additive du catalogue et refus des calibrations incohérentes. [Journal](producer-tests.log). |
| Entrées de CI de l’arsenal | **5/5**. [Journal](ci-inputs-tests.log). |
| `python3 scripts/build-produced-arsenal-manifest.py --check` | Réussite : **235 entrées, 255 PNG vérifiés, 246 visuels liés, 9 auxiliaires, 163 171 211 octets natifs**. [Journal](arsenal-check.log). |

Les détails de lint, les empreintes des fichiers et les limites sont enregistrés dans [`verification.json`](verification.json). Le lint incluant l’ensemble de `HuntCanvas.tsx` a été interrompu avec le code **137** ; ce n’est pas une validation. Le contrôle TypeScript complet V1 avait réussi dans le [job 150125233340](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48825424758/job/150125233340), avant un échec ultérieur de fixture. Cette preuve historique ne remplace pas le contrôle CI de la nouvelle tête V2.

La recette navigateur compile les composants de production en mode production. L’établi utilise le vrai réducteur de choix et le vrai writer de sauvegarde. La scène de chasse appelle les fonctions natives de visée, de tir, de déplacement des projectiles et de rendu Canvas. Un nouveau processus Chromium est ouvert entre l’atelier et la chasse pour libérer les textures ; les scénarios sont indépendants. Les premières tentatives ont subi des crashs de page dans cet environnement contraint. Le rapport conservé est la recette finale complète réussie, après arrêt du compilateur avant le navigateur. Aucun test de parcours complet de campagne n’est revendiqué.

## Captures

Les images de chasse montrent les **canons Wolf sur le corps de référence existant**, dans une scène de contrôle isolée. Elles ne certifient pas un personnage Wolf complet. Voir la [revue visuelle](visual-review.md).

![Deux canons repliés, rendu natif](browser/wolf-replie-droite.png)

![Salve à deux origines, rendu natif](browser/wolf-salve-droite.png)

![Choix du montage et des couleurs dans l’établi réel](browser/wolf-atelier-salve.png)

## Bible, catalogue et suites

La [note détaillée V2](../../docs/plasmacasters-articulation-v2.md) relie les changements aux lignes exactes de la bible et du catalogue. L’avenant `Plasmacasters_20261211` est ajouté au [classeur de production](../../docs/production/Yautja_PHG_Personnalisation_Audit_Production_V138.xlsx) en conservant les 56 feuilles historiques. Le rapport de préservation accompagne ce lot.

Restent ouverts : la vue opposée et les autres vues V187, l’occultation de la bouche éloignée dans certaines poses, la conversion réelle des canons Wolf en pistolet, la segmentation du Boar monobloc, les signatures sonores par modèle et la comparaison animée avec des séquences film identifiées. Les modèles conservent leurs statuts artistiques candidats ; **aucune certification 1:1 n’est donnée par les tests ou les captures**.

Priorité proposée : produire la perspective correcte du canon éloigné et vérifier ses dégagements en mouvement, puis raccorder la conversion Wolf avec ses pièces, prises et états d’équipement persistants.

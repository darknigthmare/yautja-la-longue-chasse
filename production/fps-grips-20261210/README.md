# Étude des prises FPS et du cadrage du 10 décembre

**Archive de travail.** Le [bilan du 12 décembre](../fps-reference-20261212/README.md) décrit le rendu actuel. Le canon y est commandé depuis le poignet et reste hors champ, conformément aux captures fournies.

Base : `304340431fb143bdad4a5c0a8c1d98c317162744`, branche `feature/fps-continuation-20261210`, PR 323 ouverte en brouillon. Cet index concerne uniquement les nouvelles prises et leur composition. Les résultats du [lot précédent](../fps-lock-arsenal-20261210/README.md) restent attribués à leur version.

**La demande de fidélité 1:1 n'est pas entièrement satisfaite. Aucune nouvelle image arrière/dorsale de canon POV n'a été produite.** Le cadrage rigide conserve des illustrations natives et leurs faces peintes. Les prises spécialisées sont des études originales générées, avec contacts et limites mesurés ; les 235 profils de catalogue ne constituent pas 235 tenues artistiquement attestées. La [note de gameplay](../../docs/gameplay/fps-grips-20261210.md) et la [bible, §20](../../docs/MODE_FPS_YAUTJA.md#20-prises-spécifiques-et-vues-subjectives-après-30434043) détaillent ce périmètre.

## Sources, mesures et provenance

Le [manifeste des sources générées](generated-assets.json) publie douze atlases A–D pour `classic`, `avp` et `feral`, puis deux images isolées de bras gauche pour les profils Classic précis Emissary et Broken Tusk. Les originaux de génération sont conservés, byte-identiques. Le registre gelé contient **98 cellules dans 14 PNG, avec 158 liaisons rôle/côté/famille** : 96 cellules dans douze atlases, puis deux sources isolées. Aucune variation dédiée de ces deux bras n'est produite pour AvP ou Feral. Les alias compatibles ne multiplient pas les cellules source ; la présence d'un fichier et son préchargement ne prouvent pas son utilisation dans une composition.

Une [première source Emissary rejetée](rejected-hands/classic-emissary-support-v1.png) est conservée avec ses [mesures](rejected-hands/v1-classic-emissary-support-measurements.json) et son [ancien manifeste](rejected-hands/v1-generated-assets.json). Le comptage actif exclut cette étude archivée. La largeur du canal peint d'une main ne prouve pas le diamètre caché de la poignée de l'arme ; les estimations d'échelle et les compositions rejetées ne deviennent pas des contacts inspectés.

| Preuve | Portée |
| --- | --- |
| [Audit des références](reference-audit.json) | État distant PR/main, guides épinglés, méthode des sprites de joueur de DOOM, sources culturelles locales et accès primaires refusés avant contenu. |
| [Registre des images](../../app/game/data/fpsGripHandArtV1.json), [attestation](hand-registry-evidence.json) | 98 cellules, 14 sources, 158 liaisons, 14 canaux ; 13 tests de registre/source passent et lint réussi, sans qualification de tous les composés. |
| Mesures [Classic A](classic-a-hand-measurements.json), [B](classic-b-hand-measurements.json), [C](classic-c-hand-measurements.json), [D](classic-d-hand-measurements.json), [AvP](avp-grip-measurements.json), [Feral](feral-grip-measurements.json) | Sources vues, coordonnées absolues, contacts, poignets, coupes et masques de doigts. |
| Supports dédiés [Emissary](classic-emissary-support-measurements.json) et [Broken Tusk](classic-broken-tusk-support-measurements.json) | Deux bras longs réservés aux profils précis ; pas de remplacement global de l'anatomie Classic. |
| [Coupes finales](hand-exit-refinement.json) | Largeur perceptible au seuil alpha 16, points bruts conservés, indépendamment du test de sortie de cadre en composé. |
| [Audit des modèles](grip-model-audit.md), [contacts](grip-firearm-contacts.json), [axes de tenue](grip-handle-axes.json) | Distinction entre identité produite, contact inspecté et simple pivot technique. |
| [Soutien Fugitive inachevé](fugitive-support-limit.md) | Source triangulaire ajourée et paume ouverte ne prouvent pas la tenue ; aucun couplage ou canal spéculatif ajouté. |
| [Dossier canon](cannon/README.md) | Étude native rigide active, aucune nouvelle art POV, tentatives compactes rejetées et sources archivées. |

Les mesures n'altèrent pas les PNG/WebP. Les familles techniques ne rendent pas Jungle, City, Scar, Wolf et Feral interchangeables. Les montures d'avant-bras ou d'épaule restent distinctes des objets tenus et ne créent ni équipement ni permission de jeu. Le statut d'art reste `generated-unvalidated`, sans certification franchise 1:1.

Le [cadrage Emissary décalé](renderer/emissary-native-stance-offset-study.json) reste un manque déclaré : à la visée normalisée `(0.72, 0.39)`, les portraits 390×608 et 390×844 au repos et à l'attaque 0,5 n'ont pas de solution de cadre qualifiée. Cette étude de six profondeurs fixes ne modifie ni code de production ni images. Ces cas ne sont pas couverts par la petite matrice finale ; un résultat vert sur cette matrice ne les efface pas.

## Essais de cadrage archivés

La [matrice](final-matrix.json) décrit le plan initial. Deux essais ont échoué sur des prises précises. Aucun total de réussite n’est attribué à cette matrice.

- Le [premier essai](final-attempt-01/attempt-index.json) laissait voir une coupe du sprite de Broken Tusk en 390 × 844. Le rendu ultérieur utilise une vue dessinée avec les deux mains pour ce fusil.
- Au [deuxième essai](final-attempt-02/attempt-index.json), la visée décalée de Wolf en grand écran plaçait la cible en deçà de l’extrémité du modèle. La galerie du 12 décembre ne qualifie pas cette configuration.

Les captures exploratoires et essais intermédiaires restent des preuves de travail à leur source. Les fusils du [premier essai](rifles-source-preflight-01/browser-report.json) et le [canon compact](cannon-framing-preflight-01/browser-report.json) ont montré des défauts et ne sont pas comptés comme corrections finales acceptées. La [présentation Feral de l'arc au repos](anatomy-preflight-01/grip-weapon-yautja-bow-feral-desktop-rest-idle-default.png) a été relue pour les coupes et la continuité, sans preuve de traction, d'encoche ou de tir. La [présentation Wolf couplée](wolf-coupled-preflight-02/browser-report.json) reste une étude 2D à réflexion explicite, sans nouvel arrière d'arme inventé.

La mine préparée sans artwork, la chimie Wolf non raccordée dans les Îles, les contacts restés techniques et les faces POV absentes restent des limites explicites. Aucun succès de chargement, de compilation ou de test ne vaut validation artistique humaine.

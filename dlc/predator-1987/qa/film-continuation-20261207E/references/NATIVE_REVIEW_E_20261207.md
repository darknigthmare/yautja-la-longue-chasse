# Revue native du lot E — 7 décembre 2026

Les **six PNG E ont été ouverts individuellement en taille native** avec `view_image`, puis comparés aux captures et aux sprites existants. Cette revue décrit leur utilité et leurs écarts ; elle ne constitue ni une validation artistique humaine, ni une certification de fidélité 1:1, ni une preuve du rendu navigateur.

Aucun pixel des images n'a été modifié. Les rapports historiques D restent intacts. Les prompts, empreintes et contrôles d'intégrité sont gérés séparément par la passe d'intégration.

## Résultat par ressource

| Ressource | Observation et usage conseillé | Limite principale |
| --- | --- | --- |
| `vulture-flight-down` | Tête rose, bec clair, plumage brun-noir et pattes repliées cohérents ; deux ailes abaissées. Position basse d'un battement reconstruit. | Le dos, les ailes et la queue changent légèrement de dessin. La pose n'est pas une frame nette attestée par le film. |
| `vulture-flight-level` | Ailes étendues latéralement. Position intermédiaire utile, avec largeur de rendu augmentée pour garder la même échelle anatomique. | Les trois générations ne superposent pas parfaitement torse, cou et queue ; la registration réduit les sauts mais ne les transforme pas en dessin anatomique identique. |
| `mac-night-sentry` | Gros plan de veille conforme à l'intention de [AVPG375](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-375.jpg) : yeux presque fermés, visage relevé, arme droite, lumière bleue. | Buste et canon coupés par le cadre : ressource pour insert cinématique, pas personnage entier placé au sol. |
| `mac-night-alert` | Gros plan de réaction guidé par [AVPG376](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-376.jpg), tête tournée et arme vers le haut gauche. | Traiter le passage veille → alerte comme un changement de plan. Une interpolation rigide entre les deux bustes révélerait le changement de cadrage. |
| `trap-falling-leaf-cluster` | Projection fragmentée de feuilles et débris adaptée à l'évasion du filet ; [AVPG432](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-432.jpg) en soutient le sujet. | Le candidat est plus terreux et diagonal que la projection sombre et verticale du plan. Une image statique n'atteste aucune durée, accélération ou trajectoire. |
| `night-moon-background` | Pleine lune bleu pâle sur ciel sombre. Diamètre relatif proche de22% de la largeur, centrage horizontal proche de48%, comparables à [AVPG374](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-374.jpg). | Les nuages et la surface lunaire sont réinterprétés. Le centre vertical est légèrement plus haut, environ46% contre49%. Lune et nuages forment un fond commun, pas deux éléments détachés. |

Le fond `night-jungle-background` existant ne présente pas de disque lunaire et sa canopée est dense. Le nouveau ciel fonctionne comme plan d'établissement distinct ; il ne doit pas recouvrir les branches d'une scène de jungle.

Le départ des vautours est visible dans [AVPG092](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-092.jpg), avec des ailes floues. Les nouveaux états complètent une **animation reconstruite à partir du sprite existant** ; ils ne prouvent pas un cycle exact extrait du film.

## Registration proposée pour les vautours

Le repère retenu est la **base du cou au raccord avec l'avant du torse**, et non le centre du rectangle englobant les ailes. Les trois têtes sont de dimensions proches dans leurs PNG natifs. Conserver le même nombre d'unités de jeu par pixel de source évite donc de réduire artificiellement le corps lorsque les ailes s'étendent.

Pour une largeur de base de118 : `widthScale = largeurBounds / 1337`. Les coordonnées `selfU` et `selfV` se calculent à l'intérieur des bounds utilisés par le renderer. `offsetX` et `offsetY` restent à0.

| Pose | Pivot dans le PNG natif | Bounds x,y,w,h | selfU | selfV | widthScale | Largeur pour base118 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| `vulture-flight` | 1070,683 | 94,9,1337,978 | 0.729993 | 0.689162 | 1 | 118.0000 |
| `vulture-flight-down` | 1059,273 | 192,151,1212,858 | 0.715347 | 0.142191 | 0.906507 | 106.9678 |
| `vulture-flight-level` | 1109,486 | 22,137,1729,645 | 0.628687 | 0.541085 | 1.293194 | 152.5969 |

Ces pivots sont des **estimations visuelles**, pas une registration automatique au pixel. Le décalage entre le pivot et l'œil est proche dans les trois états après mise à l'échelle, mais il reste à regarder le cycle animé dans le runtime. Les déformations de queue, du dos et des ailes entre les trois dessins ne disparaissent pas par un changement de pivot.

## Corrections de références apportées par E

### Veille nocturne

Le rapport D rattache aussi `camp_perimeter` et `sentry_post` à [AVPG348](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-348.jpg). **Cette référence est erronée pour ces deux concepts.** La JPEG348 ouverte individuellement montre le soin du Predator : main, injecteur, blessure verte et Médicomp. Elle n'établit aucun poste de veille ni aucune organisation défensive du bivouac. Cette correction est consignée dans E sans réécrire D.

Les vues AVPG355/360/365/370–373 montrent encore la discussion **de jour** autour du tronc. Elles éclairent le terrain et les costumes, sans prouver un poste de veille nocturne exact. La transition nuit est **AVPG374**, suivie de Mac en **375–376**. Cette précision complète le rapport D ; elle n'en réécrit pas les observations historiques.

### Feuillage à l'embuscade Hawkins

AVPG430/432 appartiennent au **piège et à son évasion**, `p87_17_trap_escape`. Elles ne doivent pas servir de preuve unique pour `foliage_disturbance` au moment Hawkins, `p87_12_hawkins_ambush`.

La revue E a inspecté en taille native AVPG250/253/255/257/260/270. Elles montrent la jungle, la progression de Mac et Dillon, Hawkins et Anna, puis les réactions après l'attaque. MSC04801 a également été ouverte : un commando passe derrière du feuillage flou au premier plan. Ces images confirment les couches et l'occultation végétales ; aucune n'établit une amplitude ou une fréquence précise du mouvement des feuilles. La réaction procédurale choisie pour le jeu reste une adaptation.

## Dernière revue ciblée des concepts ouverts

La lecture croisée des preuves C/D/E et du registre E conserve **les17 concepts ouverts et l'occurrence historique distincte de `tripwire`**. Aucun nouvel asset ou liaison présenté comme exact1:1 n'est immédiatement justifié par les références revues. Ce constat porte sur l'échantillon disponible et ne démontre pas une absence dans le film entier. Aucun code ni PNG n'a été modifié lors de cette revue, aucune génération n'a été lancée et aucun des cinq refus historiques n'a été réessayé.

Pour `camp_perimeter`, trois vues nocturnes supplémentaires ont été ouvertes individuellement. [AVPG378](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-378.jpg) est un gros plan derrière le feuillage, avec une lampe très lumineuse. [AVPG379](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-379.jpg) montre Mac près d'un tronc, sans silhouette entière dégagée. [AVPG382](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-382.jpg) cadre les visages de Dutch et Billy. Ces vues ne donnent ni l'organisation complète du groupe, ni ses distances et orientations, ni les obstacles et le tracé des fils. Les inserts et la lune déjà ajoutés restent une représentation partielle de la veille ; aucun PNG générique de périmètre n'est justifié.

| Concept ou rapprochement | Qualification à conserver |
| --- | --- |
| `tripwire` historique | Le fil du piège de jour ne ferme pas les occurrences du camp et de la défense nocturne. L'existence de fils dans l'histoire ne fournit pas leurs points d'attache ni leur tracé exact. |
| `trophy_taken` | Une mention narrative future de la disparition du corps de Blain ne serait ni un nouveau sprite, ni une preuve d'objet autonome, ni une clôture du manque visuel. Aucun changement de statut proposé. |
| `ammo_boxes` | Les caisses existantes couvrent les contenants visibles ; leur contenu reste non identifié. |
| `shockwave` | Le flash déjà documenté ne prouve pas une onde circulaire isolée. |
| `rope_bindings` | Branche-support, mousse et silhouettes disponibles ne révèlent pas les attaches et nœuds occultés. |
| `tripwire_stakes` | Les grands pieux du piège final ne peuvent pas être requalifiés en piquets autonomes de fil déclencheur. |

L'action immédiate issue de cette dernière revue est la **correction documentaire de348**, ajoutée ci-dessus. Une nouvelle passe visuelle de précision sur les autres manques demanderait des vues montrant leurs formes, leurs extrémités ou leurs états encore occultés ; la production d'un sprite générique ne résoudrait pas ces lacunes de référence.

## Alpha et limites de l'aperçu

Le lecteur natif montre parfois une teinte brune hors silhouette de certains PNG. Un échantillonnage de ces zones sur les vautours base et down donne respectivement des pixels RGBA `(8,7,6,0)` et `(7,6,5,0)` : la couleur RVB existe mais l'alpha est nul. Elle ne prouve donc pas un halo visible en jeu. Les franges semi-transparentes proches des plumes doivent être jugées sur le composite réel. Aucune suppression, découpe ou retouche des PNG n'a été faite.

Le [rapport JSON](NATIVE_REVIEW_E_20261207.json) consigne les mêmes observations et les paramètres proposés. Les six candidats restent `humanValidated: false` et `canonical1to1Validated: false`.

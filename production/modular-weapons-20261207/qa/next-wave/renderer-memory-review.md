# Revue indépendante de la charge des images — 7 décembre 2026

## Conclusion

Les aperçus de catalogue dérivés à **512 pixels sur le plus grand côté** sont une optimisation justifiée par les dimensions et l’usage observés. Ils doivent servir uniquement aux cartes ; les masters, les pièces, les repères, le rig et les téléchargements natifs conservent leurs fichiers et dimensions. Le démontage des inspecteurs tant que leur `details` est fermé est également pertinent.

La pression mémoire des images est une explication plausible des deux interruptions du renderer. **Elle n’est pas une cause de crash démontrée** : cette revue ne possède ni trace d’allocation au moment de la panne, ni rapport de crash, ni notification OOM du système. Le diagnostic isolé mené par root a ensuite réussi les 53 kits ; cela rend également plausible un effet de pression concurrente et empêche de conclure à une panne systématique de ces composants. Aucun nouveau navigateur ou second parcours QA n’a été lancé par le relecteur.

## Mesures reproductibles sur les fichiers

Les nombres ci-dessous proviennent des dimensions des PNG et de `producedArsenal.json`, avec une estimation d’une copie RGBA à quatre octets par pixel. Les tailles de fichiers sont les sommes des octets sur disque. Un Mio vaut 1 048 576 octets.

| Ensemble | Nombre | PNG sur disque | Une copie RGBA à la taille native | Copie RGBA estimée avec plus grand côté à 512 px |
|---|---:|---:|---:|---:|
| Toutes les vues de l’arsenal | 240 | 144,3 Mio | 732,51 Mio | 83,73 Mio |
| Vues par défaut des cartes | 219 | Sous-ensemble de la ligne précédente | 606,52 Mio | 69,26 Mio |
| Pièces modulaires | 196 | 62,2 Mio | 319,3 Mio | Sans réduction prévue |

Le total théorique de toutes les vues natives et pièces représente donc environ **1 051,8 Mio**, avant les autres images du personnage, les surfaces de rendu et les structures du navigateur. Les 53 vues par défaut des seuls kits modulaires représentent 318 Mio ; cette valeur est incluse dans les lignes précédentes et ne doit pas leur être ajoutée.

Pour l’ensemble des 240 vues, les dérivés à 512 px divisent ce budget RGBA indicatif par **8,75**. Le calcul conserve le rapport d’aspect, n’agrandit pas les petites sources et arrondit les dimensions : le résultat exact du générateur peut varier de quelques pixels. Cette estimation n’annonce ni le poids des futurs WebP sur disque, ni la mémoire réelle d’un processus Chromium.

Chromium peut conserver des versions décodées ou envoyées au GPU et peut aussi utiliser des versions moins résolues selon l’échelle de rasterisation. Les dimensions natives indiquent donc une charge possible, pas une preuve que toutes ces copies sont simultanément résidentes. Voir la [description du cache d’images dans le code Chromium](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/cc/tiles/gpu_image_decode_cache.h).

## Chemin de charge observé

Au moment de la lecture, [ProducedArsenalSection.tsx](../../../../app/game/ProducedArsenalSection.tsx) plaçait `visual.src`, le PNG natif, dans chaque carte. La [feuille de style](../../../../app/game/ProducedArsenalSection.module.css) limite l’image à 166 px de haut sur ordinateur et 151 px sur mobile. Les sources d’environ 1,57 million de pixels par nouveau master sont donc très supérieures au besoin de ces cartes.

Les images de carte ont déjà `loading="lazy"` et `decoding="async"`. Cela aide le chargement initial, mais le [parcours QA](../../../../scripts/qa-modular-weapons.mjs) ouvre successivement des cartes dispersées puis revient au banc d’inspection. Ces déplacements rapprochent de nouvelles cartes de la fenêtre et déclenchent leur chargement. Le chargement différé natif fonctionne justement selon la distance de l’image à la fenêtre ; il ne constitue pas un plafond de mémoire pour une visite de toute la grille. Voir la [documentation Chrome sur le chargement différé des images](https://web.dev/articles/browser-level-image-lazy-loading).

[ModularWeaponInspector.tsx](../../../../app/game/ModularWeaponInspector.tsx) utilise les pièces natives dans des éléments SVG `image`. Le rig utilise les mêmes URLs dans ses images de pièces. Ces occurrences ne prouvent pas autant de copies indépendantes en mémoire, puisque le navigateur peut partager ou mettre en cache leurs ressources. L’animation de l’inspecteur ne démarre pas seule et son effet annule bien sa requête d’animation au démontage ; aucune boucle d’animation persistante ni collection JS croissante d’images n’a été identifiée dans les composants relus.

## Ce que les journaux établissent

- [Tentative 1](browser/verification-attempt-1.json) : 34 kits terminés, 283 ressources servies, interruption `Target crashed`, aucune erreur JS et aucune ressource manquante enregistrées.
- [Tentative 3](browser/verification-attempt-3.json) : 46 kits terminés, 338 ressources servies, même type d’interruption, aucune erreur JS et aucune ressource manquante enregistrées.
- La tentative 2 s’est arrêtée sur un sélecteur `summary` ambigu ; elle ne constitue pas une troisième panne mémoire.

Les compteurs de ressources ne sont pas des compteurs d’images décodées ni de mémoire. Les limites mémoire du processus et les événements OOM n’étaient pas exposés par les fichiers cgroup consultés. Le seul avertissement Chromium repéré dans le journal courant concernait une socket NETLINK ; rien dans cet extrait ne permet de lui attribuer les deux crashes.

### Diagnostic isolé reçu et relu après les interruptions

Le [rapport de vérification du diagnostic](browser/verification-before-previews.json) est `PASS` pour **53/53 kits**, avec Chromium **158.0.8127.0**, zéro erreur JS et zéro ressource manquante. Les [53 échantillons de diagnostic](browser/renderer-diagnostics-before-previews.json) donnent un maximum de **175,42 Mio de tas JavaScript utilisé** et **21 533 nœuds DOM**. Ces relevés ponctuels ne mesurent pas la mémoire totale du renderer, les bitmaps décodés ou toutes les allocations du GPU ; le tas JavaScript ne doit donc pas être comparé directement à la somme RGBA des images. Ils ne constituent pas non plus une preuve de fuite.

## Optimisation retenue et limites

L’optimisation de root — 240 WebP UI de plus grand côté 512 px, chaque aperçu permettant d’ouvrir son PNG natif — correspond directement au surdimensionnement observé. Son implémentation a été annoncée après la lecture initiale ; la recette de l’interface finale reste distincte du diagnostic isolé ci-dessus. Les dimensions d’origine et les empreintes des masters restent la référence de production ; aucun dérivé de carte ne doit alimenter le rig, le solveur des pièces ou l’export.

`content-visibility: auto` avec une taille intrinsèque de remplacement peut ensuite réduire le travail de mise en page et de peinture des cartes hors écran. C’est une amélioration complémentaire, pas une garantie de libération des images déjà décodées ni un remplacement des previews. Sa [documentation](https://web.dev/articles/content-visibility) décrit bien une réduction du travail de rendu.

La confirmation pratique de l’interface finale reste le parcours complet avec les previews réellement utilisés et ses vérifications de rig et d’export. Une réussite ne suffirait toujours pas à nommer rétrospectivement la cause système exacte des interruptions précédentes, ni à démontrer la correction d’une fuite. Cette revue n’a modifié aucun code, test, PNG natif ou pièce.

## Recette finale avec aperçus

Le parcours final confirme 53 modèles, ouverture/fermeture de chaque inspecteur de carte, dimensions des aperçus au plus 512 pixels, liens vers les PNG complets, équipement et sauvegarde. Aucun fichier manquant ni erreur JavaScript. Le pic observé de tas JavaScript utilisé vaut 198,72 Mio ; il ne mesure pas les images décodées ni la mémoire totale du processus. Les reçus courants sont `browser/verification.json` et `browser/renderer-diagnostics.json`. Le diagnostic précédent à 175,42 Mio est conservé séparément sous les noms `*-before-previews.json`.

# V16 — revue visuelle des captures natives

Revue du 8 décembre 2026, réalisée par l’agent sur les **huit images originales de la tentative navigateur 03**, initialement conservées dans `/tmp/boarding-v16-browser-03/`. Aucun PNG, aucune capture et aucun paramètre de rendu n’ont été modifiés pour cette inspection. Les liens ci-dessous désignent leur emplacement dans le dossier de preuves publié.

**Conclusion de cette inspection : aucun défaut visuel bloquant observé dans les images examinées.** La superposition des libellés de vanne et de captif signalée sur la tentative 02 est corrigée. Cette observation technique ne constitue pas une validation artistique humaine, une certification canonique 1:1 ou une revue complète de l’animation en mouvement. Le statut artistique reste `pending-human-review`.

## Observations par capture

| Capture | Observation visible |
|---|---|
| [01 — Captif entravé et sas](browser-v16/01-native-restrained-and-airlock.png) | Le captif entier conserve sa tenue et son profil. Ses pieds et ceux du cadre reposent au sol. L’ouverture du sas est lisible, avec les acteurs devant le cadre. |
| [02 — Captif sur l’échelle](browser-v16/02-native-captive-on-authored-ladder.png) | La silhouette de grimpe reste cohérente à côté des Yautja. Main et pied inférieur se placent visuellement près du montant et des barreaux. Aucun rapetissement manifeste ni halo de fond autour du corps dans cette image. |
| [03 — Arrivée sur la passerelle](browser-v16/03-native-arrival-on-second-catwalk.png) | Le retour à la pose debout conserve l’identité et les proportions. Les semelles reposent sur le dessus de la passerelle, sans flottement ni écrasement évident. La console est entière et lisible sous la passerelle. |
| [04 — Réacteur armé et vanne](browser-v16/04-native-armed-reactor-and-pressure-valve.png) | Les libellés « ISOLER · MAINTENIR E » et « SABOTAGE ARMÉ » sont séparés du nom et de l’ordre du captif. Le chevauchement de texte antérieur n’est plus présent. Les acteurs masquent encore naturellement une partie des mécanismes placés derrière eux. |
| [05 — Captif blessé](browser-v16/05-native-wounded-captive.png) | Le libellé « BLESSÉ » et le changement vers une silhouette horizontale sont visibles. Le chasseur et la console masquent une partie importante du corps : cette image ne permet pas, seule, d’examiner tous les détails de cette pose. |
| [06 — Captif porté](browser-v16/06-native-captive-carried-over-hunter.png) | Le captif passe effectivement devant le chasseur. Le corps drapé est entier, avec jambes et bras pendants, sans détachement visible de la zone d’appui sur le haut du chasseur. Le libellé « PORTÉ » est lisible. Le contact précis avec l’épaule durant tout le mouvement reste une revue distincte. |
| [07 — Sas scellé après embarquement](browser-v16/07-native-airlock-sealed-after-embarkation.png) | La feuille remplit visuellement l’ouverture du cadre jusqu’au sol, sans jour latéral manifeste à cette taille. Le libellé indique « SAS SCELLÉ », l’interface affiche 3/3 à bord et les passagers ne restent pas dessinés dans la scène. |
| [08 — Galerie des dix poses](browser-v16/08-generated-pose-family-in-native-renderer.png) | Les dix silhouettes complètes permettent de comparer tenue, profil, phases de marche, prises de grimpe, blessure et portage. La galerie montre les sorties du renderer sur des poses isolées ; elle ne remplace pas les captures du parcours natif ni une lecture du cycle animé. |

## Limites et détails non bloquants

- **Occlusion dans la capture 05 :** la silhouette blessée est mieux examinable dans la galerie 08. Cette distinction est conservée ; la galerie ne transforme pas les parties masquées de la scène native en preuve de visibilité réelle.
- **Libellé rogné dans la galerie 08 :** la première ligne du libellé de la vignette `carried` touche le bord supérieur et est partiellement rognée. La mention « PORTÉ » et le sprite entier restent visibles. Ce défaut de présentation est propre à la galerie ; le libellé de la capture native 06 n’a pas ce rognage.
- **Captures pleine page :** le viewport déclaré est de 1440 × 1100. Le bandeau de retour et la triade développée repoussent une partie du jeu sous le premier écran dans certaines captures. Ces images ne qualifient pas une utilisation sans défilement, l’ergonomie mobile ou la manette.
- **Images fixes :** elles ne suffisent pas à certifier le rythme des quatre phases de marche, l’absence de glissement des appuis pendant un cycle complet, toutes les inversions de direction ou le contact du corps porté à chaque pose du chasseur.
- **Portée artistique :** la personne et les deux mécanismes sont des créations originales documentées. Les décors, effets et catégories encore partiels restent ceux de l’audit d’art V16 ; cette revue ne les déclare pas terminés.

Les résultats fonctionnels, contrôles d’appels de dessin, empreintes et limitations de préparation du scénario restent dans les autres preuves V16. La présente revue décrit uniquement ce qui est visible dans ces huit images, sans modifier leurs conclusions techniques ni accorder une approbation artistique humaine.

> **Revue intermédiaire conservée.** Ce document décrit les captures des deux premiers passages. Les nombres et empreintes éventuellement cités appartiennent à ces passages historiques ; ils ne sont pas une attestation du build final. Le reçu final doit être consolidé séparément dans `browser-final/`.

# Revue indépendante des captures en jeu

Revue du 7 décembre 2026. Lecture seule des captures dans `browser-first/` et `browser-second/` ; aucun code ou PNG modifié. Une capture partielle ou l’échec d’une assertion du script ne suffit pas à conclure à une erreur runtime. Les observations ci-dessous concernent uniquement ce qui est visible dans les images. Les quinze sujets de capture ont été examinés : 01–07 dans le premier passage, 08–15 dans le second, avec comparaison des vues 01 et 04 corrigées.

## État de la revue

**Revue terminée : aucune anomalie bloquante d’alpha, de chargement ou d’ancrage identifiée dans les vues examinées.** La taille de la toile reste une réserve artistique facultative. Le calage du camion est difficile à vérifier directement parce que la troupe masque les supports.

Premier passage : cinq contrôles achevés, puis délai dépassé dans `moveTo`, ligne 159 de sa source. La capture d’échec montre une scène H06 normalement rendue. Le parent a identifié une touche de déplacement pressée pendant l’insertion cinématique, qui purge le clavier, puis corrigé l’attente dans le helper QA. Cette correction concerne le contrôle automatisé.

Second passage : le log rapporte `passed:true`, 11 contrôles et 15 captures, build HTML SHA-256 `58277d130a5c6bd5241c57edb945e4432af81144baa43e537c853311de5d7593`. Ce résultat automatisé est distingué des observations visuelles ci-dessous et ne certifie pas la fidélité1:1 au film.

## Observations du premier passage

| Capture | Observation | Évaluation |
|---|---|---|
| `01-briefing-modular-details.png` | Ventilateur correctement au plafond ; bouteille/verre et lanterne visibles sur le bureau. Le panneau de revue à droite montre les quatre détails séparément et lisiblement. Dans le monde, la bouteille mesure environ50 px et la lanterne70 px pour des personnages proches de130 px. | Accessoires assez grands relativement aux personnages ; le bureau existant est lui-même très haut. Revoir l’échelle de la scène si l’objectif est une proportion réaliste. Le panneau de revue n’est pas concerné par cette remarque. |
| `02-hopper-perched-vultures.png` | Sol/feuilles, grandes racines et tronc cohérents. La cime du tronc se poursuit hors du cadre, sans coupe horizontale exposée. Les oiseaux posés ne sont pas identifiables dans cette vue. | Décor raccordé. Absence visuelle d’oiseaux dans cette capture seulement ; ne pas conclure à une absence runtime, ils peuvent être hors caméra. |
| `03-vulture-flight-paused.png` | Deux oiseaux en vol nettement visibles à proximité de la troupe. Silhouette/ailes/tête lisibles, sans fond rectangulaire. Envergure du même ordre que la hauteur humaine. | Échelle plausible pour un vautour en premier plan ; trajectoire suspendue sur l’instant photographié, animation non jugeable sur une image. |
| `04-hopper-canopy-support-and-shadows.png` | Fourche pâle oblique visible, raccordée visuellement au grand arbre. Silhouettes suspendues visibles sur la partie droite, très sombres et partiellement fondues avec les troncs du fond. Canopée/mousse/sol superposés sans grande frange opaque. | Lecture générale de la scène assurée. Contraste faible des silhouettes ; à garder comme représentation stylisée et non comme preuve du détail exact des corps. Aucune coupe de sommet du tronc exposée. |
| `05-camp-variants-pickup-pump.png` | Jante arrière nue visible ; courroie à deux brins horizontaux lisible jusqu’à la poulie de pompe. Écoulement gris-bleu sous la sortie, avec bas voisin du sol. Le pickup et la pompe passent derrière les personnages comme attendu. Les personnages masquent presque entièrement les supports sous essieu. | Aucun raccord manifestement disjoint ni flottement évident dans cette vue. Le calage mécanique ne peut pas être confirmé visuellement tant que les supports sont occultés ; une vue dégagée serait nécessaire pour ce seul point. |
| `06-camp-airborne-stunt-pose.png` | Les poses projetées existent et restent intactes, de taille comparable aux personnages. Des disques rouges de hit couvrent une partie des corps et un grand disque orange représente l’explosion. | Les FX procéduraux dominent momentanément la pose et réduisent sa lisibilité. Ce n’est pas un défaut d’alpha ou un chargement manquant ; la capture fixe ne permet pas de juger leur durée. |
| `07-camp-burned-helicopter.png` | Hélicoptère entièrement lisible, rotor et queue dans le cadre ; patins au niveau du sol, personnages devant. Feu visible à l’ouverture et sous la cabine. | Raccord général correct dans cette vue ; pas de coupe de rotor ni de grand rectangle opaque. Les dimensions réelles et le modèle exact ne sont pas certifiés par cette seule capture. |
| `failure.png` | Scène H06 rendue normalement, troupe au sol, HUD et objectif présents. | Échec de navigation du script (`moveTo`), aucune preuve visuelle d’une panne du rendu. Attendre la seconde passe avant toute conclusion sur les scènes qui n’ont pas été capturées. |

## Observations du second passage

| Capture | Observation | Évaluation |
|---|---|---|
| `01-briefing-modular-details.png` | Bureau réduit, plateau maintenant voisin de la taille des personnages ; bouteille et verre proportionnés. La lanterne du monde est partiellement cachée par Dutch à cet instant, tandis que sa vignette reste bien visible. | Correction d’échelle constatée ; la réserve de la première vue est résolue. L’occlusion momentanée par un acteur est cohérente avec l’ordre des plans. |
| `04-hopper-canopy-support-and-shadows.png` | Le panneau de plaques est déplacé vers le bas droit. Les trois silhouettes suspendues sont désormais dégagées au-dessus de la troupe. | Correction d’occlusion constatée. Leur représentation demeure stylisée et sombre, conformément au choix de ne pas produire les détails graphiques. |
| `08-scorpion-departure.png` | Scorpion jaune-ocre affiché dans un insert rapproché, silhouette complète, queue et pinces lisibles sur fond sombre. | Aucun rectangle opaque ni membre coupé ; bonne lisibilité du prop. Cet insert ne démontre pas à lui seul un ancrage du scorpion sur une lame dans le monde. |
| `09-existing-boar-night.png` | Le sanglier existant est couché au niveau du sol, près de la troupe, dans la scène nocturne. | Ancrage et appartenance à la séquence lisibles ; aucune substitution par un cochon vivant inventé. |
| `10-day-trap-leaf-cover.png` | Feuilles de couverture visibles sous la troupe et le filet, après le passage au décor diurne. Les lignes du dispositif restent fines. | La couverture ne flotte pas ; bonne distinction nuit/préparation de jour. Le relief de feuilles paraît marqué, mais reste un tapis de sol dans cette vue. |
| `11-heart-leaf-jungle-layer.png` | Grande feuille au premier plan, tige arrivant au sol ; aucune frange verte gênante à cette échelle. | Décor lisible et raccordé. Taille élevée cohérente avec une très grande feuille de sous-bois ; espèce botanique non certifiée. |
| `12-medical-kit-perch-and-instruments.png` | Les pieds du Predator reposent sur le replat de la branche. Le nécessaire est posé derrière ses jambes ; le bas du gros support sort du cadre plutôt que de montrer une coupe flottante. Quatre instruments sont lisibles dans les vignettes. | Aucun ancrage défectueux identifié. Le panneau masque une partie haute du support, sans cacher la surface de contact des pieds ni le nécessaire. |
| `13-medical-treatment-instrument-details.png` | Gros plan de traitement lisible, instruments séparés dans le panneau, titre et description visibles au bas. | Pas de problème d’alpha ou d’occultation du geste principal ; ne pas confondre cette pose préexistante avec une animation complète des quatre outils. |
| `14-final-hunt-wet-ground-web.png` | Toile argentée transparente sur le relief gauche, correctement raccordée, sans teinte bleue artificielle visible en jeu. Elle est grande : environ 180–200 px de haut pour Dutch autour de 135 px. | Aucun défaut fonctionnel ; réserve artistique facultative sur son échelle. Une largeur de rendu d’environ 120–140 au lieu de 190 la rendrait plus discrète, si une échelle de premier plan plus proche du personnage est souhaitée. Le film ne fournit pas une mesure métrique exacte. |
| `15-final-hunt-fallen-branches.png` | Branches mortes basses au sol, sans bloc de terrain opaque. Le Hunter a les pieds un peu plus hauts que Dutch. | Les branches sont raccordées. La différence de hauteur du Hunter correspond à l’alternance de plan arrière `lane:1` prévue par la logique du duel ; ne pas l’attribuer au nouveau sol. |

## Réserves de portée

- Les supports du pickup sont presque entièrement occultés par les personnages dans la vue 05. Jante, courroie et eau sont vérifiables ; un contrôle visuel complet du calage requiert une vue plus dégagée.
- Le parent a annoncé un passage des vautours posés au premier plan et un changement d’ordre de rendu des poses projetées. Ces dernières modifications ne sont pas certifiées par les images du premier passage ; leur présence doit être confirmée par le contrôle final du parent.
- Les captures fixes ne permettent pas de vérifier la durée des FX ou une animation complète. Les résultats du script sur pause/expiration viennent du rapport automatisé et restent distincts de cette inspection.
- Aucune observation de cette revue ne transforme un candidat généré en asset approuvé artistiquement ou fidèle1:1.

## Addendum — toile du passage final

La capture [14-final-hunt-wet-ground-web.png](browser-final/14-final-hunt-wet-ground-web.png) a été inspectée après passage de la largeur de 190 à 140. La toile est plus discrète, reste raccordée au relief et conserve ses transparences ; aucun rectangle opaque ni halo coloré gênant n’a été observé. La réserve d’échelle formulée dans la seconde passe a donc été traitée.

Les contrôles automatisés finaux et leurs empreintes sont dans le [rapport final](browser-final/film-completion-report.json) et le [reçu consolidé](validation-receipt.json). Cette inspection ciblée de la toile n’est pas une nouvelle revue humaine exhaustive de tous les assets ; les tableaux précédents restent le compte rendu historique de leurs captures respectives.

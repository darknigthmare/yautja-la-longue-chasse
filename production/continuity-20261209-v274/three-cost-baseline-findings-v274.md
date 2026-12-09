# V274 — coût réel de Three : baselines avant modification

## Résultat mesuré

Les deux conditions corrigées sont `DIAGNOSTIC_COMPLETE` sur la source `140c0a8873b95b6241c02d0fb33c09c3d48b7599`. Le fichier `islesSceneV1.ts` porte le SHA-256 `a61bf36b9f0d24bdcb8b7a18b770e67e1f6b2eac0383fdf983d103dcc5853113`. Aucune source, ressource ou règle de rendu du jeu n'a été modifiée pendant ces relevés.

| Travail par image logique | Visible | Camouflé : réfraction | Camouflé : principal | Camouflé : somme |
|---|---:|---:|---:|---:|
| Appels de dessin d'ombres | 21 | 21 | 21 | 42 |
| Triangles d'ombres | 87 616 | 87 616 | 87 616 | 175 232 |
| Tous appels de dessin | 49 | 47 | 49 | 96 |
| Tous triangles dessinés | 180 074 | 180 070 | 180 074 | 360 144 |

Ces compteurs sont constants sur les six images détaillées de chaque condition. Les appels de dessin WebGL observés correspondent exactement aux totaux `renderer.info`. Les matrices des lumières après les deux passes d'ombres camouflées sont identiques dans **6 images sur 6**. Les compteurs de chaque passe d'ombres le sont aussi.

Dans Three 0.186.1, `renderer.info.reset()` précède `shadowMap.render()` : les compteurs relevés à la fin de chaque `renderer.render()` comprennent donc les ombres et la couleur. Ils ne décrivent pas seulement la vue principale, et la somme des deux passes camouflées doit être calculée explicitement.

## Temps observés et portée de l'attribution

Les sondes entourent les commandes originales du module réellement exécuté, `node_modules/three/build/three.module.js`. Les durées ci-dessous représentent l'occupation synchrone du thread principal ; elles ne mesurent pas isolément le GPU.

| Médiane, en ms | Visible : principal | Camouflé : réfraction | Camouflé : principal |
|---|---:|---:|---:|
| Passe Three complète | 210,80 | 120,15 | 84,30 |
| Matrices de scène | 0,25 | 0,20 | 0,20 |
| Projection, culling, géométries | 0,20 | 0,20 | 0,15 |
| Soumission des ombres | 0,70 | 0,50 | 0,65 |
| Phase opaque | 0,55 | 0,65 | 0,75 |
| Phase transparente | 208,70 | 117,50 | 81,75 |

La phase transparente concentre l'attente. Ses appels `texSubImage2D` occupent 1 625,80 ms au total pour 12 appels dans les six images visibles ; en camouflage, 698,90 ms pour six appels dans le fond et 499,90 ms pour six appels dans la vue principale. Il s'agit des mises à jour natives, avec deux couches corporelles actualisées par image logique et aucune mise à jour des optiques éteintes.

**L'appel où le thread attend n'identifie pas à lui seul le travail GPU responsable.** `texSubImage2D` peut attendre des commandes soumises auparavant. Il serait donc incorrect d'attribuer toute cette durée à la copie des octets Canvas, ou de conclure que les ombres ne coûtent que 0,50 à 0,70 ms sur le GPU.

Les contrôles montrent aussi de la variabilité. Pour le rendu de production complet, les médianes avant/détaillé/après sont 270,15 / 296,85 / 219,30 ms en visible, et 209,20 / 241,80 / 228,50 ms en camouflage. Ces fenêtres courtes n'établissent ni une différence causale entre conditions ni un gain de FPS.

## Correction ciblée justifiée par le travail répété

Le candidat minimal consiste à réutiliser la carte d'ombres calculée pour le fond camouflé **uniquement dans la seconde passe de la même image logique**. L'application remet alors en visibilité les billboards natifs, dont les plans ne projettent pas d'ombre et dont les volumes de remplacement sont cachés. Une garde doit conserver le chemin complet si un objet réaffiché projette réellement une ombre, y compris les groupes et leurs descendants visibles.

Les réglages originaux doivent être rétablis dans un `finally`. Les images suivantes conservent le comportement existant de recalcul. Cette correction n'exige donc pas de cache d'ombres entre images ni d'invalidation de la simulation, des personnages animés ou des zones chargées.

Si une preuve de pixels indépendante valide ce candidat, le travail camouflé attendu devient **75 appels et 272 528 triangles par image**, soit exactement **21 appels et 87 616 triangles supprimés**. Les réductions de travail sont de 21,875 % pour les appels et d'environ 24,33 % pour les triangles de cette condition. Ce sont des comptes de travail, pas des pourcentages de temps gagné. La condition visible doit rester à 49 appels et 180 074 triangles.

Un cache entre images demanderait une invalidation complète des transformées des lumières et de leurs caméras, des zones chargées, de la visibilité des casters, des poses animées, des géométries et des propriétés de matériau influant sur la profondeur. Il n'est pas justifié par cette preuve limitée. Modifier la taille des cartes d'ombres, la résolution, le rayon, les animations, la fraîcheur des poses ou la durée des flashes n'est pas nécessaire pour corriger le doublon observé.

## Protocole fixe

- Scène complète et fixture d'origine : 49 zones, 208 158 triangles de terrain chargés, 11 530 instances ; chasseur classique local et pair feral réel.
- Viewport 1 000 × 760, DPR 1 ; même Chromium/SwiftShader et mêmes options dans les deux rapports.
- Trois fenêtres, chacune composée de deux rendus de chauffe et six rendus mesurés : **24 rendus terminés par condition**, dont six avec détail des appels GL et des sous-phases Three.
- Même entrée publique `KeyL` ; la condition camouflée ajoute `KeyC`, attend le camouflage effectif supérieur à 0,99 et prend une capture avant la mesure.
- Aucun nouvel appel de rendu, aucune boucle d'animation ajoutée, aucune réécriture d'horloge, aucune capture, aucun readback et aucune entrée pendant la mesure.
- Les sondes sont additives et entièrement réversibles ; les appels GL conservent leur récepteur, leurs arguments, leur résultat et leurs exceptions. Les extensions GL ne sont pas instrumentées.
- Le camouflage effectif vaut exactement 0 ou 1 sur les 24 rendus de sa condition. L'énergie camouflée passe de 58,58 à 27,92 sans recharge forcée.
- Aucune erreur navigateur, aucun crash, aucun changement de source pendant les deux relevés corrigés. Fermeture des ressources, canaux audio, pair, navigateur et serveur confirmée ; sauvegarde de campagne inchangée.

Les deux captures ont été ouvertes et examinées. La capture visible montre les deux chasseurs. La capture camouflée montre le HUD « Camouflage actif », la silhouette locale devenue réfractive et le pair resté visible. Ces captures attestent les conditions ; elles ne constituent pas une comparaison de pixels après correction.

## Tentative initiale conservée

`three-cost-baseline-v273-visible` reste `DIAGNOSTIC_INCOMPLETE`. Ses 24 rendus étaient terminés, mais la sonde de condition lisait `hunterFrame.cloakAmount`, absent du frame local. L'assertion finale a donc échoué. Les sources exactes de ce diagnostic sont conservées dans son sous-dossier `diagnostic-source`.

La correction ajoute une observation de la valeur réellement assignée à `uIslesCloak`. Elle ne change ni l'application ni les fenêtres. La nouvelle tentative visible porte le nom distinct `three-cost-baseline-v273-visible-r2` ; la condition camouflée est `three-cost-baseline-v273-cloaked`. Les rapports initiaux n'ont pas été réécrits.

## Fichiers probants

- `three-cost-baseline-summary-v274.json` : synthèse, compteurs sommés par image, vérification des appels GL et SHA-256 des rapports/captures.
- `three-cost-baseline-v273-visible-r2/verification.json` : mesure visible complète.
- `three-cost-baseline-v273-cloaked/verification.json` : mesure camouflée complète.
- `instrumentation.json` dans chaque dossier : sources, modules réellement transformés, opérations inversibles et hashes de bundle.
- `condition-before.png` dans chaque dossier : condition avant mesure.
- `scripts/qa-isles-three-cost-v274.test.mjs` : deux contrôles d'intégrité du recorder, réussis avant mesure. Ils n'établissent pas l'acceptation artistique ou de performance du jeu.

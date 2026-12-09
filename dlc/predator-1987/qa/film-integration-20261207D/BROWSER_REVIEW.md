# Revue navigateur — intégration D

## Résultat et périmètre

La recette termine **13 contrôles et 20 captures**, sans exception navigateur ni requête HTTP en échec, sur le build **`0.4.0-candidate.10`**. Le reçu a été produit le **7 décembre 2026 à 12 h 10, heure de Paris**, dans Chromium **158.0.8127.0**.

Le [rapport complet](browser-final/film-integration-report.json) identifie le HTML par le SHA-256 :

`4eacbee749fa75d7c456d0b871e2c0d5ceae77415c55bdbe76e68d89c6b504cc`

Le HTML fait 359 605 octets. Les **192 images livrées** se décodent ; le manifeste distingue **184 assets de scènes normales**, **5 replis** et **3 éléments archivés**. Ce décompte ne signifie pas que les 192 images sont toutes placées simultanément dans le monde. Cette recette observe les **31 ajouts actifs du lot C et les 6 ajouts D**, puis vérifie leurs usages principaux. Elle conserve les quatre séquences existantes et leurs vingt cellules.

Les sources suivies sont restées identiques pendant le passage. Le moteur, les modules Art/Film/Progress, les données, le manifeste et les styles présents dans le HTML correspondent aux fichiers source. Le catalogue et le descripteur du lecteur préparé portent la même version et le même SHA de document. `finalEvidenceEligible:true` qualifie la cohérence technique de ce reçu ; ce champ n’est pas une validation artistique humaine.

## Observations par scène

| Captures | Résultat observé |
|---|---|
| [01 — Briefing](browser-final/01-briefing-native-table-and-ceiling.png) | Le fond et le bureau vides remplacent leurs versions aux accessoires déjà peints. Lampe de 36 px et bouteilles de 27 px reposent sur le bureau de 150 px, dégagé à droite des personnages. Le ventilateur de 170 px se situe sous la poutre du plafond. Les photographies gardent leur consultation rapprochée distincte. |
| [02 — Oiseaux posés](browser-final/02-hopper-perched-vultures.png), [03 — Envol](browser-final/03-vulture-flight-paused.png), [04 — Supports de Hopper](browser-final/04-hopper-canopy-support-and-shadows.png) | Les oiseaux passent au premier plan puis quittent la scène une seule fois. La pause réelle du lecteur fige la trajectoire. Tronc, mousse, canopée et branche sont présents ; leurs bords de coupe supérieurs prévus restent hors champ. Les silhouettes suspendues restent une adaptation sombre et groupée. |
| [04b — Reconnaissance](browser-final/04b-camp-reconnaissance-distant-figures.png) | Camion sur cales, pompe, écoulement, garde au chapeau et chef barbu apparaissent sur le plan distant. La courroie est reliée aux deux machines. Ces personnages d’observation ne créent pas de nouvelles cibles de combat. |
| [05 — Camp](browser-final/05-camp-variants-pickup-pump.png) | Le camion à roue arrière nue et cales remplace l’ancien pickup. La pompe et la sortie d’eau sont présentes. Les douze ennemis conservent leurs cinq apparences ; le chef ne devient pas une sixième variante répétée. |
| [06 — Impacts](browser-final/06-camp-native-effects-and-airborne.png) | Une grenade réelle produit les images natives de feu, fumée et étincelles, puis les poses projetées. Les particules précèdent ces poses dans le dessin. Les anciens aplats orange/rouge exacts comptent zéro pixel dans la capture. L’événement se fige avec la simulation puis expire après reprise. |
| [06b — Chapeau après assaut](browser-final/06b-camp-aftermath-supported-straw-hat.png) | L’assaut est terminé par les entrées clavier normales avant la capture. Le chapeau repose maintenant sur les sacs supérieurs du poste ; son bord inférieur recouvre le tissu. L’écoulement de la pompe a disparu après l’assaut. |
| [07 — Épave](browser-final/07-distant-wreck-behind-burned-hut.png) | L’hélicoptère est dessiné avant la hutte incendiée et le feu : le plan distant ne recouvre plus leurs premiers plans. |
| [08 — Scorpion](browser-final/08-scorpion-departure.png) | Le scorpion apparaît dans l’insert de départ du camp. Cet usage est un gros plan fixe, sans cycle de marche annoncé. |
| [09 — Sanglier nocturne](browser-final/09-existing-boar-night.png), [10 — Piège couvert](browser-final/10-day-trap-leaf-cover.png), [11 — Grande feuille](browser-final/11-heart-leaf-jungle-layer.png) | Le sanglier conserve sa scène de nuit. La couverture de feuilles et le fil bas apparaissent pendant la préparation de jour. La grande feuille est plantée sur la bande de sol, à 125 px de haut. |
| [12 — Panneau fermé](browser-final/12-medical-kit-closed-panel-before-treatment.png), [13 — Trousse en gros plan](browser-final/13-medical-treatment-case-closeup.png), [14 — Préparation](browser-final/14-medical-treatment-preparation.png), [15 — Application](browser-final/15-medical-treatment-application.png), [15b — Monde après soin](browser-final/15b-medical-kit-open-world-after-treatment.png) | Le vrai E transforme l’état fermé en insert du coffret ouvert et des quatre outils, puis affiche deux poses de soin distinctes. Après la cinématique, le monde garde le coffret ouvert avec les quatre outils attachés. Aucun panneau de détails médical ne les remplace. Les deux états du coffret reposent désormais sur le creux de bois visible. |
| [16 — Refuge et toile](browser-final/16-final-hunt-wet-ground-web.png), [17 — Branches mortes](browser-final/17-final-hunt-fallen-branches.png) | Le sol humide, la toile de 140 px liée au refuge et les branches au sol sont présents, sans avance artificielle de l’étape de combat. |

## Appuis relus dans les pixels

La [planche de contacts](CONTACTS_VISUAL_QA.png) contient uniquement des recadrages des captures finales, agrandis au plus proche voisin. Les rectangles de recadrage, facteurs d’échelle et SHA des captures d’origine figurent dans [son reçu](CONTACTS_VISUAL_QA.json). Elle ne remplace aucun PNG de jeu.

Le chapeau avait été placé sur la paroi du poste dans une revue précédente. Le point corrigé `(u=0,59 ; v=0,15)` correspond à la surface du sac avant dans les bornes du sprite. Le bord du chapeau touche maintenant le tissu ; aucune bande de jungle ne sépare ces pixels. Sa perspective reste celle de l’image native, sans certification d’orientation filmique exacte.

La vue dégagée depuis x≈2600 a également révélé un ancien appui transparent de la trousse. Le point du perchoir `(0,40 ; 0,47)` avait un alpha nul. Le nouveau point `(0,28 ; 0,51)` a un alpha de 252 dans le PNG natif. Le perchoir est déplacé de 75 pixels à droite, ce qui conserve une position proche pour les coffrets tout en les plaçant dans le creux. Les points propres des coffrets fermé `(0,42 ; 0,97)` et ouvert `(0,28 ; 0,97)` ont aussi un alpha de 252. La lecture des captures 12 et 15b confirme la disparition du vide de jungle sous leur bord gauche.

Ces mesures établissent un contact local et sa lecture dans le rendu. Elles ne constituent pas une simulation mécanique de toutes les surfaces de l’objet.

## Séquence médicale réellement rendue

Chaque pause attend les identifiants des images **déjà dessinées**. Attendre uniquement le début de l’état cinématique pouvait auparavant capturer l’ancienne image du monde. Le passage final observe :

| Temps simulé capturé | Image observée |
|---|---|
| Avant E | Panneau principal fermé, volet supérieur déjà relevé ; Hunter à portée d’interaction. |
| 0,125 s | Coffret vide assemblé avec les quatre outils individuels, dans le gros plan initial de 0 à 0,75 s. |
| 0,821 s | `hunter-healing-prep`, après le gros plan. |
| 1,570 s | `hunter-healing-apply`, après la transition prévue à 1,5 s. |
| Après la cinématique | `medicalTreated:true`, trousse ouverte et outils dans le monde. |

Les durées observées sont des échantillons de rendu, pas des nouvelles durées de gameplay.

## Raccord au lecteur et reproduction

La recette utilise `buildArchiveDlcFiles` avec le catalogue réel. Elle vérifie les empreintes du document et des images du build, puis ouvre son résultat dans un iframe avec le pont réel `YautjaArchiveHost`. Déplacement, menus, grenade et soin utilisent les entrées clavier/clics normales ; la lecture de l’état passe par l’API de diagnostic en lecture seule. La préparation est isolée dans un dossier temporaire et n’écrit pas une installation publique.

Depuis la racine du dépôt, avec les dépendances du projet et Chromium disponibles :

```bash
node dlc/predator-1987/qa/film-integration-20261207D/verify-integration.mjs /tmp/predator1987-qa-new final
```

`PREDATOR_CHROMIUM_PATH` permet de fournir le chemin de Chromium. Un nouveau dossier de sortie est exigé pour conserver les reçus précédents. Le [script exact exécuté](browser-final/verification-script.source.txt) porte le SHA-256 `0dc626f383003224fe7d930c8ec5ccc2ebccaceb11e814bede17e762177bdb38`. Le [manifeste copié lors de l’essai](browser-final/asset-build.source.json) fixe les fichiers livrés.

## Limites maintenues

La recette contrôle le préparateur, le lecteur dans un iframe et les scènes ciblées ; elle ne parcourt pas l’interface React complète du Mausolée, une campagne entière ou un appareil mobile physique. Les tests de continuité et la recette complémentaire des scènes d’arrivée/pont sont des preuves séparées.

La courroie et l’eau sont des connexions visuelles statiques. L’envol et les corps projetés utilisent des poses fixes déplacées par la simulation, sans nouveaux dessins d’animation annoncés. Les oiseaux sombres restent parfois peu contrastés dans le feuillage ; les acteurs du premier plan peuvent occulter certains gardes et la pompe. La bande de sol humide se distingue encore du fond peint. Le scorpion et certains documents utilisent volontairement un insert rapproché.

Cette preuve d’intégration ne certifie pas une fidélité 1:1 au film ni une approbation artistique humaine. Les études exclues restent exclues, notamment le bidon rouge non attesté. Aucun PNG source n’a été retouché pour produire cette recette, ses captures ou ses corrections d’appuis.

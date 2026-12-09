# Recette du duel — 7 décembre 2026

La recette finale porte sur **`0.4.0-candidate.8`**, avec **154 images livrées**, **4 séquences articulées** et **20 cellules dessinées**. Les rapports `03` correspondent au moteur final : contact du duel corrigé et maîtrise historique des munitions préservée.

- HTML : `JOUER_PREDATOR_1987.html`, **305 801 octets**.
- SHA-256 final : `acab1fa9c7005914ad8626ae2e8229163c5754403fc5f651b0bd57b49131d48d`.
- Recette principale : **9 contrôles réussis**, **18 captures**, **8 prélèvements des pixels du canvas**.
- Complément Dutch face au Hunter démasqué : **3 contrôles réussis**, dont deux préparations reprises et **un scénario visuel supplémentaire**, **6 captures**, **4 prélèvements de pixels**.
- Les deux passages finaux ont des sources stables et **zéro erreur JavaScript ou HTTP**.

## Reçus à consulter

| Reçu | Contenu |
| --- | --- |
| [Rapport navigateur principal, passage 03](browser-duel-03/duel-continuation-report.json) | H15, P12 dans le lecteur installé, pause/reprise, barrage et fenêtre de 390 px |
| [Complément H15:3, passage 03](browser-human-unmasked-03/duel-continuation-report.json) | Quatre poses de frappe de Dutch après démasquage par interaction réelle |
| [Montage des deux frappes démasquées](rendered-unmasked-punches-final-03.jpg) | Huit extraits des pixels réellement dessinés dans le canvas |
| [Provenance du montage](rendered-unmasked-punches-final-03.sources.json) | Chemin et empreintes de chaque PNG source, temps et indice de pose |
| [Synthèse des vérifications](verification-summary.json) | Comptes, empreintes, environnement et production des 162 fichiers du lecteur installé |
| [Tests moteur et packaging](node-tests-final.tap) | **129 tests réussis, zéro échec, zéro saut** |
| [Contrôle des nouveaux PNG](asset-qa.json) | **4 fichiers contrôlés, 4 valides**, canal alpha et dimensions |
| [Journal du build final](build-final.log) | Génération de l’HTML et des images du runtime |

Le montage est une image de revue, compressée en JPEG. Les prélèvements PNG et leurs empreintes restent conservés séparément. Chaque passage conserve également une copie de `ASSET_BUILD.json` et du script exact ayant produit ses preuves.

## Scénarios exécutés

Les parcours utilisent les boutons du menu et les touches de jeu. Aucun état privé du moteur n’est injecté. Les chapitres terminés sont vérifiés dans la sauvegarde réellement écrite par le code de production.

| Parcours | Vérification | Capture représentative |
| --- | --- | --- |
| Chargement | Les 154 images demandées sont décodées ; les quatre nouveaux PNG correspondent aux empreintes du manifeste. | Rapports JSON |
| H13, H14, H16 | Chargement réel, réserve historique à 30, J/K sans consommation ni action armée, HUD `—`. États et texte DOM avant/après consignés dans `disarmedChapterChecks`. La maîtrise de fin de chapitre est vérifiée séparément en test unitaire. | [Rapport des états](browser-duel-03/duel-continuation-report.json) |
| H15, ouverture | Trois actions de flèche consomment une unité chacune, touchent au temps prévu et permettent d’atteindre la survie puis l’état désarmé. | [Flèche en vol](browser-duel-03/01-human-arrow-flight.png) |
| H15, frappe | Les quatre dessins de frappe de Dutch apparaissent sans consommer de munitions ni ajouter de points au compteur de l’ouverture ; retour à la garde. | [Dutch, pose de contact](browser-duel-03/03-dutch-punch-frame-2.png) |
| H15, fin | Rampement sous les racines, déclenchement du contrepoids, Hunter immobilisé au même point pendant la fuite, fin de chapitre sauvegardée. | [Hunter sous le tronc](browser-duel-03/05-human-counterweight-fallen.png), [fuite de Dutch](browser-duel-03/06-human-flight-from-fallen.png) |
| P12, lecteur installé | Plasma, retrait du masque, quatre dessins de frappe, contact, Dutch conservé vivant et sans trophée. Pause publique avant le contact, reprise au même instant de l’action. | [Contact corrigé](browser-duel-03/07-predator-punch-frame-2.png), [pause](browser-duel-03/07-predator-punch-host-pause.png) |
| P12, fin | Après le contrepoids, déplacements et attaques restent bloqués ; E active le bracelet sur place ; fin sauvegardée dans le stockage du lecteur. | [Hunter immobilisé](browser-duel-03/08-installed-hunter-under-counterweight.png) |
| H08, barrage | Un vrai tir consomme une munition et émet `forest-hit-splinters` ; la pause conserve l’effet, la reprise le laisse expirer. | [Éclats du barrage](browser-duel-03/09-installed-barrage-splinters.png) |
| Fenêtre de 390 × 844 | Contact du duel et scène finale visibles, canvas dans la fenêtre, pas de débordement horizontal ; E permet de terminer P12. Entrées au clavier. | [Contact](browser-duel-03/10-mobile-predator-contact.png), [contrepoids et bracelet](browser-duel-03/11-mobile-hunter-under-counterweight.png) |
| Complément H15:3 | Le chemin réel des flèches et de la survie est repris, E retire le masque, puis les quatre poses de Dutch sont capturées devant le Hunter démasqué. | [Dutch contre Hunter démasqué](browser-human-unmasked-03/12-dutch-unmasked-punch-frame-2.png) |

La recette complète et son complément représentent donc **dix scénarios distincts** ; les trois contrôles du complément ne sont pas trois nouveaux parcours indépendants.

## Mesure et revue visuelle

Playwright Clock avance le temps du navigateur. Les poses sont prélevées à environ **0,016 s**, **0,144 s**, **0,256 s** et **0,448 s** après l’entrée réelle. Le moteur déclare les indices `0`, `1`, `2`, `3`, et les quatre zones rendues ont quatre empreintes RGBA différentes pour chaque acteur. La pose de contact commence à **0,24 s**. La pause utilise l’API publique `YautjaArchiveHost.setPaused`, tandis que les observations passent par `Predator1987ReadOnly.snapshot()`.

La revue des captures finales confirme ces points concrets :

- En P12, le poing du Hunter et le témoin d’impact atteignent maintenant le visage de Dutch. Les pieds de Dutch restent sur le même appui au sol.
- En H15:3, le bras tendu de Dutch atteint le torse du Hunter démasqué.
- Après le contrepoids, la tête et le bras gauche du Hunter restent visibles. Le tronc horizontal recouvre la partie droite de son bas du corps, sans passer sur son visage.
- Le Hunter ne marche plus pendant la fuite de Dutch. Dans P12, l’activation du bracelet reste disponible à sa position immobilisée.
- À 390 px, les indications de chapitre, d’objectif et d’interaction restent visibles. Il s’agit d’une vérification de mise en page et d’entrées clavier dans une fenêtre étroite.

## Pourquoi trois passages

Les dossiers [browser-duel-01](browser-duel-01/duel-continuation-report.json) et [browser-human-unmasked-01](browser-human-unmasked-01/duel-continuation-report.json) sont conservés sans modification. Ils portent sur l’HTML SHA-256 `d77994168df535df121223c8f380ddb720e662ef0f3251be3ec3e6747f8e6bd3`.

Le passage `01` réussissait les contrôles fonctionnels. Sa revue visuelle a toutefois révélé que le poing du Hunter passait trop haut et trop loin du visage de Dutch dans P12. Le moteur a ensuite été corrigé : échelle de Dutch cible à `1.08` pendant le duel, appui au sol conservé, portée de frappe du Hunter ramenée à `100` et hauteur d’effet d’impact ajustée. La recette fait désormais approcher le joueur vers `x=815` par déplacement réel, devant une cible située à `x=900`.

Les passages [browser-duel-02](browser-duel-02/duel-continuation-report.json) et [browser-human-unmasked-02](browser-human-unmasked-02/duel-continuation-report.json) ont été entièrement rejoués sur l’HTML SHA-256 `b9c2d4d0ae9136268bc2ecbfc287fd452214b1b9339ebe271d3dc9f9ab98663a`. Ils confirment le contact corrigé et sont conservés avec leur montage et leurs empreintes d’origine.

Une revue indépendante a ensuite repéré une régression de score : mettre la réserve à zéro au chargement de H13, H14 et H16 rendait impossible l’insigne historique « munitions ≥ 50 % ». Le moteur rétablit la réserve interne de 30 dans ces trois chapitres, en gardant les attaques bloquées et le HUD `—`. Le nouveau test unitaire utilise les vraies fonctions `loadChapter` et `finishChapter` et vérifie l’insigne sauvegardé.

Les passages `03` rejouent les deux recettes sur l’HTML final, avec un contrôle supplémentaire du chargement réel, de J/K et du HUD dans H13, H14 et H16. Ils n’ajoutent pas de captures répétitives pour ce contrôle : ses états avant/après sont inscrits dans le rapport. Les captures `01` et `02` ne sont pas réattribuées au moteur final.

## Reproduire

Depuis la racine du dépôt, avec `playwright-core` et `sharp` disponibles :

```bash
PREDATOR_CHROMIUM_PATH=/tmp/chromium node dlc/predator-1987/qa/continuation-20261207B/verify-duel-continuation.mjs dlc/predator-1987/qa/continuation-20261207B/browser-duel-04
```

Complément H15:3 :

```bash
PREDATOR_CHROMIUM_PATH=/tmp/chromium node dlc/predator-1987/qa/continuation-20261207B/verify-duel-continuation.mjs dlc/predator-1987/qa/continuation-20261207B/browser-human-unmasked-04 --human-unmasked-only
```

Choisir un nouveau répertoire à chaque exécution : le script refuse d’écraser un rapport existant. `/tmp/chromium` est le binaire utilisé dans cet environnement, version `158.0.8127.0` ; adapter la variable sur une autre machine.

Le script compare avant et après onze sources du runtime : HTML, `ASSET_BUILD.json`, manifeste artistique, séquences, moteur, runtime artistique, données du jeu, progression, styles, template et script de build. Les métadonnées éditoriales de `manifest.dlc.json` ne font pas partie de cette empreinte. Les empreintes natives des quatre nouveaux PNG sont vérifiées séparément à l’ouverture.

## Portée des résultats

Ces preuves couvrent les parcours ciblés et leur intégration dans le lecteur installé. Elles ne constituent ni une traversée intégrale des deux campagnes, ni un essai tactile sur téléphone physique, ni une validation artistique humaine du film à l’échelle 1:1.

La flèche d’ouverture utilise le projectile déjà disponible ; aucune animation complète de tir à l’arc n’est annoncée. Aucun lancer de lance n’est inventé. Les nouvelles feuilles montrent quatre dessins de frappe par acteur ; la fidélité artistique et la couverture de toutes les actions du film restent distinctes de ces contrôles techniques.

Les dépendances employées viennent du runtime de cet environnement. Les contrôles CI avec dépendances verrouillées et le build complet de l’application principale restent des vérifications séparées.

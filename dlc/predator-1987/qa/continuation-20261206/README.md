# QA de la continuation Predator (1987) — 6 décembre 2026

Ce dossier conserve les vérifications locales de candidate.5 et les preuves des essais successifs. **Chaque reçu est attaché à son propre build.** La correction finale du cadrage de l’insert de soin dispose d’un reçu ciblé de cinq contrôles et deux captures ; les passages antérieurs ne sont pas réattribués à ce dernier build.

## Registre des exécutions

| Exécution | Résultat | Captures | Empreinte HTML |
|---|---|---:|---|
| [Tests Node](node-tests.tap) | **83 / 83 réussis**, aucun échec, avant la dernière retouche de composition | — | Les tests portent sur les sources et règles visées dans le reçu |
| [Régression générale](browser-regression-01/browser-report.json) | **21 contrôles réussis**, lot à 116 PNG | **27** | `dc62bb418638bfef15de934930623122b6397b6150c3e5a157cea6a065718923` |
| [Premier essai mouvement/scènes](browser-motion-scenes-01/motion-scenes-report.json) | **Échec conservé** : seules 6 cellules de marche sur 8 observées dans 40 échantillons | 3 captures de scène + [échec](browser-motion-scenes-01/failure.png) | `6cbe290c38a6cc6f18adb120d331f1d0fea28bdae2939b1c61e4d4508efb7bde` |
| [Second essai mouvement/scènes](browser-motion-scenes-02/motion-scenes-report.json) | **13 contrôles réussis**, 80 échantillons, lot à 117 PNG avant la correction finale de composition | **25** | `3e50880296062e00bf011ca9411a0c11ee2a94a2f4ed7aaefd5ee7837869d44f` |
| [Composition finale du soin](browser-treatment-composition-01/treatment-composition-report.json) | **5 contrôles réussis**, lot final à 117 PNG, sources stables, aucune erreur ou requête échouée | **2** | `667215db7f979205ba160d0c0eee45a5399a165dfc1d8f3f5032b330154e3ee1` |

Les dossiers contiennent aussi la copie du script effectivement exécuté et le reçu du build. Les empreintes de sources dans chaque JSON permettent de distinguer un changement du jeu d’un changement du vérificateur ou de ses métadonnées. Le fichier [node-tests-initial.tap](node-tests-initial.tap) conserve un reçu antérieur ; il ne remplace pas les 83 résultats du fichier courant.

### Premier essai de mouvement : échec d’observation conservé

Le vérificateur initial prenait 40 échantillons et réalisait des captures pendant le déplacement. Les intervalles de capture ont sauté certaines phases ; six des huit indices ont été observés, ce qui a fait échouer l’assertion exigeant les huit. Le contrôle a été repris avec **80 échantillons** et a observé toutes les cellules.

Les empreintes de `src/browser-engine.js`, `src/art-runtime.mjs` et `src/art-sequences.json` sont identiques dans les deux reçus. Aucun correctif moteur n’explique ce passage. Le manifeste et les sorties construites ont été régénérés après une actualisation des notes de provenance, d’où des empreintes HTML différentes. Le premier échec et son script de 40 échantillons restent visibles.

## Portée des contrôles

### Régression générale sur le lot à 116 PNG

Le [script de régression](verify-regression.mjs) contrôle le chargement depuis un dossier local et un serveur HTTP local, le prologue orbital, l’arrivée paisible, le briefing, l’insertion et le rappel. Il vérifie également le camp, l’insert de bureau, la trace verte, le kit médical, les états du filet, le détail du rasoir, le passage eau/boue, le duel démasqué, les explosions lointaines et l’extraction.

Les contrôles incluent des viewports de 320 et 390 px, les menus et le HUD au clavier, le pont du lecteur Mausolée dans une iframe, ainsi que les replis provoqués par l’absence du Huey ou du filet occupé. Les deux réponses HTTP 404 correspondantes sont **intentionnelles** et consignées ; la liste des erreurs JavaScript est vide.

Le libellé anglais « published folder » désigne le dossier servi en HTTP local par le vérificateur. Il ne constitue pas une preuve de publication ou de déploiement.

### Mouvement et scènes sur le lot à 117 PNG

Le [script mouvement/scènes](verify-motion-scenes.mjs) couvre :

- Le décodage des images et des deux atlas ; la sélection des huit cellules de marche, le retour à la pose fixe, les limites du monde, les directions opposées et le déplacement inversé.
- Les quatre plans de cabine montrant les sept personnages assis sur le banc du décor.
- Le trio de retraite initiale dans H10, puis le duo Dutch/Poncho et Anna séparée en avant dans les scènes tardives.
- L’enregistrement de fin de H12 avant la chute, le raccord vers H13, les quatre cellules de nage, le repos à la surface, la sortie de rive basse et le passage au costume boueux.
- La cible Poncho portée dans P09 et la visibilité des survivants après le tir.
- Les deux états du soin facultatif, son usage unique et le retour au même emplacement.
- La pause du lecteur installé, le relâchement des touches tenues et le repli vers la pose fixe lorsqu’une feuille de marche est volontairement indisponible.

Le seul 404 du second essai concerne cette feuille de marche rendue volontairement manquante. La liste des erreurs JavaScript est vide. Le passage des contrôles de soin certifie leur déclenchement et leur retour sur ce build ; leur composition a ensuite été corrigée et vérifiée séparément.

### Repères visuels

| Sujet | Preuve |
|---|---|
| Trio initial | [06a-early-carried-trio.png](browser-motion-scenes-02/06a-early-carried-trio.png) |
| Duo tardif et Anna | [06b-late-carried-duo.png](browser-motion-scenes-02/06b-late-carried-duo.png) |
| Nage au repos | [08-swim-idle.png](browser-motion-scenes-02/08-swim-idle.png) |
| Pose de berge | [10-bank-crawl.png](browser-motion-scenes-02/10-bank-crawl.png) |
| Chute | [07-waterfall-descent.png](browser-motion-scenes-02/07-waterfall-descent.png) |
| Préparation du soin avant correction de composition | [14-healing-prep.png](browser-motion-scenes-02/14-healing-prep.png) |
| Application du soin avant correction de composition | [15-healing-apply.png](browser-motion-scenes-02/15-healing-apply.png) |
| Préparation du soin après correction | [01-healing-prep-full-frame.png](browser-treatment-composition-01/01-healing-prep-full-frame.png) |
| Application du soin après correction | [02-healing-apply-full-frame.png](browser-treatment-composition-01/02-healing-apply-full-frame.png) |

Les quatre images de cabine, les captures de marche/nage et les autres états sont listés dans le champ `captures` des rapports JSON.

## Contrôle final de composition du soin — réussi

Une revue des images avait identifié l’apparence de rectangle flottant de l’insert de soin. Le moteur utilise désormais un cadrage couvrant le viewport cinématique ; les deux PNG natifs ne sont pas retouchés. La modification de `art-runtime.mjs` se limite au pied vertical `605 → 720` et à la hauteur `470 → 720`, avec le centre horizontal `640` conservé.

Le [vérificateur ciblé](verify-treatment-composition.mjs), son [reçu](browser-treatment-composition-01/treatment-composition-report.json) et la [revue visuelle](browser-treatment-composition-01/visual-review.json) documentent la correction :

| Élément | Résultat |
|---|---|
| Build après correction | HTML **232 495 octets**, SHA-256 `667215db7f979205ba160d0c0eee45a5399a165dfc1d8f3f5032b330154e3ee1` |
| Images du lecteur | **117 décodées**, **114 699 586 octets** inchangés par le correctif |
| Préparation et application | **Deux captures** ; bords natifs rejetés aux limites du cadre, rectangle flottant supprimé |
| Rectangle de chaque insert dans le cadre 1280 × 720 | `x = [−31,7647… ; 1311,7647…]`, `y = [0 ; 720]`, rapport d’aspect conservé |
| Commandes protégées, usage unique, retour à la même position | **Réussis**, durée de trois secondes conservée |
| Résultat ciblé | **5 / 5**, `passed: true`, `sourceStable: true` |
| Erreurs navigateur / requêtes échouées | **0 / 0** |
| Couverture des sources | Cinq empreintes recalculées après la correction |

Les côtés dépassant légèrement le viewport sont masqués à l’affichage ; aucune image native n’est recadrée ou étirée. La revue constate que le geste et le titre restent lisibles. Elle conserve `humanValidated: false` et `canonical1to1Validated: false`.

Les 21 contrôles généraux et les 13 contrôles de mouvement restent attachés aux empreintes du registre, sans prétendre avoir été rejoués après cette correction. Le contrôle ciblé porte sur un viewport de bureau ; il ne certifie pas un appareil tactile physique.

## Environnement mesuré

| Composant | Version réellement utilisée |
|---|---|
| Node | **24.22.3** |
| sharp | **0.35.5** |
| Playwright Core | **1.62.1** |
| Chromium | **158.0.8127.0** |

L’environnement local diffère des versions de certaines dépendances déclarées par le dépôt, notamment sharp et Playwright. Les fichiers de dépendances et de verrouillage ne sont pas modifiés pour présenter cet environnement comme identique à celui du dépôt. Les reçus JSON donnent les versions utilisées.

Les scripts utilisent Chromium disponible localement, éventuellement indiqué par `PREDATOR_CHROMIUM_PATH`, et attendent un build de dossier dont `ASSET_BUILD.json` décrit les images relatives. Depuis la racine du dépôt, une nouvelle exécution doit écrire dans un **nouveau dossier** afin de préserver les preuves précédentes :

```sh
node dlc/predator-1987/qa/continuation-20261206/verify-regression.mjs /tmp/predator-regression-review-new
node dlc/predator-1987/qa/continuation-20261206/verify-motion-scenes.mjs /tmp/predator-motion-review-new
```

Ces commandes décrivent la reproduction ; leur présence ne constitue pas le reçu d’une exécution supplémentaire.

## Ce que ces preuves ne certifient pas

L’inventaire de source contient **117 PNG indexés, 115 actifs, 114 sélectionnés dans les états normaux**, un repli actif `dutch-river` et deux images de galerie. Il compte **16 nouveaux PNG** et **une nouvelle étude archivée**, ainsi que **deux atlas / 12 cellules**. Les [données de couverture](../../v0.4.0/docs/SCENE_COVERAGE_CONTINUATION_20261206.json) conservent **246 concepts, dont 53 sans ressource spécifique**.

Ces contrôles ne donnent pas de validation artistique humaine ni de fidélité 1:1. Les paires de marche **1/5, 2/6 et 3/7** restent visuellement proches ; l’alternance complète des jambes n’est pas prouvée par la sélection des huit indices. La cabine est plus large que les plans du film. Portage, chute, berge et soin restent des poses fixes ; les régions invisibles sont reconstruites.

La régression ne parcourt pas chaque possibilité des campagnes. Les tailles mobiles sont testées avec les commandes clavier, sans certification tactile sur appareil physique. L’intégration Mausolée emploie une iframe locale, pas l’ensemble de l’application de production. Aucune réussite de CI, publication GitHub ou mise en production n’est déclarée ici.

Voir aussi la [note de livraison](../../v0.4.0/docs/DELIVERY_CONTINUATION_20261206.md), la [couverture détaillée](../../v0.4.0/docs/SCENE_COVERAGE_CONTINUATION_20261206.md) et les [limites des images de mouvement](../../v0.4.0/docs/VISUAL_REFERENCE_CONTINUATION_20261206-water-motion.md).

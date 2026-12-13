# Réserve V8 — cadrage natif, qualification et reprise de publication

## Ce qui change

V8 termine la qualification de la PR #314 après V7. Le changement de production corrige le découpage des cibles natives dans `EarthDuelSceneV208` : un clip propre à chaque instance React limite l’image à la cellule source de l’atlas, avant sa mise en miroir. Les marges de mise à l’échelle ne laissent plus apparaître des fragments de la cellule voisine. L’échelle reste uniforme et l’appui au sol est conservé.

Les ressources réellement requises par les accompagnants et les recettes sont aussi déclarées : les quatre têtes natives, les pièces arrière Rhino, le manifeste V18 et l’atlas Reef. Le banc Endgame retourne ses contrôles à la ligne sur petit écran et conserve un contrôle à 320 pixels. La recette de capture attend l’arrivée visible du filet sur le Cryostalker après la décision réelle du réducteur. La recette d’art contrôle le renderer partagé des six faunes et garde un Reef Stalker natif pour vérifier le chemin SVG historique.

Les protections de capture, personnages uniques, quêtes, coûts, reçus et sauvegardes gardent leurs règles. V7 fournit toujours le lancer articulé, les réactions des six faunes et les portraits des soutiens. V8 ne crée pas une nouvelle espèce, un nouveau pouvoir ou un nouvel état de mort.

## Résultats locaux récupérés

| Recette | Contrôles réussis | Captures |
| --- | ---: | ---: |
| Chasseur Endgame, filet, gabarits et mobile | 183 | 23 |
| Raccords DOM/Canvas/SVG et découpe de l’atlas | 383 | 24 |
| Admission, déploiement, recapture, retour et reprise | 25 | 7 |
| Préparatifs et chasse hybride, mobilité et sauvegarde | 93 | 22 |
| **Total navigateur** | **684** | **76** |

S’ajoutent 12 tests Node ciblés, 24 contrats d’inventaire, le typage strict de 26 cibles et le lint des six fichiers modifiés. Les journaux originaux sont conservés dans le dossier de preuves. Les essais ont utilisé les composants et moteurs de production dans des bancs déclarés ; ils ne constituent pas une campagne intégrale jouée dans GameClient.

Le témoin négatif de découpe conserve exactement les pixels du corps : 23 019 sur ordinateur et 2 058 sur mobile. Retirer le seul clip fait réapparaître 128 et 12 pixels parasites ; avec le clip, ces marges n’en contiennent aucun. Six instances simultanées, leurs deux orientations et les indices de cellule bornés ont aussi été contrôlés.

## Sources et inventaire

La source locale qualifiée `5654cc1222b6d64a5d43d12d8906facbfd021d53` correspond au commit distant `1a7567e47d121e011209b2cc1c13e927fc717739` : leurs arbres sont identiques, `f123495dbd7f32e4ce8e9bb2789aa9dbdd0b6e9a`. La [correspondance de publication](../qa/current-integration-20261208/publication-recovery.json) conserve les trois étapes de code et distingue les nouveaux commits des anciennes exécutions.

L’inventaire officiel contient **7 103 entrées**, soit **412 ajouts et 34 modifications sans retrait** depuis la précédente admission. La déclaration V113 couvre 3 422 chemins, 385 de plus que V7. L’union des empreintes des quatre recettes comporte 1 441 chemins ; tous correspondent exactement à l’inventaire récupéré. Le rapport hybride ne consigne pas d’empreintes d’assets, et cette reprise ne lui en attribue aucune.

## Reprise après interruption

L’environnement d’exécution a redémarré pendant la publication. Les sources, l’inventaire, le reçu brut de génération, ses journaux, la matérialisation et les deux archives ont pu être récupérés avec leurs identités exactes. Les captures et rapports bruts gardent leurs dates, empreintes et anciens champs `gitHead`.

L’archive des 76 captures est conservée en 38 segments binaires avec une somme de contrôle globale. Le [dossier QA](../qa/reserve-continuation-v8-20261210/README.md) donne la commande qui reconstitue le ZIP original. Le texte de cette note, l’admission et les rapports de récupération sont nouvellement rédigés ; ils ne sont pas présentés comme les anciens fichiers de revue locaux retrouvés à l’identique. La récupération ne constitue pas une nouvelle exécution du navigateur ou du générateur.

## Limites encore ouvertes

La revue humaine des silhouettes et de la continuité anatomique reste ouverte. Les 75 contours Homeworld et 81 projections des Isles de l’audit V5, soit **156 dettes graphiques**, restent à traiter. Le profil Assassin conserve sa limite de représentation et les cycles courts ne sont pas des animations longues polies.

Les résultats distants doivent être lus sur la tête publiée de la [PR #314](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/314/checks). Les échecs V7 restent des échecs historiques ; la fusion et la mise en ligne sont des étapes distinctes et ne sont pas attestées par les essais locaux.

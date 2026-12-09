# Essayage des biomasks sur les chasseurs jouables

Ce document conserve les résultats d'une passe historique portant sur 461 options équipables, comprenant les 33 masques antérieurs et les éditions alors documentées dans les deux registres. La face frontale de Kwei et la vue oblique au photogramme rouge restent dans la même fiche. La vue rouge sert à l’inspection.

## Résultats de la passe historique

Ces valeurs décrivent la passe d'essayage documentée ci-dessous ; elles ne sont pas recalculées depuis le catalogue actuel.

| Contrôle | Résultat |
|---|---:|
| Morphologies jouables | 6 |
| Styles de tête par morphologie | 2 |
| Images de tête distinctes | 10 |
| Assemblages masque / morphologie / style | 5532 |
| Vérifications de calques dans la forge et la cité | 11064 |
| Paires OldSchool et jeu à transparence portée identique | 133 |
| Montages équipés contrôlés dans le Canvas de mission | 5532 |
| Contrôles du retrait dans le Canvas | 12 |
| Rendus Canvas comparés pixel par pixel | 20 |
| Paires de rendus d’archive et de finitions à transparence portée identique | 65 |

Les repères des tempes, des yeux et du menton sont relevés sur les têtes et sur les silhouettes peintes. La référence Classic place les yeux au point (156, 60,5) sur la toile de 256 × 384. Pour le Super Predator à tête de clan, le centre passe à (167, 61,3) avec une échelle de 1,20. Les cornements, les défenses et les antennes entrent dans le calcul de largeur. Les casques fermés utilisent une variante de tête aux mandibules repliées. Les visières et les respirateurs conservent les mandibules visibles. La position de l’émetteur triangulaire suit la surface peinte du masque et l’os de la tête.

![Ancienne et nouvelle attache sur six masques](../../docs/art/biomasks/essayage-avant-apres.jpg)

Huit éditions BD du jeu présentaient des aplats verts en jeu. Les masters de Smiley, Splitter, Springheeled Jack, Three-Mandibled, Top-Knot, Two Stripes, Shorty et Predator X ont été nettoyés et recolorés à partir de leur matière et de leur édition hommage. Sur Smiley, Springheeled Jack et Top-Knot, le détourage de l’hommage a aussi été nettoyé.

Le contrôle Chromium monte les deux composants de production, alterne le sens et la pose, puis relève le fichier de tête, le calque et les quatre coordonnées du masque. Le contrôle systématique du Canvas intercepte la véritable opération de dessin pour chaque masque sur les douze combinaisons, en vérifiant l’image, le rectangle de destination, la matrice de l’os de tête et le sens du personnage. Les douze combinaisons sont également inspectées à visage découvert. Le contrôle visuel appelle le rendu de chasse avec le personnage au repos et en course inversée, masque retiré puis équipé. Il compare les rasters des cinq modèles montrés ci-dessous. La projection en deux dimensions conserve l’angle de vue du dessin, y compris lorsque les mandibules du personnage tournent en trois-quarts. Certaines faces et vues latérales sont reconstituées ; leur fiche indique la source et les limites de la vue.

![Comparaison des rendus de mission](../../docs/art/biomasks/essayage-canvas.jpg)

[Six essayages de cette passe en mission](../../docs/art/biomasks/biomasks-essayage-en-mission.jpg) · [Repères relevés sur chaque modèle](reperes-mesures.json) · [Dimensions et empreintes des paires équipées](calques-portes.json) · [Test des deux familles de têtes](../../tests/biomask-socket-fit.test.mjs)


## Reprise du 9 décembre 2026

Le relevé des registres à `86fa64f75eca9a109f620591c6a9b9fdddac4679` compte 445 éditions, dont 442 équipables, plus 33 masques antérieurs : **475 choix de masque**, hors visage découvert. Les nombres d'assemblages testés dans la passe historique ne sont pas étendus à ces choix supplémentaires.

[Trois reconstructions et exports Abyss / Cyclone / Vapor](reprise-20261209/README.md) sont disponibles avec leurs références et leurs métriques. Leur export CLI a été reproduit et les six PNG décodés indépendamment ; leur essayage porté reste à effectuer. Ils n'ajoutent pas encore de choix équipé. Les masques autonomes Witch, Exalted et Gladiator restent à produire depuis des vues officielles inspectées.

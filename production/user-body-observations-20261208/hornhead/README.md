# Hornhead — corps modulaire ajouté le 8 décembre 2026

Le kit `observations-hornhead` fournit une anatomie propre à l’adaptation Hornhead de **Predator: Life & Death / NECA Series 18**, avec quinze segments animables et treize éléments d’équipement amovibles. Le front allongé, la couronne de nodules, les petites bases de cornes frontales, la peau ocre mouchetée et les mandibules suivent les photographies de la figurine inspectées. Ce personnage ne sert pas à définir une nouvelle « race » biologique.

**Statut : `generated-unvalidated`, fidélité `not-certified-1-to-1`.** L’assemblage technique est vérifié ; aucune validation artistique humaine ni conformité canonique parfaite n’est revendiquée.

## Livrables et intégration

| Fichier | Contenu |
| --- | --- |
| `compiled/observations-hornhead.json` | Record complet : variante, 28 pièces, enregistrements des fichiers et vérifications |
| `manifest-fragment.json` | Fragment autonome à fusionner par le responsable du catalogue |
| `generated/observations-hornhead-kit-v1.png` | Sortie originale du générateur conservée sans modification |
| `prompt-01.txt` | Prompt exact de l’unique génération |
| `layouts/observations-hornhead.json` | Rectangles de découpe et placements des équipements |
| `provenance.json` | Sources, rôles des références, SHA-256, tailles et limites d’accès |
| `qa/hornhead-review-board.jpg` | Comparaison à la photo, assemblages avec/sans masque, anatomie, marche et course |
| `qa/runtime.json` | Vérification du fragment par le vrai catalogue et le vrai rig du jeu |
| `qa/reconstruction.json` | Reconstruction des pixels source, caps articulaires et limites des contrôles |

Les exports du jeu sont dans `public/assets/user-variants/observations-hornhead/`. Les quinze segments couvrent la tête, le torse, le bassin, deux bras supérieurs, deux avant-bras, deux mains, deux cuisses, deux jambes et deux pieds. Les treize équipements sont le masque, les dreads, deux épaulières, le col avec sangle, deux gantelets, la ceinture, deux protections de cuisse, deux grèves et le fourreau dorsal.

L’entrée d’arsenal **`hornhead-champion-sword-neca`** est associée par `weaponEntryIds`. Son épée existante reste inchangée. Le fourreau `hornhead-back-sheath-neca.png` est repris à l’identique dans le slot `backpack`, avec compensation des marges transparentes et échelle uniforme. Aucun nouvel objet de gameplay ni nouvelle entrée d’arsenal n’a été créé.

Le script local importe uniquement `build_one` de `scripts/build-user-variants-20261205.py`. Il n’exécute pas son agrégateur. Le responsable de l’intégration fusionne le fragment dans `app/game/data/userHunterVariants.json` et raccorde le profil ; ce lot ne modifie pas ces fichiers.

## Sources et fidélité

La [publication officielle NECA consacrée à la Series 18](https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1) établit l’identité Hornhead et son masque amovible ainsi que l’épée et le fourreau. La forme visible est étudiée à partir d’une [photo promotionnelle NECA publiée par Toyark](https://www.toyark.com/wp-content/uploads/2017/06/NECA-Series-18-Predator-Figures-015.jpg) et d’une [photo de la figurine découverte hébergée sur le CDN Walmart](https://i5.walmartimages.com/asr/36c4dc31-9eff-4836-86c8-75ce80c9c012_3.2fb33ab2a23a15308294e8dd6d4b5cb2.jpeg). Les légendes commerciales de moteurs d’images ne sont pas utilisées comme preuve d’identité.

La [page Hornhead indiquée dans la demande](https://avp.fandom.com/wiki/Hornhead) n’a pas pu être ouverte par l’outil de consultation. Elle figure dans la provenance, sans prétendre avoir été lue visuellement. Les deux illustrations Hornhead du Pit et le biomask déjà présents dans le dépôt ont été inspectés et conservés dans `source/` pour comparaison. Le visage découvert est une référence de **figurine**, pas un visage établi à l’écran.

Les surfaces sous l’armure et sous le filet, le dos, l’arrière du crâne, les racines des dreads, les attaches et les surfaces de contact aux articulations sont **reconstruites**. L’anatomie suit une pose neutre adaptée au rig du jeu, avec des proportions dessinées et sans mesure canonique en mètres.

Deux manques restent explicites : le **filet n’est pas livré en calque indépendant** et les **gants partiels spécifiques de la figurine sont absents**. Les mains sont anatomiques. Le dessin ne fournit pas de vues dédiées de profil, de dos ou de dessus. Le retournement horizontal et l’animation par segments ne créent pas ces perspectives. Les détails d’armure et la silhouette doivent encore recevoir une revue artistique comparative ; l’équipement ne peut pas être annoncé comme une reproduction 1:1.

## Contrôles effectués

- Le catalogue réel accepte exactement **1 variante, 15 segments corporels et 13 équipements**.
- Le retrait du masque conserve la tête ; le retrait de tous les équipements conserve les quinze segments.
- La recomposition des quinze PNG corporels aux coordonnées source retrouve le corps nettoyé avec une **erreur RGBA maximale de 0**. Cette égalité concerne les exports et leur source générée, pas la photographie de référence.
- Les quatorze jonctions contrôlées partagent des pixels source opaques. Aucune peinture procédurale n’a été ajoutée aux articulations.
- **24 combinaisons** arrêt/marche/course × deux orientations × quatre phases produisent toutes 28 couches et des matrices rigides finies.
- Le masque, l’anatomie sans équipement, la marche et la course ont été assemblés pour inspection. Leurs pixels visibles restent dans le cadre prévu.
- Les bytes du fourreau et de l’épée existants sont conservés ; la liaison à l’entrée d’arsenal existe.

La revue visuelle a conduit à deux corrections locales : les dreads passent derrière la tête pour laisser le front visible sans masque ; la règle générique de pagne long est limitée à **52 % de la hauteur** pour ce pagne court, afin que la peau interne des cuisses suive les jambes. L’adaptateur conserve les mêmes pixels source et réapplique les caps opaques aux hanches. Le script historique reste inchangé.

Ces contrôles ne certifient pas tous les contacts d’arme, toutes les amplitudes d’animation, les greffes avec d’autres corps ni le rendu dans le jeu complet. Aucune QA navigateur ou session de jeu n’a été réalisée dans ce lot.

## Reproduction

Depuis la racine du dépôt, avec Python/Pillow/NumPy/SciPy et les dépendances Node installées :

```bash
python production/user-body-observations-20261208/hornhead/build-hornhead.py
node production/user-body-observations-20261208/hornhead/qa-runtime.mjs
python production/user-body-observations-20261208/hornhead/qa-reconstruction.py
```

L’image a été produite une seule fois avec l’outil intégré `image_gen`. Aucune régénération, aucun appel CLI de génération, aucun commit ni publication n’ont été effectués par ce lot.

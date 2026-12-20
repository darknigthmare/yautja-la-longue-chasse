# SPEE V10.3 — Inventaire physique des ressources P0 et P1

**Verdant dispose déjà de maillages exploitables pour des essais.** Le jaguar, le sanglier et le crocodile contiennent chacun une géométrie et une image, sans squelette ni animation intégrée. Parmi les ressources contrôlées, les fichiers de Jungle Hunter, du biomask et des intérieurs sont des images. Leur réemploi dépend de la perspective. La validation des modèles animés, des collisions, du rendu et des droits reste ouverte.

L’inventaire porte sur [La Longue Chasse au commit 7cf80860](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/7cf808603b674328b0146d313f4cbb0ee981ba26). Il précise les constats de V6.9 et V7.0 pour le parcours V10.0. Les contrôles sont indépendants du moteur. Ils n’ont modifié aucun fichier du jeu.

## Ce qui a été vérifié

| Périmètre | Contrôle effectué | Résultat |
|---|---|---|
| Arborescence complète de `public/` | Lecture des enfants Git par sous-arbre, sans troncature | 20 969 chemins, 20 373 identifiants de contenu distincts et 16 897 828 864 octets cumulés par chemin |
| Sélection physique | Lecture des octets, recalcul de l’identifiant Git de chaque fichier et du SHA-256 | 322 fichiers distincts, 319 340 313 octets. 247 sous `public/`, 61 sous `art-source/`, 13 sous `app/` et le fichier racine `.gitattributes` |
| Manifestes et catalogues | Comparaison avec les empreintes SHA-256 natives | 191 concordances sur 191 comparaisons. Les 131 autres lignes ont une empreinte calculée sans comparaison à un SHA-256 natif |
| Images | Décodage complet et mesure des dimensions avec Pillow | 72 PNG, 64 WebP et 12 JPEG lisibles |
| Modèles | Lecture de l’en-tête GLB 2, des blocs JSON et binaires, des limites des vues du tampon et des tables de maillages, squelettes et animations | 36 exports publics et 44 fichiers sources lisibles. Aucun rendu effectué |
| Son | Lecture des métadonnées par FFprobe et décodage intégral avec FFmpeg | 67 fichiers décodés sur 67 référencés. 14 des 81 entrées du manifeste utilisent un repli |
| Autres fichiers | Contrôle des octets et lecture des registres | 12 JSON, 10 fichiers TypeScript et 5 fichiers de texte ou de documentation |

Le répertoire [public](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/7cf808603b674328b0146d313f4cbb0ee981ba26/public) contient 14 066 PNG, 5 531 WebP et 36 fichiers portant l’extension GLB, tous sous `game/isles/models/`. Les tailles Git n’indiquent ni la mémoire vidéo consommée ni la taille d’une scène chargée. Les 322 fichiers contrôlés ne contiennent aucun pointeur Git LFS. Aucune règle LFS n’apparaît dans le fichier d’attributs racine. Les archives, autres branches, sous-modules et ressources produites à l’exécution restent hors de ce constat. L’absence d’un nom de fichier ou d’une extension ne prouve aucune absence globale.

### Comment lire les deux relevés

- [assets.csv](assets.csv) donne le chemin relatif au dépôt, l’identifiant SHA-1 du blob Git, les octets, le format, la dimension mesurée ou déclarée, l’usage envisagé et le statut des droits.
- [preuves_assets.csv](preuves_assets.csv) donne les SHA-256 calculés sur les octets, le contrôle réalisé, la présence du canal alpha et les compteurs glTF. La jointure utilise le chemin exact. Un champ vide signifie que la valeur est inapplicable ou inconnue. Un zéro dans une table GLB signifie que le compteur a été vérifié.
- Pour les images, les dimensions sont en pixels. Pour l’audio, elles indiquent fréquence, canaux et durée du flux. Pour les GLB publics, L et H reprennent la longueur ou la hauteur **déclarée** dans le registre du jeu. Ces cotes ne mesurent pas le maillage brut. Le nombre de triangles vient des accesseurs des primitives de type triangles. Un canal alpha n’établit pas à lui seul la qualité du détourage.

## P0 — Préparer le trajet puis le retour

| Objet | Preuve physique | Décision proposée |
|---|---|---|
| Jungle Hunter | 14 planches PNG PIT contrôlées dans V32, V34 et V93. La pose de repos V32 mesure 1 536 × 1 024 px | Conserver ces vues pour l’identité et les poses. Contrôler séparément le corps, les mains FPS, le dos TPS, les pivots et le squelette |
| Biomask et camouflage | Trois fichiers `mk-01-jungle.png` de 1 254 × 1 254 px aux empreintes distinctes, dans `originals`, `phg` et `neutral`. Deux atlas de camouflage et 24 icônes de terrain décodés | Conserver les variantes séparées. Vérifier la dépose et la reprise du même masque. La vision thermique relève aussi de `islesVisionV268.ts` et de `islesSceneV1.ts` |
| Équipement Jungle | Dix pièces PNG sous `public/assets/modular-weapons/jungle-*`, dont un canon de 965 × 653 px et le support articulé | Conserver l’assemblage de référence. Mesurer les axes et le dégagement par rapport à la tête dans chaque vue |
| Appareil personnel | Sept WebP V21 et sept WebP V22 décodés. Les dimensions des quatorze modules concordent avec `shipInteriorKit.ts` et `shipInteriorV22.ts` | Le cadre de porte V21 mesure 1 023 × 1 537 px et son ouverture déclarée 536 × 1 316 px. Mesurer l’ouverture physique, la profondeur et le passage équipé avant d’accepter la collision |
| Clan Ship | Sept fonds et huit accessoires WebP reliés à quinze PNG sources. Les 30 SHA-256 concordent avec les deux manifestes. Le hangar mesure 1 440 × 800 px | Séparer le hub et l’appareil piloté. Vérifier l’amarrage, le propriétaire et l’identité au retour. Aucune coque de film sélectionnée à partir des illustrations |
| Verdant | Dix fichiers pour neuf identités candidates, soit 7 553 196 octets. Autel, jaguar, sanglier, crocodile, pickup, bateau, avion de brousse, archéologue et braconnier avec son clip de course | Vérifier les points d’ancrage, les surfaces d’appui et les accès. Le râtelier V211 est une illustration d’interface. Les données de terrain relèvent des registres et générateurs |

### Modèles des Isles

Le [manifeste Meshy](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/public/game/isles/models/manifest.json) et le [registre des modèles](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/islesModelsV1.json) convergent vers 36 fichiers publics, totalisant 24 362 708 octets. Les 36 tailles et empreintes d’export concordent, ainsi que les 36 empreintes sources dans les trois dossiers `art-source/isles-meshy-20261128`, `20261128b` et `20261128c` de la même série. Huit autres GLB sources ont été inspectés. Le manifeste compte 30 identifiants distincts. Le registre comporte 32 clés, dont trois variantes partageant `helicoptere.glb`.

| Famille | Fichiers publics | Contenu et contrôle restant |
|---|---:|---|
| Humains | 13 | Sept fichiers de marche et six de course. Un squelette et un clip chacun. Les 24 noms d’articulations sont identiques dans le même ordre. Les six fichiers de course ne déclarent aucune image. Comparer les poses de repos et les transformations avant réemploi |
| Faune | 10 | Chaque fichier contient un maillage, une image et aucun squelette ni clip. Le jaguar compte 8 205 triangles et sa longueur déclarée vaut 1,9. Vérifier les appuis et les allures |
| Transports | 12 | Aucun squelette ni clip intégré. Vérifier les animations procédurales, le siège, les accès et les volumes. Le pickup de Verdant déclare une longueur de 5,5 et une correction de lacet de 1,5708 radian |
| Autel | 1 | Un maillage statique. Hauteur déclarée de 3,4. Contrôler le socle et son assise sur terrain incliné |

## P1 — Éviter les mauvaises substitutions

À Verdant, le [registre du monde vivant](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/islesLivingWorldV1.json) nomme dix espèces. Trois ont un modèle homonyme. L’anaconda emprunte le crocodile et le tapir le sanglier. Le singe, le perroquet, la harpie, le toucan et la chauve-souris n’ont aucune affectation explicite dans `speciesModels.models`. Examiner les volumes et les formes procédurales de la scène avant toute commande de création.

Sur l’ensemble du registre, 44 des 77 clés disposent d’un renvoi, dont 35 vers une autre clé. Le morse et le rhinocéros empruntent le buffle, le dauphin le requin, le python le crocodile, le zèbre et le cheval sauvage le cerf. Conserver les identifiants et statistiques natifs. Contrôler les silhouettes, la nage, les appuis et le contact au sol indépendamment.

Le [catalogue V56](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/companionCatalogueV56.json) relie onze originaux à onze découpes. Les 22 empreintes concordent. Les dimensions et les onze boîtes visibles ont été reproduites en conservant les pixels d’alpha strictement supérieur à 16 sur 255. Le catalogue déclare une pose et zéro clip par entrée. Pour Kharok, la découpe mesure 1 517 × 1 037 px. Le pivot au sol normalisé est `[0.790376, 0.895853]`. Contrôler la locomotion et l’embarquement avant de désigner le premier compagnon.

Les trois pièces du drone Falconer, l’image FPS du Medicomp et six états illustrés du trophée Hell Hound ont été décodés. Ce sont des références distinctes. La proie fictive adulte, son éligibilité et le rattachement d’un trophée unique doivent posséder leur propre preuve.

## Audio et droits

Le [manifeste audio](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/public/audio/manifest.json) comporte 52 WAV PCM, 9 Ogg Vorbis, 1 Ogg Opus et 5 MP3. Les 67 empreintes et tailles concordent. Le repli procédural concerne `pod-arm`, `pod-cancel`, `pod-detonate`, `yautja-click`, `yautja-growl`, `yautja-roar`, `yautja-pain`, `yautja-breath` et `homeworld-city`. Les variantes numérotées des vocalisations sont distinctes. Le silence est prévu pour `galaxy`, `exploration`, `combat`, `boss` et `homeworld`. Tester en scène les changements de milieu, la spatialisation et les boucles.

Le [registre de provenance V54](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/public/audio/provenance-v54.json) identifie 19 adaptations Kenney déclarées CC0 et trois compositions procédurales pour ce lot. Les [crédits](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/public/audio/CREDITS.md) complètent les déclarations. Aucun droit de redistribution ni aucune fidélité visuelle n’est certifié ici. Ce dossier contient les constats, chemins et empreintes. Il ne distribue aucun média du jeu.

**Suite proposée.** Vérifier les droits et les sources éditables, puis comparer en scène les trois animaux de Verdant, le cadre de porte équipé et les appuis du compagnon. Conserver les captures datées, les angles, l’échelle et les écarts. Aucun test de jeu SPEE ni aucune capture en jeu n’a été produit par cet inventaire.

## Rejouer le contrôle des empreintes hors ligne

Depuis le dossier de préparation, le [vérificateur](qa/verifier_assets.py) utilise Python 3 et Git. Il lit les objets d’une copie Git complète à la révision épinglée, sans ouvrir de sauvegarde ni exécuter le code du jeu.

```sh
python3 qa/verifier_assets.py /chemin/vers/le/depot
```

L’option `--revision HEAD` permet de comparer une nouvelle révision aux 322 références. L’option `--inventaire` écrit sur la sortie standard une ligne JSON par chemin de la révision entière, avec empreinte SHA-256 du blob, taille et indicateur de pointeur LFS. Prévoir la lecture de tous les octets Git pour cette option. Les pointeurs restent signalés, les contenus LFS ne sont pas téléchargés, les archives ne sont pas décompressées et les sous-modules ne sont pas parcourus. Le bilan sort sur le canal d’erreur. Le code de sortie vaut 0 si les références concordent, 1 si un écart est trouvé et 2 si le contrôle ne peut pas aboutir.

Le script a été testé sur une copie Git temporaire limitée aux 322 fichiers lus. Les 322 concordent. Un second essai a détecté les deux écarts introduits dans cette copie, un fichier absent et un pointeur LFS de substitution. Ce test contrôle les empreintes, sans rejouer les décodages, la comparaison des registres ni les essais en scène.

## Complément hors des 322 fichiers — Sources Blender du monde natal

Les 17 fichiers `.blend` recensés dans [fichiers_3d.csv](fichiers_3d.csv) ont été lus séparément au même commit. Leurs tailles et leurs identifiants Git recalculés concordent. Les dix HWP163 et les sept HWA160 occupent 2 989 454 octets compressés en Zstandard, puis 21 500 928 octets après décompression intégrale. Chaque fichier porte l’en-tête `BLENDER-v403` et contient les blocs `DNA1` et `ENDB`. Seize contiennent des blocs de maillage. Le massif `HWA160-N09` contient 250 blocs de courbes et aucun bloc de maillage. Vérifier sa conversion avant export.

L’empreinte SHA-256 des 17 fichiers compressés concaténés par ordre lexicographique des chemins, sans séparateur, vaut `c741e41e64896f75f3fe2b1fb99ffc7cd7acf2af8729dec53344f7587d5a0f62`. Ce contrôle binaire ne couvre ni l’ouverture dans Blender, ni le rendu, ni les droits.

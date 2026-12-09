# Yautja — La Longue Chasse
## Galerie des trophées : pack graphique V1

**128 fichiers PNG indépendants, classés dans 25 dossiers.** Chaque fichier contient un élément isolé avec un canal alpha nettoyé. Les planches de génération ne sont pas incluses dans cette archive.

Les cabinets, niches, piédestaux, râteliers et supports sont livrés sans trophée exposé. Les motifs sculptés de certains cadres appartiennent au décor du support, pas à la collection du joueur.

### Définition et périmètre

Les sprites ont été séparés des générations de cette conversation et nettoyés à leur résolution native, sans agrandissement artificiel. Selon l'élément, les fichiers mesurent de **27 à 212 pixels de large** et de **32 à 195 pixels de haut**, marge transparente comprise. Ce sont donc des assets de petite définition, pas des rendus HD individuels. Un gros plan ou une exposition de grande taille demanderont une production graphique à une définition supérieure.

Ce pack est statique. Il ne comprend pas les animations de pose/retrait, les variantes animées parfaitement alignées des portes, les grands arrière-plans de parallaxe, les effets animés, ni les trophées canoniques à exposer. Les portes fermées et les passages ouverts sont des modèles distincts, pas les frames d'une même animation. Aucun branchement au moteur, test en jeu, push GitHub ou déploiement n'a été effectué. Les dessins sont des interprétations inspirées de la référence, pas une reproduction certifiée 1:1 d'accessoires officiels. Les glyphes sont décoratifs ; aucune traduction canonique n'est revendiquée.

### Fichiers d'accompagnement

`manifest.json` donne le chemin de chaque PNG, ses dimensions réelles, sa catégorie, son rôle suggéré, un pivot conventionnel et son empreinte SHA-256. Les collisions et les points de fixation des trophées sont volontairement laissés à définir pour ne pas introduire de coordonnées faussement validées.

`catalogue.html` présente les fichiers séparément, avec recherche et changement du fond de contrôle de transparence. Ouvrir ce fichier après extraction de l'archive.

`INTEGRATION_CODEX.md` fournit les consignes de raccordement graphique au projet. `QA_ASSETS.json` contient les contrôles techniques réalisés sur les 128 fichiers. `SHA256SUMS.txt` permet de vérifier leur intégrité.

### Inventaire

| Dossier | PNG |
|---|---:|
| `01_cabinets_petits` | 8 |
| `02_cabinets_moyens` | 8 |
| `03_grandes_niches` | 6 |
| `04_niches_verticales` | 6 |
| `05_piedestaux` | 4 |
| `06_supports_suspendus` | 4 |
| `07_rateliers` | 4 |
| `08_cabinets_monumentaux` | 2 |
| `09_piliers` | 8 |
| `10_portes` | 4 |
| `11_arches_modulaires` | 4 |
| `12_echelles` | 2 |
| `13_passerelles` | 4 |
| `14_escaliers` | 3 |
| `15_garde_corps` | 3 |
| `16_panneaux_sol` | 6 |
| `17_conduits` | 6 |
| `18_chaines_crochets` | 8 |
| `19_fixations` | 4 |
| `20_bannieres` | 4 |
| `21_luminaires` | 6 |
| `22_glyphes` | 12 |
| `23_plaques_glyphes` | 4 |
| `24_accessoires_techniques` | 4 |
| `25_icones` | 4 |

### Utilisation

Conserver les fichiers RGBA. Ne pas convertir les zones transparentes en noir opaque et ne pas importer les aperçus sous forme de planche. La marge est de six pixels autour de chaque découpe. Les dimensions en pixels ne sont pas des dimensions physiques du monde : définir séparément la taille des petits cabinets, des grandes niches et des structures monumentales dans le moteur.

Les supports interactifs et les trophées doivent rester deux objets distincts. Le cadre possède son propre sprite ; le trophée obtenu est placé sur un point d'attache défini et testé dans la scène.

### Vérifications effectuées

Lecture des 128 PNG, cohérence des dimensions du manifeste, présence de pixels visibles et transparents, transparence des bordures, nettoyage RGB des pixels entièrement transparents, unicité des fichiers et vérification des empreintes. Les 128 exports ont aussi été parcourus visuellement sur quatre vues de contrôle pour corriger les légendes résiduelles, les fragments voisins et les découpes tronquées. Ces contrôles graphiques ne remplacent pas une validation dans le jeu.

# Vérifications de la livraison THE PIT DLC V43

État : contenu construit et intégration contrôlée le 20 septembre 2026.
Base des sources : `17b79aa059964e0a884735ce743f352971dd1891` (V42).
La mise à jour PC s’applique aux programmes V41, V42 et V43.

| Contrôle | Résultat |
|---|---|
| Packs réels scannés avec leur catalogue compilé | 18 / 18 installés |
| Fichiers référencés vérifiés par taille et SHA-256 | 188 / 188 |
| Secteurs DLC présents | 36 / 36 |
| Défis et récompenses définis | 54 défis, 54 cosmétiques |
| Suite ciblée `npm run pit:dlc:test` | 80 tests passés, aucun échec |
| Vérification TypeScript globale | Réussie |
| Compilation du renderer PC V43 | Réussie |
| Retrait réel du dossier City Hunter | Personnage et deux secteurs indisponibles, fichier non servi |
| PNG volontairement corrompu, puis réparé | Pack invalidé, puis disponible après réparation et actualisation |
| Réinstallation du dossier | Détectée sans redémarrage du service |
| Rendus directs du vrai moteur Canvas | Six scènes inspectées, aucun asset manquant |
| Fenêtres de panorama et transformations | 36 secteurs × 3 niveaux de zoom contrôlés |
| Installateur bundlé et overlay complet | Installation sur ASAR de test puis restauration exacte |
| Compatibilité des ressources V41 vers V42 | 80 nouveaux PNG et deux fichiers de revue ajoutés ; diff public exhaustif |

La suite indépendante élargie avait 183 réussites sur 185 : deux tests de rendu
historiques exigent des images de stages V33 qui ne sont pas toutes présentes
dans le checkout local utilisé pour la vérification. Les fichiers correspondants
sont inchangés entre la base PC V41 et V42 ; l’installateur conserve les octets de
l’archive de jeu existante. Ces deux tests globaux ne sont pas présentés comme
validés. Les nouveaux packs contiennent toutes leurs ressources et sont vérifiés
séparément.

Les six images du répertoire `APERCUS_MOTEUR` proviennent des véritables fonctions
Canvas, des états de combat, de la caméra et des spritesheets. Elles sont des
rendus programmatiques de Jungle Hunter, City Hunter et Wolf, chacun dans ses
deux secteurs face à Berserker. Ce ne sont pas des captures d’une session de
jeu interactive. Les atlas existants présentent quelques pixels magenta sur
certains contours ; les décors DLC ne les introduisent pas.

L’installateur livré a été exécuté avec Node 24.19 sous Linux sur une véritable
archive ASAR de test, avec l’ensemble de ses 122 fichiers de mise à jour. Les
scripts Windows utilisent le runtime intégré à l’exécutable du jeu. **Leur
exécution dans Electron/Windows et une session interactive complète sur un PC
Windows réel restent à vérifier.** Le navigateur local de vérification a échoué
au démarrage, avant de pouvoir créer une page ; cet échec ne valide ni n’invalide
le comportement de l’interface du jeu. Les gardes de sélection, les silhouettes
SVG et les callbacks de lancement ont leurs tests automatisés.

Le guide utilisateur détaille les limites des quatre combattants d’extension,
les deux boss non contrôlables, les conditions de défis et l’arsenal existant
conservé. Les décors sont des adaptations originales en deux secteurs adjacents,
pas des relevés géométriques exacts des œuvres.

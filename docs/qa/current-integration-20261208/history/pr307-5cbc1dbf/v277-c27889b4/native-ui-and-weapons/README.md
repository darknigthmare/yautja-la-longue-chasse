# Qualification H2 — armes, mimicry et reprises

Commit : `c27889b431a0376da9ab78cd122c22ac49ad5066`, PR #307, première tentative des jobs identifiés. Une éventuelle relance conserve ses propres identifiants et ne réécrit pas ces résultats.

**Les lots armes, UI native et reprises passent. L’exécution Modular comporte aussi un échec multiclient Isles, diagnostiqué séparément. Ce dossier ne qualifie pas l’ensemble du workflow comme réussi.**

## Résultats par suite réelle

| Job | Suite | Réussis | Échecs | Ignorés |
| --- | --- | ---: | ---: | ---: |
| Weapon-runtime | Modèles, combat natif, checkpoints, rendu et possession | 231 | 0 | 0 |
| Weapon-runtime | Scout, chiens de chasse, dispositifs de terrain et sauvegardes de support | 199 | 0 | 0 |
| Weapon-runtime | PHG, mimicry, programmes durables, charges thermiques et écritures de campagne | 189 | 0 | 0 |
| Weapon-runtime | Ordonnancement des longues frames et annulation Isles | 7 | 0 | 0 |
| Boarding | Abordage déterministe et transitions stellaires | 335 | 0 | 0 |
| Boarding | Séparation des replis planétaires et des coques ennemies | 6 | 0 | 0 |
| Boarding | Bindings natifs de gantelet, exploration et reprise | 30 | 0 | 0 |
| Campagnes | Mécaniques V112, charge de terrain et archives | 285 | 0 | 0 |
| Campagnes | Parcours jeunesse et helpers natifs de chasse | 171 | 0 | 1 |
| Campagnes | Prélèvements V111 et possession des outils | 55 | 0 | 0 |
| Campagnes | Archives cloud, compte et bornes de réponse | 64 | 0 | 0 |

Aucun total transversal n’est extrapolé : certains tests apparaissent dans plusieurs jobs. Les commandes exactes et les références de jobs sont conservées dans `qualification.json` et `jobs-receipt.json`.

## Parcours natif et rendu

L’UI termine **16 contrôles sur 16** : préécoute réellement acceptée par le canal audio natif, arrêt manuel et à la reprise, manette virtuelle standard, commandes tactiles, écritures/relectures de campagne, mort/retry, récupération et neutralisation, corps admis par contact létal natif, capteur seul et ressources. **241 ressources effectivement servies**, aucune manquante, aucune erreur navigateur collectée. Le compte provient du rapport d’exécution, pas du nombre préparé dans le manifeste.

Le rapport des effets d’armes contient **36 contrôles pixel réussis**, répartis sur quatre visions, ainsi que cinq types de projectiles. Il exerce les fonctions de production Canvas2D sur des surfaces de calibration. Les deux rapports originaux restent inchangés.

Le ZIP UI de l’artefact `16345954793` a été téléchargé et son SHA-256 vérifié : `4b2cb0c569bc80234b2fc18be994d4bfdecaf9da602ba887cf48bba0bfd94e69`. Le package d’armes `16345573814` est référencé par ses métadonnées GitHub ; son gros ZIP n’a pas été téléchargé pour cette revue.

## Conservation

`preserved-logs.json` donne, pour chaque journal, la taille et le SHA-256 du texte original, puis la taille et le SHA-256 du fichier gzip. Chaque décompression a été comparée octet pour octet au journal original. Les journaux ne sont pas remplacés par leurs extraits. Quatre journaux ont aussi été comparés au texte exact retourné par l’API ; le journal Pod est comparé à son empreinte de revue déjà conservée.

Deux captures représentatives sont incluses : la gestion mobile et le capteur dans le terrain natif. La capture du leurre fixé au corps reste dans le ZIP complet ; le panneau contextuel la masque en partie. Les assertions exécutées prouvent l’ancrage et le son, et les images ne certifient pas une fidélité visuelle 1:1 à PHG.

L’échec Pod intervient au gel V113 ancien avant les recettes applicatives. Son journal et sa cause sont conservés séparément. La qualification équipement/GameClient détaillée appartient au dossier de preuves root du même commit ; seuls ses résultats d’étapes API sont rappelés ici.

Aucune source applicative, fixture ou configuration CI n’a été modifiée pour produire ce dossier.

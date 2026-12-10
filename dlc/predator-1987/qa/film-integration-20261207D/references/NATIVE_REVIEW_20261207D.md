# Contrôle des six PNG natifs — phase D

Variante portable : quatre rapports et une planche de contrôle des images générées ; aucun JPEG du film ni PNG de production recopié.

**Résultat : 6/6 fichiers identiques octet pour octet à leurs sorties natives imagegen ; 6/6 SHA-256 et dimensions conformes au manifeste.** Les six fichiers représentent 12 039 329 octets. Les références déclarées dans les provenances ont également été retrouvées avec les bonnes empreintes.

La vérification porte sur les trois couches techniques et les trois nouveaux sprites ajoutés en D. Les fichiers du DLC ont seulement été lus. La planche de contact est une dérivation de diagnostic ; aucun asset n’a été détouré, recolorié, redimensionné ni recompressé par cet audit.

## Fichiers et transparence

| Asset | Dimensions | Mode | Alpha | Bornes alpha > 15 : x, y, largeur, hauteur | Copie native / manifeste |
| --- | --- | --- | --- | --- | --- |
| briefing-modular-background | 1672×941 | RGB | Opaque, sans canal alpha | 0, 0, 1672, 941 | Identique / conforme |
| command-desk-empty | 1536×1024 | RGBA | 0–254 | 183, 336, 1170, 673 | Identique / conforme |
| medical-kit-empty | 1713×918 | RGBA | 0–255 | 34, 19, 1643, 877 | Identique / conforme |
| camp-straw-hat-resting | 1536×1024 | RGBA | 0–254 | 151, 29, 1234, 980 | Identique / conforme |
| guerrilla-bearded-leader | 1024×1536 | RGBA | 0–254 | 154, 12, 677, 1515 | Identique / conforme |
| medical-kit-panel-closed | 1703×924 | RGBA | 0–255 | 224, 13, 1249, 898 | Identique / conforme |

Les cinq sprites disposent d’un vrai canal alpha et de pixels entièrement transparents. Le fond de briefing est une image RGB entièrement opaque, conformément à sa fonction de décor. Les maxima 254 du bureau, du chapeau et du chef sont natifs et ont été conservés ; l’audit n’a pas forcé l’opacité à 255.

Les bornes du manifeste correspondent pour les six fichiers au rectangle des pixels dont l’alpha est supérieur à 15. Le JSON fournit aussi les bornes brutes et plusieurs autres seuils. Quelques pixels très faibles du chapeau, du chef et de la trousse à panneau fermé atteignent un bord du canevas avec un alpha maximal de 1 ou 2 ; aucun pixel alpha > 15 de ces sprites ne touche le bord. Il ne faut donc pas interpréter ces franges comme un membre ou un accessoire recadré.

## Empreintes exactes

| Asset | Octets | SHA-256 du PNG, identique à la sortie native |
| --- | --- | --- |
| briefing-modular-background | 2101289 | 9d52a90cf8a2febf1fcd9751e9dbfe40e2c99cca32b5737e43e1e6896ecd4b55 |
| command-desk-empty | 1421765 | 2e4df1f76407b79109300c04383a1922625fba145376e4542a326243a107ab81 |
| medical-kit-empty | 1826792 | 5aa36be722b0f352d924900830509273abc51a537ee9b49810a4f29986e34220 |
| camp-straw-hat-resting | 2996010 | 29a050da688ad0e99732f2b6a2922934678f0e7b6dd1b59984c99187158047a7 |
| guerrilla-bearded-leader | 1811842 | a10eab90c56c00b72417fd2867bd79fef80d0b3c4b3e3c378675ece0e3ff0c75 |
| medical-kit-panel-closed | 1881631 | 58c173ac03c31fb92583de2cf2ced4f8946563dd1aea75eecf51aae49039b41b |

Les identifiants des sorties natives, les chemins dans le dépôt et les empreintes des provenances figurent dans [NATIVE_REVIEW_20261207D.json](NATIVE_REVIEW_20261207D.json). La comparaison a utilisé les octets complets des fichiers, pas seulement une égalité visuelle.

## Revue visuelle

La [planche des six images sur damier](six-native-assets-contact-sheet.jpg) a été inspectée. Les trois couches techniques ont aussi été ouvertes en taille native. Les trois nouveaux sprites avaient été inspectés à leur génération et sont repris dans cette planche.

| Asset | Constat | Limites conservées |
| --- | --- | --- |
| briefing-modular-background | Ventilateur, moteur et tige absents. Toiture continue, porte, urne, panneaux, extincteur et disposition générale conservés à l'inspection. | Surface précédemment cachée reconstruite ; aucune identité pixel à pixel avec le fond antérieur ni métrique 1:1 du décor revendiquée. |
| command-desk-empty | Table entière et quatre pieds visibles, plateau vide. Plus de lanterne, bouteille, verre ou papiers déjà peints sur cette couche. | Bois et zones du plateau sous les anciens objets reconstruits. Des marges transparentes importantes existent au-dessus de la table ; les bornes du manifeste servent à l'ancrage. |
| medical-kit-empty | Quatre outils amovibles retirés ; poignées, moyeu et corps de l'injecteur absents. Logements vides, deux tiges simples et tuyau annelé conservés. | Une première sortie incomplète a été écartée, puis corrigée avec imagegen ; la sortie finale est native. Fonds de logements reconstruits, aucune retouche hors imagegen. |
| camp-straw-hat-resting | Chapeau entier, tressage concentrique et petite ouverture de couronne présents, aucun accessoire parasite. | Déchirure un peu plus large et sommet de couronne interprétés ; dessous non observé. Adaptation, pas validation 1:1. |
| guerrilla-bearded-leader | Chef entier nu-tête et barbu, chemise olive, foulard rouge, ceinturon clair, camouflage ; mains vides. | Bas des jambes et bottes reconstruits car non visibles dans les plans examinés. Visage, poches et motif précis du camouflage interprétés. |
| medical-kit-panel-closed | Grand panneau fermé et volet supérieur relevé, état distinct de la trousse ouverte ; aucune main ni outil extérieur. | Partie gauche occultée dans le film reconstruite. Ne pas décrire ce sprite comme une valise entièrement fermée. |

Le Médicomp vide a fait l’objet d’une correction intégrée imagegen après une première sortie qui conservait une partie de l’injecteur. Cette première sortie est explicitement écartée dans la provenance ; le fichier audité est la sortie finale native. Il ne constitue pas un septième asset.

Les couches techniques séparent les composants pour leur assemblage dans le moteur. Cette séparation ne constitue pas une preuve de géométrie exacte du film. Pour les trois sprites nouveaux, l’existence et l’apparence générale sont appuyées par les captures, tandis que les surfaces occultées ou hors champ restent reconstruites.

## Portée de la validation

Aucun défaut bloquant n’a été relevé dans ce contrôle natif. La transparence, les sujets attendus et les copies exactes sont vérifiés. L’alignement, la taille et la chronologie en jeu relèvent des rapports navigateur D réalisés séparément.

Ce contrôle est une inspection de l’assistant ; les champs humanValidated et canonical1to1Validated restent faux. Il ne certifie pas une fidélité 1:1 humaine.

Les observations visuelles sont incluses dans [NATIVE_REVIEW_20261207D.json](NATIVE_REVIEW_20261207D.json), avec les mesures et la méthode de comparaison. Elles ne sont pas déduites automatiquement d’un checksum. Le script de mesure et les chemins natifs locaux complets restent préservés dans les originaux de travail ; la présente variante n’en dépend pas pour être lue.

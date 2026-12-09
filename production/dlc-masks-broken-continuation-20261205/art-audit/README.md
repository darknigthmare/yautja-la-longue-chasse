# Masques Brisés — audit des sources de poses

**2026-12-05 · base `2a93898daf2e49abcd4a7c38d040a684fa0d3979`**

Les images existantes de Silex peuvent alimenter une **leçon pédagogique candidate** : repos, marche, garde et les trois temps de **Pointe de garde**. Le cadrage doit conserver la même échelle, le même bord gauche et le même sol. Ce constat ne valide ni un combattant jouable, ni un atlas de combat, ni une conformité canonique. Silex est une création originale compatible du projet (`officialReference: false`). Il ne s'agit pas d'une revue artistique humaine.

Le reçu détaillé est [source-visual-audit.json](./source-visual-audit.json). Il contient les empreintes des fichiers réellement lus, les 99 mesures de PNG, les 17 planches sources et la liste exacte des images examinées visuellement. Le [reçu de restauration des 172 fichiers](../native-restoration/masks-native-files.json) est conservé dans le dépôt ; son empreinte est identique à celle du reçu initial.

## Périmètre réellement vérifié

| Contrôle | Couverture |
| --- | --- |
| Restauration réalisée par le parent | 172 fichiers natifs vérifiés par SHA Git, zéro erreur, selon le reçu de restauration référencé dans le JSON |
| Décodage et mesures de cet audit | 99 PNG publics, 8 841 707 octets : 96 en 256 × 384 et 3 en 384 × 384 |
| Diversité des fichiers | 99 SHA-256 de fichiers et 99 SHA-256 RGBA distincts ; cela ne prouve pas une animation complète |
| Concordance avec la base restaurée | Empreintes SHA-256 et SHA-1 Git recalculées pour les 99 poses et les 17 planches sources, toutes conformes au reçu |
| Inspection visuelle de Silex | Les 9 PNG publics et ses 2 planches sources historiques |
| Autres échantillons vus | Suture, Rempart, Brisecroc, Treuil-Récolteur et Brouteur d'écaille : une pose publique chacun |
| Limite de l'échantillon | Les 85 autres poses publiques ont des mesures techniques ; aucune revue visuelle complète du lot n'est revendiquée |

Tous les PNG publics sont RGBA, non vides et aux dimensions du manifeste. L'alpha des quatre bords de chaque canevas est exactement nul. Les bornes inférieures du contenu visible sont comprises entre 363 et 366, borne exclue, pour un `groundY` déclaré de 366. Cette mesure inclut les contours et ombres ; elle ne constitue pas un pivot anatomique.

## Ce que montre Silex

Son masque cuivre, sa peau ocre mouchetée, ses dreadlocks, les pièces d'armure, les sangles et l'arme à hampe restent reconnaissables entre les neuf dessins. La lance est tenue à deux mains ; le catalogue du projet la désigne comme un combistick. Aucun modèle sous licence ni arme détachable indépendante n'est certifié par cet audit.

| Groupe | Images disponibles | Observation et limite |
| --- | --- | --- |
| Repos | `idle_00`, `idle_01` | Variation légère de la pose ; aucun cycle respiratoire détaillé revendiqué |
| Marche | `walk_00`, `walk_01` | Les jambes et appuis changent réellement, dont un genou levé ; deux dessins ne prouvent pas un cycle de marche complet et fluide |
| Garde | `guard_00`, `guard_01` | La première garde est plus haute, lance diagonale ; la seconde s'abaisse et place la lance presque à l'horizontale. Elles ne prouvent pas des règles de garde haute/basse |
| Pointe de garde | `special_1_00`, `special_1_01`, `special_1_02` | Armement, estoc avec bras étendus et fente, puis rappel ; l'ordre correspond au catalogue de conception |

Les jambes, les bras et le buste changent réellement entre marche, garde et estoc : ces dessins ne sont pas un unique personnage déplacé sur le canevas. Des variations de détail peint restent présentes ; aucune continuité de rig ou fidélité exacte au pixel n'est revendiquée. Les neuf poses regardent vers la droite. Aucun miroir ni mouvement opposé n'a été validé.

## Cadrage de la leçon

Les six poses ordinaires mesurent **256 × 384** et les trois poses spéciales **384 × 384**. Le corps reste près de la même position à gauche dans les deux formats : centrer chaque PNG d'après sa propre largeur changerait l'origine de 64 pixels et provoquerait un saut artificiel.

Afficher les PNG entiers dans une **surface commune de 384 × 384**, avec la même origine gauche/haut, puis réduire uniformément cette surface si nécessaire. Pour une surface affichée de largeur `W`, l'image ordinaire occupe `256 × W / 384`, l'image spéciale `W`. Le conteneur extérieur peut être centré ; les images à l'intérieur gardent leur origine commune. Aucun découpage, retouche ou étirement des pixels n'est nécessaire.

La pointe active atteint le pixel visible `x = 380` au seuil alpha > 8, dans une image de largeur 384 : **3 pixels de marge droite**. Elle n'est pas coupée dans le fichier, mais il faut conserver toute la largeur du canevas à l'affichage. Le point visible est une extrémité du dessin, pas une hitbox ni une portée de combat. Aucune valeur de pivot horizontal n'est inventée ici.

## Limites pour le raccord au jeu

Le manifeste contient 16 acteurs, chacun avec 2 poses de repos, 2 de marche et 2 de garde, plus les 3 poses de l'estoc de Silex : **48 groupes de deux poses et un groupe de trois**, soit 99 PNG. Le cadre commun ne rend pas les tailles des acteurs équivalentes : Brisecroc occupe presque toute la hauteur, alors que Silex, la machine et le quadrupède utilisent d'autres proportions. Les boîtes alpha englobent aussi les armes et boucliers.

Il manque dans ce manifeste les réactions aux coups, les KO, les attaques ordinaires, le saut, les intros et victoires, les saisies, les supers et les orientations opposées. Il ne contient pas non plus de pivot horizontal, d'attache d'arme, de hitbox, de hurtbox ou de temps d'impact. Les exigences futures du catalogue ne sont pas des assets déjà livrés.

L'ancien lecteur d'atelier alterne les poses toutes les 500 ms : boucle de 1 seconde pour deux images et de 1,5 seconde pour l'estoc. **Cette cadence sert à la présentation.** Elle ne définit pas les durées de préparation, contact et récupération du combat.

La réutilisation retenue reste donc la leçon pédagogique de Silex, suivie de l'épreuve existante avec son véritable combattant. Aucun nouveau personnage moteur, récompense ou statut artistique `validated` ne découle de cet audit. Les images n'ont été ni copiées, ni modifiées, ni générées pendant ce contrôle des sources ; seuls les documents d'audit ont été écrits.

## Revue du raccord affiché

La [revue visuelle du runtime](./runtime-visual-review.json) conclut **PASS pour la présentation examinée**. Elle est liée au [rapport navigateur final](../browser/report.json), empreinte SHA-256 `8d6418bfd285ee1f417062802d96fe7b5a4ebfef9f6f71af2417f3bce6d77d0d` : 10 scénarios réussis, 29 captures, 16 relevés de géométrie. Les 26 images distinctes ont été vues ; 3 fichiers supplémentaires sont identiques par empreinte. Les cinq fichiers de code relus correspondent au bundle exécuté.

Les neuf poses sont examinables sur desktop. Les relevés confirment une origine gauche/haut commune, sans transformation ni saut de 64 pixels ; les écarts d'arrondi de largeur restent inférieurs à 0,011 pixel. À 320 et 390 pixels, les captures de repos, d'armement et d'estoc gardent le corps et l'arme entiers. Deux vues supplémentaires de l'estoc actif ont levé la réserve initiale sur sa pointe proche du bord. Les contrôles, puis le statut candidat et le lien original dans leur vue dédiée, restent lisibles.

Le texte et la sélection distinguent la démonstration de Silex de la Fosse avec **Jungle Hunter**. Le rapport enregistre quatre ripostes natives en 552 ticks, sans erreur ; les captures de réussite et du retour à la cour concordent. La seule erreur HTTP est le 503 volontaire du scénario de reprise d'image. Aucun incident JavaScript, réseau inattendu ou requête interrompue n'est consigné.

Cette revue d'agent reste bornée aux sources et captures indiquées. Elle ne constitue ni une validation artistique humaine, ni une admission de Silex comme combattant, ni une vérification de tous les navigateurs. Les captures desktop de composants entiers peuvent dépasser la hauteur du viewport ; les vues mobiles de l'image et des détails sont distinctes.

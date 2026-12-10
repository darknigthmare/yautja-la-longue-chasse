# Abordage V17 — protection du captif et dangers atmosphériques

**Statut artistique : `pending-human-review`.** Ce lot reconstruit cinq ressources depuis la V16 conservée au commit `1fb989279a93e86fadc93b76b4f3b93299e5996b`. Il ne réattribue pas les anciennes preuves annoncées dans la conversation aux fichiers présents ici.

## Contenu livré

| Ressource | Rôle | Dimensions |
| --- | --- | --- |
| `captive-brace-01.png` | Captif debout, tête protégée par la main et l’avant-bras proches, autre bras devant le torse | 1024 × 1536 |
| `captive-brace-02.png` | Variante de protection debout, main vers le front et autre main contre l’avant-bras | 1024 × 1536 |
| `breach-vacuum.png` | Rubans de condensation, poussières et petits fragments attirés vers la droite | 1536 × 1024 |
| `breach-fire.png` | Flammes, quelques braises et fumée | 1254 × 1254 |
| `breach-cryo.png` | Panache bas de condensation froide et cristaux épars | 1536 × 1024 |

Les cinq PNG représentent **7 309 484 octets**. Ils sont installés sous `public/game/ships/boarding-v17/`. Les octets de chaque sortie de `image_gen.imagegen` ont été copiés sans recompression, découpe, recoloration ou modification de l’alpha.

Les deux images du captif sont **deux poses**. Les trois effets sont **trois textures de VFX**, destinées à être déplacées et composées par le moteur. Ce lot ne prétend pas produire cinq animations dessinées image par image ni des textures spatialement raccordables à l’infini.

## Identité et apparence

Le captif est toujours l’acteur original `barge-ecorcheuse-captive-01`, « Captif de la soute », de type `offworld-noncombatant`. La référence commune est `public/game/ships/boarding-v16/captive-idle.png`, inspectée avant les deux générations. Elle est identifiée par son SHA-256 dans `manifest.json`.

Les nouvelles poses conservent les cheveux courts foncés, le profil du visage, la combinaison de travail gris sauge, le panneau beige de la manche, les rembourrages des coudes/genoux, la ceinture et sa petite poche, ainsi que les bottes sombres. Le personnage reste un civil sans arme. Ses mains se lèvent et son buste s’incline légèrement pour protéger la tête. Il ne s’agenouille pas et n’adopte pas une posture de combattant.

Cette identité est une création du projet : elle ne désigne aucun personnage des films. Les textures atmosphériques sont aussi des créations originales. La fidélité de la franchise et la validation artistique humaine ne sont pas déduites de leur génération.

## Contrat de rendu

`app/game/data/shipBoardingArtV17.json` emploie la convention V16 : `alphaBounds = [left, top, right, bottom]`, bornes droite/basse exclusives, mesurées pour un alpha **strictement supérieur à 8/255**. Le rectangle source peut être utilisé par `drawImage`, en conservant le rapport de forme de l’image. Aucun PNG n’a été physiquement rogné.

Les poses du captif utilisent le pivot bas centré `[0.5, 1]`. Leur `bodyHeightReference: 1438` reprend la hauteur visible du master debout pour permettre au rendu de conserver la petite baisse de tête du geste au lieu de l’étirer. Les effets ont un pivot central `[0.5, 0.5]`; le moteur peut les placer dans l’enveloppe du compartiment réellement dangereux.

Ces poses n’autorisent **aucune réduction de collision ni immunité aux tirs**. Le corps existant de 48 × 94 unités reste sous le contrôle du moteur. La pose visuelle doit dériver de la menace ou de l’abri constaté, pas créer un abri à elle seule. Les effets doivent cesser lorsque la vraie brèche est isolée et ne doivent pas apparaître simplement parce qu’une texture a été chargée.

## Inspection technique effectuée

`technical-inspection.json` conserve les dimensions mesurées, les tailles, SHA-256, boîtes alpha, nombres de pixels transparents/visibles et les contrôles de copie exacte. Les cinq images se décodent en RGBA, possèdent des pixels visibles et des pixels totalement transparents, et n’ont **aucun pixel d’alpha supérieur à 8 sur le bord du canevas**.

Les sorties ont un alpha maximum de **254**, pas 255 : le compteur de pixels entièrement opaques vaut donc zéro, tandis que les corps possèdent des zones proches de l’opacité complète. Cela ne constitue pas un fichier vide. Le rapport donne aussi les comptes de pixels d’alpha supérieur à 8 et d’alpha au moins égal à 240.

L’aperçu du service et certains lecteurs d’image montrent des valeurs RGB brunes sous les pixels totalement transparents des captifs, comme pour le master V16. Les échantillons `[250,500]` valent respectivement `[66,54,39,0]` et `[62,51,38,0]` : ce fond ne se compose pas dans un rendu respectant l’alpha. Les boîtes alpha restent limitées aux silhouettes. Aucune suppression de fond par script n’a été appliquée pour masquer ce comportement d’aperçu.

L’examen des sorties confirme les cinq sujets attendus, l’absence de bord coupé, de texte, de logo ou de personnage supplémentaire. La silhouette, les appuis et les couleurs ont été comparés au master. Le résultat en mouvement, sur les fonds réellement rendus et à la taille native, appartient à la qualification d’intégration V17.

## Provenance et limites

Les cinq prompts complets sont dans `prompts/`. `generation-inputs.json` conserve le service, le paramètre de transparence, la référence d’identité et le chemin de sortie observé. Les cinq appels ont produit cinq candidats retenus ; aucun candidat écarté n’est caché dans le décompte.

Ce dossier ne modifie aucune ressource V16 et ne certifie pas la sauvegarde, la navigation, le combat ou la CI. Il ne ferme pas non plus les manques d’art plus larges : libération complète, cycle de panique, mort dédiée, réacteurs par classe de coque, dégâts de coques, tourelles articulées, ascenseurs et séquence de départ extérieur.

La revue artistique humaine reste attendue. La preuve technique de transparence et les captures natives sont des qualifications distinctes.

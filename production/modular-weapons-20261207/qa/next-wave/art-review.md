# Revue visuelle — six nouveaux kits, 7 décembre 2026

## Verdict et portée

Les six masters sont utilisables comme **vues complètes de travail**, avec vingt-quatre découpes natives à échelle commune. Leurs grandes silhouettes ont été comparées aux références identifiées. Les statuts artistiques restent `generated-unvalidated` et `not-certified-1-to-1` : ni dimensions physiques, ni faces opposées, ni surfaces cachées ne sont certifiées.

Le contrôle des fichiers garantit la conservation des pixels visibles du master, sans modification de taille ou de perspective entre les pièces. Il ne prouve pas l’exactitude du master par rapport à l’objet fictionnel. La planche `new-models-overview.png` est un aperçu réduit ; ses tailles de vignettes ne sont pas comparables entre armes.

| Modèle | Décisions vérifiées | Limites restantes |
| --- | --- | --- |
| Armored Lost | Silhouette longue, poignée sombre, garde courte, bord rouge ; trois pièces fixes ; pivots sur leurs pixels | Fins reliefs et face opposée inconnus ; le rouge n’établit aucun effet énergétique ; franges alpha faible conservées |
| Scout | Long canon déployé, corps argenté, prise ajourée, une projection inférieure visible ; cinq pièces fixes | Vue repliée non produite ; seconde projection superposée en profondeur non isolée ; ni chargeur amovible ni mécanique de pliage prouvés |
| Blade Fighter A V2 | Profil S de la cote 4,5 pouces, fût strié et corps bas ; quatre pièces ; source tournée vers la gauche, `flipX` de rendu | Source petite ; rainures et détails fins non mesurables ; point de tir adapté au jeu sans alésage canonique identifiable ; aucune affectation droite/gauche certifiée |
| Renegade Battle Blade | Deux extrémités, tube annelé, corps brun et lame courbe ; cinq pièces continues, sans fragment d’un voisin ; prise sur le tube étayée par la photo 044 | Autre prise visible sur 039 non montée ; doigts masquant une partie de la hampe ; pas de télescopage ou de charnière démontré |
| Renegade rifle | Silhouette compacte brune/argent, poignée arrière, grande boucle inférieure et bloc avant ; quatre pièces ; vraie transparence des ouvertures | Prise partiellement masquée ; face opposée et petits reliefs non certifiés ; boucle fixe, aucun chargeur inventé |
| Golden Angel V2 | Quatre ouvertures centrales alpha 0, couronnes ajourées, moyeu et deux demi-couronnes ; trois pièces continues | Master ouvert uniquement ; les accessoires ouvert/fermé ne prouvent pas une animation de transformation ; rivets utilisés comme repères fixes |

## Contrôles natifs

La compilation centrale couvre les 53 kits et 196 pièces. Pour chacun, l’erreur maximale d’alpha et l’erreur maximale RGB sur les pixels d’alpha positif sont nulles. Les pièces utilisent `sourceScale: 1` et le même système de coordonnées que le master. Aucun traitement ne redimensionne une pièce indépendamment.

Les trois nouveaux modèles du premier trio sont documentés dans `../next-wave-first/native-review.json` et `art-review.md`. Chaque pivot de pièce repose sur ses pixels visibles ; les rares pixels alpha 1 en bord d’image sont conservés, sans toucher la silhouette opaque.

La revue indépendante du second trio est dans `../next-wave-second/independent-art-review.md` et son JSON. Les douze pièces présentent chacune une seule composante significative au seuil alpha 128, sans pixel visible perdu ou doublement affecté. Tous leurs pivots reposent sur leur propre pièce, avec alpha 252 ou 253. Les petites îles et bandes attribuées au mauvais voisin pendant la première découpe ont été corrigées avant l’intégration.

Le brun présent dans le stockage RGB des trous du Golden Angel est sous alpha 0 et reste invisible. Il ne s’agit pas d’un fond opaque ; le seuiller aurait modifié les données sans améliorer l’image visible.

## Révisions exclues et blocages

Les premières versions du fusil A et du disque sont conservées dans `rejected/` pour expliquer la révision. Elles n’apparaissent ni dans le catalogue actif ni dans le paquet natif destiné à l’animation. Les deux refus de génération de cette vague concernent uniquement B et le lanceur Blade Fighter, sans fichier produit ; la mine Wolf et Oni restent également bloqués depuis les étapes précédentes.

La provenance complète et les empreintes des six masters retenus se trouvent dans `../../next-wave-generations.json`. Les références archivées sont décrites dans `../../research/next-wave-reference-manifest.json`.

## Examen dans le rendu du projet

Les six assemblages ont été parcourus dans l’inspecteur et montés sur le chasseur. Les captures sous `browser/` montrent les prises, le sens de tir et la continuité des formes. Le Scout conserve son long profil ; A est retourné uniquement sur le personnage ; la Battle Blade pivote avec la prise du tube. Les boutons de retournement, de lames, de déploiement, les pivots et les téléchargements natifs sont exercés pour les 53 kits. Les captures restent une vérification de montage à la taille du jeu, sans valider une longueur physique fictive ou chaque posture de combat.

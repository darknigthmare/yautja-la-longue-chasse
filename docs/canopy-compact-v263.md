# Canopy V263 — paquet dorsal articulé

## Résultat et sélection de version

V263 replie les bras, les ailes déjà fermées, les sangles de suspension et les étriers du **même Canopy** autour de son siège. Le paquet conserve les poignées, les détails et l’échelle du master V260. Il reçoit une platine, une poche de rétention, des manchons de verrouillage et des bretelles issus d’un atlas original distinct. Aucun corps de chasseur n’est réduit ou étiré pour le porter.

Ce rendu est sélectionné seulement pour un départ `canopyFlightVersion === 263`. Les départs et l’école V262 gardent leur ancien rendu. Le modèle de possession reste `canopyCarryVersion: 262` : le nouvel habillage n’introduit ni exemplaire supplémentaire, ni nouvelle donnée mutable dans la sauvegarde.

La simulation, le guidage et le parcours d’interface V263 sont décrits dans [la synthèse de la suite](freeroam-modular-suite-v263.md). Cette fiche décrit le compactage et ses limites propres.

## Ce que les sources permettaient

Les quatre illustrations V260 ont été inspectées. Même la pose `folded.png` conserve la traverse large, le siège suspendu et les étriers. Elle ne représentait donc pas un sac dorsal. Les remplacer ou réduire toute l’illustration aurait modifié l’identité ou l’échelle de l’appareil.

Le rig utilise toujours le master `public/game/mobility/canopy-v260/deployed.png`, inchangé, SHA-256 `de5a46c170e1356d910c747e3ea0a68a0bba6285d52209d990e9b3fb243cfb70`. Les autres états V260 et les renderers V261/V262 restent conservés.

Le complément `public/game/mobility/canopy-v263/compact-auxiliary.png` est une copie exacte de la génération originale archivée dans `art-source/mobility/canopy-v263/compact-auxiliary-r1.png`. Le [prompt exact](../art-source/mobility/canopy-v263/compact-auxiliary-prompt.txt) utilise le master V260 comme référence. La [provenance et les mesures alpha](../art-source/mobility/canopy-v263/compact-auxiliary-r1.provenance.json) distinguent la génération des vérifications techniques.

La feuille contient six cellules : platine, manchon ouvert, manchon fermé, poche ouverte, poche fermée, paire de bretelles. Le Canvas effectue des découpes rectangulaires fixes dans cette feuille ; aucun pixel du PNG n’a été repeint, détouré, recoloré ou rééchantillonné dans le fichier source. Le brun visible dans certains aperçus appartient aux RGB des pixels transparents ; les sondes de bord contrôlées ont un alpha de 0 ou 1. Chaque cellule possède une silhouette alpha isolée.

## Articulation et contacts

Le siège et les deux prises de manipulation, `(475,790)` et `(530,830)`, restent dans leurs coordonnées natives. La pose du chasseur, le mouvement sol–dos et le solveur des bras sont ceux de V262. Le rendu n’ajoute aucun allongement de membre et ne libère pas artificiellement les équipements dorsaux sauvegardés.

Le compactage comporte plusieurs transformations coordonnées :

1. La traverse descend vers le siège pendant que ses deux bras pivotent autour de leurs attaches.
2. Les ailes déjà fermées par V261 pivotent à leurs colliers en sens opposé aux bras, puis se superposent autour du paquet. L’ouverture angulaire fermée de V261 est conservée : les nouvelles pièces ne deviennent pas des traits par compression supplémentaire.
3. Chaque sangle visible est divisée en deux moitiés de longueur constante. Leur articulation rapproche l’attache haute de l’attache basse du siège, sans étirer la suspension.
4. Les deux étriers pivotent vers le paquet. La poche, les bretelles et les verrous complètent la rétention.

Les matrices des bras et des étriers sont rigides. Les rayons des nervures restent identiques à ceux du master. Chaque pixel de la partie fixe est affecté à une seule couche de découpe, puis les pièces sont dessinées dans leur nouvel ordre. Les contacts de manipulation demeurent sur la bordure native conservée.

La progression dépend exclusivement du geste V262 et de son pas de simulation. Une reprise passe du harnais fermé au paquet ; une pose suit le mouvement inverse. La pause, le rechargement et l’interruption restent sous l’autorité de V262. Le mode de mouvement réduit choisit le même état final que le geste. Le Canvas ne sauvegarde ni matrice, ni toile temporaire, ni horloge indépendante.

## Volume observé et limites physiques

Le dernier prototype mesure les pixels d’alpha supérieur à 32 sur un raster de 768 × 512, à l’échelle de 220 unités pour la largeur du master.

| État | Largeur visible | Hauteur projetée |
| --- | ---: | ---: |
| Harnais fermé V262 | 192,7865 u | 125,4688 u |
| Paquet V263 terminé | 56,1458 u | 72,4740 u |

La largeur visible diminue de 70,9 %. L’aire du rectangle projeté diminue d’environ 83,2 %. Cette mesure porte sur le rangement des pièces ; le facteur d’échelle du véhicule reste `220 / 1536` avant application du zoom.

La boîte finale correspond à `[374,490,766,996]` dans les coordonnées du master, avec borne supérieure exclusive. Relativement au pivot `(529,804)`, l’intervalle horizontal visible est d’environ −22,3 à +34,0 unités. Un rectangle latéral arrondi à 58 unités fournit une marge de lecture du sprite.

**Cette boîte n’est pas une profondeur 3D ni une nouvelle collision de gameplay.** Le lot conserve l’enveloppe, les balayages et l’interdiction d’entrée en instance de V262. Les gestes utilisent les mêmes contrôles de dégagement et le même propriétaire. Aucun passage plus étroit n’est accordé sur la seule foi de cette projection. Les proportions du paquet restent identiques pour le Young et le Super : il peut encore paraître volumineux sur un petit corps.

## Chargement, mémoire et repli

`drawCanopyCarriedV263(g, visual, motion, carry, groundPoint, image, auxiliary)` conserve les arguments de V262 et ajoute l’atlas auxiliaire. Le master et l’atlas doivent être complètement décodés à 1536 × 1024.

Si l’un manque, a des dimensions incorrectes ou ne permet pas de créer un contexte Canvas, le renderer appelle **l’assemblage V262 complet**. Il n’associe pas la moitié d’un paquet à l’ancienne suspension. Un master absent conserve aussi le marqueur d’image indisponible V262 ; aucune autre identité de véhicule ne le remplace.

Les pièces découpées sont partagées par image et classe de résolution. Une `WeakMap` conserve une seule composition réutilisable par propriétaire de Canvas. Le changement de pose réécrit cette surface, sans conserver une image par pas. La classe de résolution reprend la règle V262 : 384, 768 ou 1536 pixels selon la largeur d’affichage demandée. La source et l’atlas font partie de la clé de cache.

## Vérification

Les reçus sont sous `production/freeroam-continuation-v263/canopy-compact/`. Le [résumé final](../production/freeroam-continuation-v263/canopy-compact/verification/summary.json) et le [manifeste](../production/freeroam-continuation-v263/canopy-compact/verification/manifest.json) fournissent les chemins et empreintes exacts après consolidation.

- `tests/canopy-compact-rig-v263.test.mjs` : quatre tests comportementaux du rig, avec 101 phases, 2 828 triangles, conservation des rayons des nervures et des deux moitiés de sangle, matrices rigides et garde de disponibilité atomique.
- Le prototype final du `2026-12-10T21-33-38.441Z` : 101 phases raster, aucun pixel visible sur les bords du canevas, état initial strictement RGBA identique à V262, zéro pixel opaque perdu ou ajouté aux raccords 0→0,000001 et 0,999999→1. La différence de 1 365 pixels RGBA au premier raccord provient des séparations/rééchantillonnages de couches ; elle ne crée ni trou opaque ni surface opaque supplémentaire au seuil contrôlé.
- La galerie ciblée `scripts/qa-canopy-compact-gallery-v263.mjs` : **48 compositions**, six corps natifs et deux variantes, trois étapes et deux directions, sans équipement. Les **8 JPEG** ont été inspectés ; l’erreur de contact maximale mesurée est `4,10e-13`. Les deux pannes indépendantes produisent exactement les mêmes pixels RGBA que V262 et les deux reprises passent. Les **776 empreintes de sources** et **134 ressources** sont vérifiées sans divergence ; les marges, les extrémités et le cache sont contrôlés à nouveau dans ce même reçu final.
- La recette d’interface appartient à la consolidation V263 : pause, checkpoint, rechargement, pose/reprise, indisponibilité indépendante des deux images et sortie à énergie nulle. Un succès du rig seul ne certifie pas ce parcours.

Les premières études graphiques restent présentes avec le statut `PROTOTYPE_NOT_FINAL`. Elles ne sont pas cumulées comme de nouvelles recettes finales. Aucun gain de FPS en jeu n’est déduit de ces images ou des tests géométriques.

Le premier lancement de galerie a terminé ses 48 compositions et ses 8 captures avant un échec de fixture : après le dernier navigateur Spiked Tail, le test demandait le Young puis contrôlait immédiatement ses couches, sans attendre leurs images. Son `failure.json` et son exit 1 restent conservés. Le complément du `2026-12-10T22-02-50.738Z` attend le chargement réel et exécute uniquement les deux pannes, les reprises et le contrôle raster. Il ne répète aucune des 48 compositions ; il revérifie leurs captures, ressources et 776 sources identiques avant de sceller le résultat complet.

## Relecture de création et travail restant

Il s’agit du matériel original du projet, manipulé par le joueur qui l’a acquis dans la campagne. Le geste montre l’occupation des deux mains, le rangement de la charge et la conséquence sur son emplacement. Il n’ajoute aucun rite culturel, rang ou règle canonique.

L’atlas et le paquet restent `generated-unvalidated`. Le repli de la charpente, des nervures et des sangles est continu ; les manchons et la poche emploient deux états dessinés, et leurs nouvelles surfaces se révèlent pendant le rangement. Les bretelles peintes et les attaches de présentation ne constituent pas une mécanique 3D autonome. Le sens opposé reflète la vue existante ; une face arrière indépendante demeure non produite.

Sur le Young, le paquet reste presque aussi haut que le corps et son élément bas arrive près du sol dans la pose finale. La galerie fixe permet de constater cette différence de gabarit ; elle ne certifie pas l’ensemble du cycle de marche de chaque anatomie. Le Super conserve une marge nettement plus grande. L’échelle n’a pas été changée entre ces corps pour masquer cette contrainte.

Le lot ne réalise ni vol à travers les branches, ni usage des armes légères en vol, ni camouflage automatique dans le feuillage. Ces comportements du catalogue ne découlent pas du nouveau paquet dorsal.

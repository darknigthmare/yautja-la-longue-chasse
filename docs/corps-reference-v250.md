# V250 — Corps des trois références fournies

## Résultat au 8 décembre 2026

Les trois références précisées pendant la correction du free roam disposent désormais de corps modulaires sélectionnables. Le lot ajoute **3 variantes, 45 segments anatomiques permanents et 47 éléments d’équipement amovibles**, soit **92 enregistrements de parties**. Six illustrations d’armes ou de dispositifs du deuxième dessin sont également proposées dans l’arsenal existant, sans ajout automatique à l’inventaire du joueur.

La collection passe de **46 à 49 variantes** et de **1 354 à 1 446 parties**. Les 46 anciens corps, leurs parties, les deux collections d’accessoires et les anciennes entrées d’arsenal sont inchangés par rapport à `e509330c`. Les profils de référence passent de 24 à 25 avec l’ajout du dessin sans identité confirmée.

Ce lot prolonge les [corrections de présence et d’animation V246/V249](freeroam-modular-presence-v246.md). Les nouveaux corps restent des adaptations graphiques à contrôler ; leur intégration et leur découpage ne constituent pas une certification 1:1.

## Références et identités retenues

| Référence fournie | Entrée visible | Corps enregistré | Composition |
|---|---|---|---|
| Photographie envoyée pour « Spiked One » | Spiked Tail · Kenner / NECA Series 16 | `observations-spiked-tail` | 15 segments corporels + 17 équipements |
| Deuxième dessin frontal, avec couronne osseuse, armure en côtes et crânes dorés | Couronne osseuse — référence fournie | `observations-bone-crown` | 15 segments corporels + 17 équipements ; 6 choix d’arsenal séparés |
| Page Hornhead indiquée par l’utilisateur, complétée par les photographies NECA | Hornhead · Life & Death / NECA Series 18 | `observations-hornhead` | 15 segments corporels + 13 équipements ; épée existante conservée |

La première image est associée au personnage Spiked Tail, en s’appuyant sur la photographie fournie et la [présentation NECA Series 16](https://store.necaonline.com/blogs/news/closer-look-predator-series-16-action-figures-a-kenner-tribute). Le nom saisi « Spiked One » ne devient pas une nouvelle race ni un identifiant officiel de sauvegarde. La photographie d’origine est conservée dans le dossier de production.

Le deuxième dessin n’a pas reçu d’auteur ou de titre inventé. Son classement `user-reference-design` distingue cette référence visuelle des identités licenciées. Le fichier fourni et ses limites de résolution — 474 × 484 pixels dans la copie récupérée — sont conservés. Les familles des six armes ou dispositifs sont des associations aux mécaniques du jeu ; elles ne certifient pas leur fonction dans une œuvre d’origine inconnue.

Hornhead conserve son identité de personnage de comics, documentée par la [présentation NECA Series 18](https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1). Son visage et son masque sont distincts. Les cornes de cet individu ne sont pas interprétées comme une preuve de race héréditaire.

## Assemblage et fidélité des pièces

Chaque corps a été généré à partir de ses références, puis découpé par le pipeline existant dans un adaptateur local. Le corps d’origine, les prompts, les images de référence, les points d’articulation et les empreintes des fichiers restent disponibles. Aucun des trois corps n’est un simple renommage du corps Classic.

Les quinze segments anatomiques demeurent présents sous l’équipement : tête, torse, bassin, deux bras, deux avant-bras, deux mains, deux cuisses, deux jambes et deux pieds. Masques, dreadlocks et protections sont des pièces séparées. Le retrait d’un masque ne supprime pas la tête ; le retrait de toute l’armure conserve les quinze segments.

L’extracteur vérifie que la réunion des segments retrouve exactement les pixels du sous-corps nettoyé : **erreur RGBA maximale 0 pour les trois corps**. Cela mesure la fidélité de la découpe au dessin produit, et non la fidélité du dessin à la photographie ou au film. Des recouvrements opaques aux articulations évitent de remplacer les jonctions par des traits ou par des zones transparentes.

La revue des assemblages a permis plusieurs corrections concrètes :

- Le pivot du cou de Spiked Tail a été mesuré à 23,5 % de la hauteur du corps, au lieu de reprendre le pivot historique à 19 %. Un seul gant bronze est porté, comme dans la photographie fournie.
- Les dreads de Hornhead passent derrière la tête. Le traitement du pagne s’arrête au-dessus des cuisses afin que leurs pixels suivent les jambes pendant la course. Le fourreau existant conserve ses pixels ; l’épée `hornhead-champion-sword-neca` reste la référence d’arsenal associée.
- La silhouette brute de Couronne osseuse comportait cinq crânes à la ceinture. Le montage effectivement jouable emploie les trois crânes isolés, conformément au dessin fourni. Les pans gris du bassin et les protections de cheville sont séparés des segments corporels.

### Limites propres aux dessins

| Corps | Éléments restant à produire ou à valider |
|---|---|
| Spiked Tail | Visage caché sous le respirateur et peau sous les plaques reconstruits ; dos et profils non établis ; appendice dorsal attaché au torse, sans animation autonome de tresse. |
| Hornhead | Filet indépendant et gants partiels spécifiques non livrés ; surfaces cachées, racines des dreads, dos et attaches reconstruits ; vues opposées absentes. |
| Couronne osseuse | Filet indépendant non livré ; visage découvert, peau cachée et revers reconstruits ; petits projectiles de la planche non jouables ; auteur et identité d’origine non confirmés. |

La source frontale ne permet pas de déduire une vue arrière exacte. La réflexion gauche/droite et la rotation des articulations ne créent pas de nouveaux dessins directionnels. Les greffes entre deux corps de proportions différentes, les occultations d’armure et les grandes amplitudes restent à contrôler artistiquement.

## Choix dans l’atelier et sauvegardes

Le sélecteur **Archétype ou personnage de référence** applique le corps dédié lorsque son export est réellement enregistré. Le détail du profil affiche le nom du corps effectivement actif. Un ancien corps modulaire sélectionné ne peut plus masquer silencieusement le nouvel archétype.

Le sélecteur **Gabarit anatomique** affiche « Corps modulaire actuel » tant que ce corps est actif. Choisir ensuite un des six corps natifs remplace explicitement le corps modulaire. Ce comportement est déclenché par le choix du joueur ; une ancienne sauvegarde n’est pas réécrite lors de son chargement. Les brouillons, la confirmation et l’annulation suivent le mécanisme de sauvegarde existant.

Les pièces de ces corps se modifient dans **Variantes modulaires**. Les couleurs et matières explicites de peau, masque, dreadlocks et protections utilisent le même raccord dans l’aperçu DOM et dans le Canvas du free roam. Sans couleur ou matière personnalisée, les pixels d’origine sont conservés. Les anciens presets natifs de peau ou de métal ne recolorent pas automatiquement un corps issu d’une référence photographique.

Les contrôles qui n’ont pas de calque correspondant sur ces corps expliquent leur portée et sont indisponibles pour cette sélection : géométries natives, motifs et marques natifs, yeux ou mandibules séparés notamment. Les fichiers d’armes illustrées conservent leurs couleurs source. Ces limites ne sont pas présentées comme des personnalisations terminées.

L’application des apparences laisse l’inventaire, les statistiques et les armes effectivement débloquées à leurs systèmes de progression. Ajouter un choix graphique dans l’arsenal ne l’accorde pas au joueur.

### Six références du catalogue désormais équipables

Le catalogue officiel dispose de liaisons explicites vers la tête/crête, le respirateur et l’ensemble des protections de jambes de Spiked Tail, ainsi que vers la tête, le masque et le fourreau de Hornhead. Les identifiants historiques et leurs sources restent inchangés. Chaque liaison est vérifiée contre le corps et les parties réellement disponibles.

Sur le corps correspondant, appliquer une référence restaure seulement les pièces concernées, en conservant les autres remplacements et leurs couleurs. Sur un autre corps, le bouton annonce explicitement qu’il chargera le corps source. Retirer ensuite une pièce réactive le bouton de restauration, même si son identifiant de référence est déjà enregistré. La grosse tresse et le biomask à pointes non livré ne sont pas déclarés disponibles par association avec le respirateur.

Le compteur distingue **6 références reliées à des modules**, dont l’ensemble des jambes compte une seule fois. Avec les 6 études fixes déjà reliées, il reste **299 références à illustrer ou à relier** dans le catalogue de 406 références. Ce décompte ne certifie pas la fidélité artistique des pièces disponibles.

## Contrôles d’intégration

La dernière passe commune comporte **85 tests réussis, zéro échec et zéro test ignoré**. Elle regroupe les trois suites V250 et les régressions de personnalisation, de sélection anatomique, de présence modulaire et d’avatar de traversée. Les lignes ci-dessous recoupent cette passe et ne doivent pas être additionnées. Le [journal complet](../production/freeroam-modular-presence-20261208/final-v250-tests.log) est conservé.

| Contrôle réalisé | Résultat et portée |
|---|---|
| V250 + régressions V185 et sélection LOT13 | **19 tests réussis** : identité exacte des corps, fichiers transparents, sélection, sauvegarde, absence d’objet accordé, retrait des pièces, compatibilité des anciens choix. |
| Contacts sur deux transports, 16 orientations et trois vitesses | **288 configurations** pour les trois corps ; bassin ancré, erreur des pieds inférieure à 0,4 pixel et des mains inférieure à 3,5 pixels à zoom 1. |
| Canvas de production | **12 cas réussis** : les trois corps équipés, sans armure, sur Kha-rha et sur le skimmer ; tous les calques chargés, zéro ressource manquante et zéro erreur JavaScript. |
| Repos et réduction des animations | Les pixels évoluent au repos ; ils restent identiques lorsque la réduction des animations est active. |
| Couleurs des modules | **3 tests réussis**, dont un navigateur réel : peau et plastron explicitement colorés, surfaces DOM/Canvas identiques, retrait du masque, conservation des pixels d’un kit non personnalisé. |
| Liaisons du catalogue officiel | **15 nouveaux tests réussis** et recette navigateur des six références : chargement du bon corps, restauration des pièces, conservation des autres choix, filtres et absence d’objet accordé. |
| Préservation des données antérieures | 46 anciens corps, 1 354 parties, deux collections d’accessoires, 114 entrées et 133 images d’arsenal inchangés. |

Ces contrôles utilisent les composants et les fichiers réels dans des scènes isolées. Ils ne constituent pas une recette de tous les mondes, de toutes les armes ou de la fluidité en production. La validation TypeScript et ESLint globale reste limitée comme indiqué dans le rapport V246/V249 ; une compilation de syntaxe et des tests de comportement ne remplacent pas un contrôle strict complet.

### Preuves à ouvrir

- [Comparaison Spiked Tail : photographie, corps et poses](../production/user-body-observations-20261208/spiked-tail/qa/source-and-model.png).
- [Comparaison Hornhead : sources et assemblages](../production/user-body-observations-20261208/hornhead/qa/hornhead-review-board.jpg).
- [Comparaison Couronne osseuse](../production/user-body-observations-20261208/bone-crown/qa/reference-body-assembly.jpg).
- [Capture des douze rendus de traversée](../production/user-body-observations-20261208/integration/canvas-contact-sheet.png) et [rapport Canvas](../production/user-body-observations-20261208/integration/canvas-report.json).
- [Contrôle des couleurs DOM/Canvas](qa/freeroam-modular-20261208/user-part-colours-v250.json).
- [Comptage et conservation des catalogues](../production/user-body-observations-20261208/integration/catalogue.json).

## Assassin / Upgrade : état réel

Les photographies de la [figurine Assassin sans armure NECA](https://store.necaonline.com/products/predator-2018-deluxe-ultimate-assassin-predator-unarmored-12-inch-action-figure) ont été préparées pour un quatrième kit. La génération a été refusée à la sortie par le service, avec le code `moderation_blocked` et la catégorie `other`, sans motif exploitable. Aucun dessin Assassin n’a été produit par cette tentative.

Le profil Assassin / Upgrade conserve donc son **corps Super provisoire, agrandi et explicitement décrit comme incomplet**. Sa topologie de jambe, sa tête et ses états d’exopeau dédiés restent à construire. Le [statut de production](../production/user-body-observations-20261208/assassin/generation-status.json), le prompt et les références sont conservés ; la livraison ne revendique pas ce quatrième corps.

## Reproduction

```bash
node scripts/integrate-user-body-observations-v250.mjs --check
node --test --test-concurrency=1 tests/user-body-observations-v250.test.mjs
CHROMIUM_PATH=/path/to/chromium node --test tests/user-hunter-part-chromatics-v250.test.mjs
BODY_OBSERVATIONS_V250=1 CHROMIUM_PATH=/path/to/chromium node scripts/qa-freeroam-modular-v246.mjs
```

Les wrappers de chaque dossier de production reconstruisent les découpes à partir des kits conservés. Le script d’intégration fusionne uniquement les trois identités prévues et leurs nouvelles pièces ; il vérifie les URL et préserve les anciens enregistrements. Il ne régénère pas les illustrations et ne modifie aucune sauvegarde de campagne.

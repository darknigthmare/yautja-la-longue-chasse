# ClanWars V242 — lecture des pistes, piège unique et voyageurs

## Livré et enregistré

Cette passe ajoute **52 PNG runtime distincts** issus de **16 originaux retenus**
produits avec `image_gen.imagegen` intégré. Un dix-septième original, rejeté pour
un accessoire ajouté à tort, reste conservé avec sa correction et sa provenance.

| Famille | PNG distincts | Résolution dans le jeu |
| --- | ---: | --- |
| U01, lecture des traces gauche / droite | 8 | `work`, sémantique `track-read` |
| U16, intervention sur un piège gauche / droite | 8 | `work`, sémantique `trap-work` |
| U16, marche avec prise de charge gauche / droite | 8 | `carry`, sémantique `carry-trap` |
| U16, marche à mains vides gauche / droite | 8 | `walk`, sémantique `unladen-movement` |
| Deux voyageurs humains adultes, gauche / droite | 16 | Registre civil distinct, `independent-travel` |
| Traces humaines, traces de proie, piège replié et armé | 4 | Objets indépendants du terrain |

Le [registre calculé depuis les résolveurs](runtime-inventory.json) compte
**647 PNG enregistrés** : 468 poses latérales, 24 vues RTS fixes, 48 images
d’effets, 83 objets/terrains, huit poses de faune et 16 poses de voyageurs.
Les trente rôles conservent leurs marches dans les deux sens. Douze associations
rôle/sens proposent une attaque et seize associations rôle/sens/action proposent
un soutien animé. Les voyageurs ne deviennent pas deux nouveaux rôles militaires.

Les fichiers consommés sont `clanWarUnitArtV242.json`,
`clanWarTravelerArtV242.json` et `clanWarMissionArtV242.json` dans
`app/game/data/`. L’atelier propose un onglet **Voyageurs** et affiche la
provenance V242. Les marches U16 précédentes restent consultables comme sources
historiques ; leur anneau tenu n’est plus le visuel de déplacement actif.

## Identités et fidélité

Les références sont les ressources effectivement utilisées par le jeu, inspectées
avant génération :

- **U01 — Pisteurs de lisière**, identité V240 : peau ocre tachetée, visage
  yautja découvert, mandibules, dreadlocks bagués, harnais, protections gravées,
  pagne, poches et outil court. Pendant la lecture, l’outil est fixé à la ceinture
  et les doigts examinent le lieu réel.
- **U16 — Piégeurs de passage**, identité V236 : protection d’épaule, gantelets,
  harnais croisé, pans de ceinture, poches, protections de jambes et pieds
  griffus. L’enrouleur plein fixé à la hanche reste un outil de harnais ; il est
  distinct de l’anneau ouvert tenu dans l’ancienne marche.
- **Proie de sous-bois**, identité V239 : quadrupède original à pattes larges et
  quatre doigts griffus. Son empreinte n’est pas assimilée à une semelle humaine
  et ne prétend pas identifier une espèce canonique nommée.
- **Voyageurs A et B**, créations originales adultes et non armées : veste
  courte ocre, sac et cheveux attachés pour A ; chemise ardoise, gilet, sac bleu
  gris et barbe courte pour B. Ce sont deux personnes de l’exercice RTS11,
  séparées des unités possédées, du recrutement et des trophées.

Les rôles, uniformes, voyageurs et dispositif de piège sont des créations du
projet. La Bible V6 définit leurs usages ; elle ne fournit pas un costume de
film littéral pour U01 ou U16. Les directions ont été générées indépendamment
depuis leurs références respectives, sans miroir ni recoloriage compté comme
nouvelle pose. Les corps, visages, équipements et silhouettes ont été examinés
pendant la production, mais **`humanArtValidated:false` et
`canonCertified:false` demeurent explicites**.

## Une seule charge et des mains disponibles

L’ancien cycle U16 contenait déjà un anneau dans la main. Le conserver pour un
opérateur déchargé aurait montré un piège fantôme, et l’employer avec un objet
dessiné séparément l’aurait doublé. Les nouvelles marches retirent cet anneau et
gardent les mains vides. Chaque repos U16 réutilise la première image de cette
marche avec `derivedStill:true` : aucun PNG ni cycle supplémentaire n’est compté.

Le cycle `carry-trap` présente une prise vide entre les paumes. **Le piège est
dessiné une fois par le renderer**, à son identité et son état physiques. Chaque
frame porte un `cargoAnchor:[x,y]` exprimé en pixels du PNG découpé ; il situe le
centre visuel de la charge tenue. La [planche de contrôle](qa/contact-sheet.png)
compose ce point avec le piège replié à une hauteur d’environ dix pixels pour un
corps U16 de 68 pixels. Ce réglage de présentation demeure original au jeu.

Le travail `trap-work` ne contient ni anneau supplémentaire, ni câble, ni sol.
Le cycle `track-read` ne contient pas non plus une empreinte intégrée au
personnage. Ces actions doivent suivre une progression de travail réelle ; les
attentes d’accès ou d’observation ne constituent pas une animation de travail.
La marche des voyageurs suit leur déplacement et se fige lorsqu’ils attendent.

Le premier portage gauche ajoutait un grand anneau à la ceinture qui n’appartenait
pas à la référence. L’essai `u16-carry-left` a été écarté et une édition ciblée a
retiré cet ajout. L’original rejeté n’alimente aucun fichier runtime ; les deux
sources et la raison du rejet restent dans [generation-prompts.json](generation-prompts.json).

## Échelle et découpe

L’extraction copie des rectangles RGBA avec huit pixels de marge après détection
des gouttières transparentes. Elle ne modifie ni couleur, ni contour, ni visage,
ni alpha. Chaque pose possède un point de contact au sol et un centre horizontal
de cellule ; les coordonnées des mains sont converties dans le même rectangle.

Les marches conservent une échelle unique par feuille. Les gestes accroupis
emploient une hauteur équivalente debout de **850 pixels pour U01** et
**800 pixels pour U16**, ajustée à la taille de la tête et des membres des
références. Leur silhouette ne gonfle donc pas à la hauteur d’un chasseur debout.
Ce calibrage visuel est documenté et reste soumis à la revue artistique humaine.

Les états replié et armé du piège partagent le même canevas source, le même pivot
et la même hauteur de référence. Dans l’état armé, les quatre petits mécanismes
internes se déploient et un indicateur mécanique devient visible. Le trou
central et l’extérieur restent transparents. Les empreintes conservent aussi
des espaces transparents entre leurs marques ; aucune plaque de sol n’est ajoutée.

## Vérification obtenue

Commandes exécutées depuis la racine :

```bash
node art-source/clan-war-v242/extract-art.mjs
node art-source/clan-war-v242/build-runtime-inventory.mjs
node art-source/clan-war-v242/build-contact-sheet.mjs
node --test --test-concurrency=1 tests/clan-war-art-actions-v239.test.mjs tests/clan-war-art-actions-v240.test.mjs tests/clan-war-art-actions-v241.test.mjs tests/clan-war-art-actions-v242.test.mjs
```

Les **21 tests d’art V239–V242 réussissent**, dont sept nouveaux tests : résolution
des sémantiques et identités, U16 déchargé, coordonnées de portage, échelle
accroupie, voyageurs hors registre militaire, distinction matérielle du piège
armé et fidélité des pixels/provenances. Les 52 découpes sont indépendantes,
avec **zéro différence RGBA**, une transparence réelle et un alpha maximal aux
bords de **2/255**.

Le lint ciblé termine avec **zéro erreur et trois avertissements** préexistants
relatifs aux images natives dans la galerie. Les journaux, inventaires et reçus
se trouvent dans [validation-art.json](validation-art.json),
[validation-art-tests.txt](validation-art-tests.txt),
[validation-art-lint.txt](validation-art-lint.txt) et
[art-extraction-audit.json](art-extraction-audit.json).

La planche composée a été inspectée sur fond vert : états du piège séparés,
transparence sans halo opaque, prises cohérentes avec la charge distincte,
silhouettes entières et différence de taille entre posture debout et accroupie.
C’est un contrôle statique d’assets. La recette interactive, les commandes et
la visibilité en partie sont rapportées par l’audit général V242.

## Limites

La fidélité RGBA d’une découpe ne certifie pas une fidélité canonique 1:1. Les
cycles restent à faire examiner par un humain pour la continuité anatomique,
les transitions et la lisibilité à toutes les échelles. Les nouvelles poses
ne constituent pas une transition animée complète entre station debout,
accroupissement et prise. Les autres attaques, blessures, chutes et huit
orientations RTS animées restent hors de ce lot. Les props des assauts OR009 et
OR015 réutilisent leurs ressources existantes ; ce lot ne leur attribue pas de
nouvelle création visuelle non produite.

# Jungle Hunter V6 — reprise publiée et skins des projectiles

Suivi du 11 décembre 2026. Reprise de « Étalon modulaire Jungle Hunter 1-Old »
dans la [PR 331](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/331),
qui reste en brouillon. Le contrat [V5](jungle-hunter-appearance-v5.md) demeure
la référence des identités, des finitions et des raccords entre morphologies.

## Point d’arrêt récupéré

La branche distante s’arrêtait à `d2906c569058b82703ff31b6926b0c249ea6d02d`
(V4), alors que le travail V5 avait été conservé dans le commit local
`8642c97cf825a7ef1266b0326b710af34afdaa9c`. Il n’a pas été recodé ni remplacé.
Ses 60 fichiers, soit 3 551 125 octets, ont été envoyés et chaque SHA de blob
a été contrôlé. L’arbre distant `80830f5d0c2a57773eea0a4b614dc8e20dee10f6`
est exactement celui du travail récupéré.

Le commit publié
[`ec73f7c4416ebc7d3a724da5871c5f63115ae7e9`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/ec73f7c4416ebc7d3a724da5871c5f63115ae7e9)
conserve la filiation de la PR existante. Le reçu
[publication-v5-recovered.json](jungle-hunter-v6/publication-v5-recovered.json)
enregistre l’équivalence de contenu et la relecture de la branche distante.

## Les choix conservés par la V5

Le joueur choisit indépendamment le modèle de son arme, sa finition et ses
pigments manuels. Les trois premières finitions — Patine de chasse, Acier poli,
Pigments ocre — sont des créations du jeu sur les surfaces déjà isolées. Elles
ne constituent pas des textures PHG reproduites. Les skins ne changent pas
les dégâts, la portée, les articulations ou la propriété de l’équipement.

`weaponSkinsV5` est conservé par la sauvegarde, les tenues, l’export/import,
le partage, le snapshot de départ et la présentation multijoueur concernée.
Un changement de caméra ne crée pas une nouvelle apparence. Les 17 cadrages
reçoivent les mêmes choix, même lorsque le dessin correspondant reste absent.

Pour un masque Jungle Hunter porté par un Super Predator, l’ID logique du
modèle et sa palette restent les mêmes. Le fichier graphique peut être
différent. Le réemploi du dessin d’un autre gabarit exige une revue des vrais
corps, révisions, perspective, pose, état, côté, ancres et occultations. Il ne
permet qu’une translation de pixels inchangés. Un étirement ou un miroir ne
constitue pas une adaptation validée. Aucun masque Super ni certificat réel
de réemploi n’a été ajouté par cette reprise.

## Correction V6 : garder la finition après le tir

Le chemin `drawHunterProjectilePayloadV276` de `app/game/HuntCanvas.tsx`
dessinait directement les PNG des projectiles constitués de plusieurs pièces.
Le cas réel `dek-bow-badlands` possède deux pièces, `bolt-rear` et `bolt-front`.
Le skin était visible sur l’arme tenue, puis perdu par ces pièces au départ.

Chaque pièce passe désormais par les mêmes propriétaires de couleurs que
l’arme : `producedArsenalZoneColors` et le compositeur déjà mis en cache
`nativeHunterColorCanvasSource`. Les pigments manuels et la finition gardent
leur priorité. Le skin d’une autre arme ne colore pas la flèche. Sans skin,
les images d’origine continuent de servir de sources selon les réglages
historiques.

Le correctif conserve les matrices du solveur modulaire, la taille native,
le pivot, l’opacité de dessin, l’échelle de scène et la trajectoire. Il ne remplace pas
les deux pièces par un dessin aplati. Le repli existant reste appliqué si
une pièce n’est pas chargée, pour éviter de dessiner une demi-flèche.

## Vérification comportementale

Le nouveau fichier `tests/hunter-projectile-weapon-skins-v6.test.mjs` exécute
la fonction de production extraite par l’AST TypeScript, les vrais catalogues,
le vrai solveur et les propriétaires de palettes. Le Canvas et le compositeur
de pixels constituent les frontières observées de cette suite.

| Passage | Résultat et portée |
| --- | --- |
| Avant le correctif | 4/6 réussites ; les deux échecs reproduisent la perte du skin et des couleurs manuelles sur les bolts. |
| Après le correctif | 6/6 nouvelles assertions comportementales ; 27/27 avec les deux suites V5 voisines. |
| Arc Dek | Vol dans les deux directions, objet récupérable au sol, couleurs manuelles, absence de contamination entre armes, projectile hostile et pièce manquante. |
| Smart Disc | Le vrai projectile monobloc reste correct au départ, au retour et au sol. Aucun retour fictif n’est ajouté à l’arc. |
| Checkout CI | Les 11 JSON externes atteints par le graphe d’imports sont présents dans Git et inclus au checkout du workflow. |

Les journaux avant/après et le contrôle des imports sont conservés dans
`docs/jungle-hunter-v6/qa/`. Le nouveau test figure dans les déclencheurs et
la commande de `.github/workflows/jungle-hunter-appearance-v5.yml`.
La réussite du contrôle TypeScript distant et du passage complet doit être
lue dans le reçu de CI associé au SHA testé ; elle n’est pas déduite des
tests ciblés. Aucun build Next complet ni parcours de campagne entière
n’est revendiqué par ces tests.

### Preuve visuelle du véritable renderer

Le script `scripts/qa-jh87-projectile-skins-v6.mjs` monte la fonction de dessin,
le compositeur de pixels et les deux PNG réels dans un banc Chromium court.
Le [rapport](jungle-hunter-v6/qa/projectile-browser.json) et la
[capture](jungle-hunter-v6/qa/JH87_V6_banc_projectiles.png) décrivent une scène
technique hors campagne, à zoom d’inspection ×4.

- Skin ocre contre source d’origine : 8 492 pixels de couleur changés.
- Pigment manuel contre skin seul : 7 777 pixels changés.
- Retour sans skin contre référence initiale : aucune différence.
- Matrices, dimensions de source et `globalAlpha` : identiques dans les trois panneaux.
- Alpha des deux sources recolorées : strictement identique à leur source.

Le dessin final transformé produit néanmoins 5 545 différences d’alpha,
avec un écart maximal de 62/255 et 483 différences de couverture. Le contrôle
isolé « image d’origine → copie Canvas non teintée » reproduit exactement cet
écart ; la copie Canvas non teintée et la copie teintée ont le même alpha à
l’écran. Le passage Image/Canvas est ainsi isolé, sans prétendre avoir mesuré
le mécanisme interne d’interpolation de Chromium. La parité du contour à
l’écran reste ouverte et n’est pas assimilée à la conservation de l’alpha natif.

Les découpes de l’arc conservent aussi un vide préexistant entre les deux
parties de la flèche, à l’endroit auparavant masqué par la poignée. Le kit
déclare cette surface cachée `not-visible-in-master`. La nouvelle teinte ne
reconstitue pas ce tronçon : un vrai sprite complet de projectile reste à
produire. La capture rend cette limite visible ; aucun pixel de liaison n’a
été inventé ou étiré pour la cacher.

## État artistique inchangé

Les 13 PNG indépendants couvrent 12 cadrages sur les 17 attendus. La face
possède deux révisions. `F34R`, `B34R`, `B34L`, `PF` et `FPS-OBSERVED`
restent absents. Les maîtres sont des études aplaties : aucun corps propre
enregistré, aucun nouveau calque détachable, aucun masque de matière certifié,
aucune adaptation Super Predator validée.

Une tentative ciblée de correction du dos a été faite : lames sur le bras
droit, ordinateur sur le bras gauche, caster gauche tourné vers l’avant.
Le service d’image a refusé la sortie et n’a livré aucun PNG. Le master
antérieur n’est pas écrasé et son état ne change pas. Le prompt, les références,
leurs empreintes et le résultat sont conservés dans
[art-back-review-v6.md](jungle-hunter-v6/art-back-review-v6.md) et son journal JSON.

Les photos de fabrication de
[Stan Winston Studio](https://www.stanwinstonschool.com/blog/predator-30th-anniversary-behind-the-scenes)
restent prioritaires pour le costume de 1987. Les figurines servent au
contrôle croisé, sans transformer leurs articulations ni leur peinture en
propriétés du personnage de cinéma. L’inspiration fonctionnelle des finitions
est explicitée par
[IllFonic sur le PlayStation Blog](https://blog.playstation.com/2020/06/12/june-free-update-now-live-in-predator-hunting-grounds/).

## Suivi et suite

Le [classeur de suivi V6](jungle-hunter-v6/Jungle_Hunter_Suivi_V6.xlsx) est accompagné
de ses [données sources JSON](jungle-hunter-v6/Jungle_Hunter_Suivi_V6_source.json)
et d’un CSV dans `docs/jungle-hunter-v6/`. Il conserve séparément code testé, publication,
couverture des cadrages, art candidat et validation humaine. Les classeurs
historiques V141/V137 restent des sources ; leurs lignes de fidélité ne sont
pas clôturées par les tests du moteur.

La prochaine tranche artistique reste : corps Classic frontal propre,
masque et matières dessinés sur ce corps exact, construction du caster
cohérente entre vues, puis corps Super et masque adapté. La zone optique
rouge peinte dans le PNG de bouche du canon doit encore être séparée de
la coque avant de certifier la recoloration de cette pièce. La validation
de l’étalon par le joueur précède sa généralisation aux autres personnages.

# SPEE : predlocks fidèles et vivants (23/12/2026)

Demande : « fait les différent predlock en fidélité 1:1 plus mouvement physique des predlock ».

## Une chevelure par référence

Chaque chasseur de la liste a ses propres tresses : implantation, nombre, longueur, épaisseur, grain, bagues, teinte.
Un seul n'en porte pas, comme dans le film (le pilote de 2010).

| Chasseur | Observé sur les images | Reproduit |
|---|---|---|
| Jungle, 1987 | tresses lisses et sombres, longs manchons de bronze | `sleeve` bronze |
| Ville, 1990 | plus fines, plusieurs petites bagues pâles | `ring` pâles |
| Ancien, 1990 et 2004 | grises, extrémités sèches et claires | mèches grises, bouts pâles |
| Novices, 2004 | épaisses, presque nues | peu de bagues |
| Nettoyeur, 2007 | inégales, effilées | `uneven`, `taper` |
| Captif, 2010 | épaisses, luisantes, tubes de laiton | `sleeve` laiton |
| Berserker, 2010 | liens de corde, bouts rouges, piquants rouges derrière la mâchoire | `wrap`, `tips`, `quills` |
| Fauconnier, 2010 | brunes, annelées, tirées en arrière et liées | `tied: nape` |
| Géant, 2018 | courtes, pointues, rugueuses | grain annelé court |
| Plaines, 2022 | très fines, très nombreuses, longues | plus de 200 tresses fines |
| Exilé, 2025 | courtes, sur le dessus seulement | `from: top` |
| Frère, 2025 | plus longues, depuis le dessus | `from: top`, long |
| Père, 2025 | longues, blanc de cendre, petites bagues sombres | blanches, bagues sombres |
| Nord, 2025 | rares, énormes, segmentées | environ vingt tresses, grain annelé |
| Château, 2025 | épaisses, longues, peu nombreuses | épaisseur forte |
| Seigneur, 2025 | fines, nombreuses, longues | densité haute |

Sources : [guide des tresses](https://www.avpcentral.com/yautja-dreadlocks-predator-hair-guide) et fiches illustrées du même site
([1987](https://www.avpcentral.com/jungle-hunter-predator-profile), [1990](https://www.avpcentral.com/city-hunter-predator-profile),
[2007](https://www.avpcentral.com/wolf-predator-yautja-cleaner-profile), [2010](https://www.avpcentral.com/berserker-predator-mr-black-profile),
[2022](https://www.avpcentral.com/feral-predator-a-yautja-profile), [2025](https://www.avpcentral.com/dek-predator-badlands-yautja-profile)) ;
[entretien sur les tresses fines de 2022](https://news.yahoo.com/prey-creature-designer-went-20-164512472.html).
Aucune image consultée n'est ajoutée au dépôt.

**Interprétation, à déclarer comme telle** : aucune source ne donne de nombre, de longueur ni d'épaisseur ; ces valeurs sont lues sur les images.
La raideur, l'amortissement et la prise au vent sont des réglages de jeu.

## Le mouvement

`app/game/spee/yautjaLocks.ts` remplace l'ancien balancement sinusoïdal, identique pour tous.

- Chaque tresse est une chaîne de 8 à 14 points : inertie, gravité, raideur, longueur constante.
- Elle bute sur le crâne, le cou, le dos, le torse et les épaulières, avec frottement. Les rangées du dessus reposent sur celles du dessous.
- En virage elle part à la traîne puis s'enroule ; le corps penché la fait tomber en avant ; à l'arrêt elle se repose. Un changement de lieu la repose aussitôt.
- L'air les retient : autour de la tête, leur vitesse plafonne à 2,6 m/s. Un demi-tour instantané de la caméra ne les dresse donc plus sur le crâne.
- Le vent réel de la planète pousse les tresses du joueur, sauf sous terre et avec les mouvements réduits.
- Elles suivent le camouflage, la vision thermique et les ombres comme le reste du corps.
- Selon la distance : calcul complet jusqu'à 10 m, une image sur deux jusqu'à 32 m, forme rigide au-delà.

Coût mesuré sur le processeur de la machine d'essai, une image, près de la caméra : 0,5 ms pour la chevelure de 1987 (82 tresses), 0,7 ms pour la plus fournie, celle de 2022 (216 tresses), 0,1 ms pour la plus courte.
Il n'y a pas de mesure sur une vraie carte graphique.

## Les trente rivaux de la Fosse

Les corps des trente rivaux de l'arène 2D sont modelés d'après leurs planches (`data/yautjaRivals.json`) : peau, masque, tenue, tresses, quatre bras pour deux d'entre eux,
longue tresse à masse pour Dorr. Ils ne sont pas encore jouables : le lot suivant les met en scène dans l'arène.

## Limites

- Les tresses ne se heurtent pas entre elles : un décalage par rangée en tient lieu.
- Après un choc, une tresse peut rester de l'autre côté d'une épaule.
- Le vent ne touche que le chasseur du joueur.
- Rivaux : leur carrure ne distingue pas les silhouettes féminines des planches (Thaal, Khorr, Suun).

## Preuves

`tests/spee-yautja-locks.test.mjs`, scène `tresses` de `scripts/qa-spee-exo-hunt.mjs`, captures `production/qa/evidence/spee-predlocks-20261223/`
(`banc-*` : banc de modèles ; les autres : prises dans le jeu).

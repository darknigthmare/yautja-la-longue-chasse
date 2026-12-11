# Skinner — présentation des peaux et trophées

## Portée

Cette adaptation est attribuée à **Skinner**, l’individu du crossover
*Predator vs. Spider-Man*. Elle accompagne ses deux variantes jouables,
`spiderman-skinner` et `spiderman-skinner-rat-outfit`. Elle n’établit aucune
coutume commune aux Yautja, aucune récompense nouvelle et aucun rite de clan.
Le [chapitre culturel](culture-yautja/COMICS_ET_PRESTIGE.md#16-predator-vs-spider-man--situer-un-chasseur-conçu-comme-une-exception)
et la [fiche de relecture](culture-yautja/RELECTURE_DES_CREATIONS.md) restent les
références d’attribution et de mise en scène.

Les photographies fournies montrent des **états visuels**. `IMG_5641` présente
une peau de visage portée et manipulée ; `IMG_5644` montre un revêtement de
visage associé au masque ; `IMG_5643` documente des suspensions dans la tanière.
Elles ne donnent pas une suite complète de mouvements. Les poses intermédiaires
de ce changement sont donc une animation originale du jeu, reconstruite sur
le rig existant. Elles ne constituent ni un protocole réel ni une animation
dessinée image par image extraite du comic.

## Choix existants et résultat visible

| État de jeu réel | Présentation Skinner | Autorité conservée |
| --- | --- | --- |
| `flay`, méthode rapide, corps humain au sol | Après la séparation existante, la main présente brièvement le sprite de visage. | Même durée, même méthode et même technique enregistrées dans V77/V281. |
| `flay`, méthode soignée, corps humain au sol | Le regard et la prise restent orientés vers le corps entier. Le résultat préparé utilise le rendu de corps déjà existant. | Aucun sprite de peau entière inventé ni second corps ajouté. |
| `flay`, corps déjà lié à un support réel | Variante de présentation sur support ; la méthode rapide peut présenter le visage dans la main. | Le support et le corps restent ceux de la simulation. |
| `hang`, suspension en cours | Le câble, la traction et le rattachement continuent d’employer la présentation V271 et le corps V270. | Ce changement ne crée pas une seconde opération de suspension. |

Ces variantes sont des mises en scène de **la même action `flay`**. Elles ne
transforment pas l’action rapide en un nouveau prélèvement anatomique limité au
visage : le résultat `flayed` et son reçu conservent leur sens existant.
Le catalogue humain n’ajoute pas `harvest-hide`. Les pièces de personnalisation
« peau de visage » et « peau sur biomask » sont inscrites dans le catalogue
d’apparence par le chantier artistique ; la lecture de cette animation ne les
accorde pas à l’inventaire.

## Raccordement réel

`app/game/systems/skinnerTrophyPresentationV1.ts` adapte la présentation
retournée par `currentHuntFieldWorkV112` dans `HuntCanvas.tsx`.
Le sélecteur vérifie la variante du joueur, l’opération active, la correspondance
entre l’identifiant du corps et l’acteur mort, le profil humain fourni par le
résolveur de sang, ainsi que l’absence d’une revendication étrangère.
Un acteur vivant, inactif, effacé, d’une autre espèce ou d’une identité différente
conserve la présentation précédente. Un acteur réutilisant un contrôleur humain
sans identité biologique humaine n’obtient pas cet habillage.

Les anciens gestes sans méthode/technique enregistrée gardent leur rendu
antérieur. La variante de mouvement dépend de la technique V281 déjà conservée,
et non d’un tirage au dessin ou d’une horloge murale. Un rechargement reconstruit
ainsi la même présentation pour les mêmes données.

Le module ne change aucun contact de coupe, durée ou évènement sonore. Il
déplace seulement l’intention de prise et l’orientation du regard **après** la
limite de séparation existante. Le solveur retient les longueurs des membres et
les deux appuis au sol. Le prop est dessiné dans
`drawHarvestedSkullInHandV270`, sous la main avant réelle et dans la signature
visuelle du corps source. Les chemins de dessin du joueur déjà existants
referment ensuite la main devant l’objet.

Le visage utilise `human-face-mask.png`, chargé par la banque d’images de la
chasse. Son rectangle source mesuré sur l’alpha supérieur à 10 est
`x=81, y=38, largeur=1037, hauteur=1221` dans le PNG de `1199 × 1312` pixels.
Cette métadonnée ne redimensionne ni ne réécrit les pixels du fichier.
Le masque revêtu, `human-face-biomask.png`, appartient à la personnalisation ; il
n’est pas présenté comme un second trophée tenu en main.

Une tête écorchée dédiée d’après `IMG_5642` a été envisagée, mais son image
n’a pas été livrée : l’outil de génération a refusé la demande. Ce complément
est donc **bloqué et non intégré**. Le jeu conserve la tête native V270, ses
règles de retrait et son comportement en gore réduit. Aucun fichier absent,
chargement de PNG ni remplacement optionnel correspondant n’est conservé.

Le groupe de corps suspendus généré en première passe représentait à tort des
Yautja. Il a été exclu du pack ; la reprise avec des corps humains a été refusée
par la génération. Seul `trophy-rack.png`, un support vide avec chaînes et bac,
appartient au décor de la tanière. Ce support ne remplace pas un corps gameplay,
n’accorde aucune prise et ne duplique pas un reçu de suspension.

## Addendum V3 — deux adaptations non graphiques statiques

La [reprise V3](SPIDERMAN_SKINNER_FIDELITE_V3.md) livre deux illustrations
distinctes des demandes exactes refusées :

- [Portrait humain dans l'ombre](../../public/assets/comics/spiderman-skinner/human-obscured-portrait-v1.png) : un adulte dont le visage est occulté par l'ombre, avec le cou relié au buste et à ses vêtements. `IMG_5642` montre encore cette continuité ; ce complément ne transforme pas le personnage en tête détachée.
- [Silhouettes suspendues couvertes](../../public/assets/comics/spiderman-skinner/hanging-shrouded-silhouettes-v1.png) : trois silhouettes humaines entièrement couvertes, avec chaînes et sangles. Cette adaptation originale masque les détails anatomiques de `IMG_5643`.

Ces deux PNG sont catalogués et consultables comme illustrations statiques.
Ils ne sont raccordés à aucun acteur, corps, cinématique ou rendu de trophée,
et ne créent ni collision ni reçu. Le support vide reste utilisé dans la
tanière ; les corps actifs et leurs états appartiennent toujours à la simulation.
Le portrait ne remplace pas la tête V270 ni l'accessoire de visage présenté
par `drawHarvestedSkullInHandV270`.

Les identifiants `human-flayed-head` et `hanging-human-trophies` conservent leur
état de refus et `supplied: false`. Les deux nouvelles images ont leurs propres
identifiants ; leur livraison ne vaut ni résolution de ces refus exacts ni
certification artistique 1:1. Les chaînes de l'illustration suspendue atteignent
le bord supérieur du PNG : une implantation ultérieure doit assurer leur
continuité vers un support, sans prétendre disposer d'une marge transparente
autour de toute l'image.

## Corps et tête Yautja du lot initial — livrés, non raccordés

Le fichier [yautja-flayed-body-head-v2.png](../../public/assets/comics/spiderman-skinner/yautja-flayed-body-head-v2.png)
est présent dans le pack. Il n’est référencé par aucun chargeur ni dessinateur
du runtime. Son PNG RGBA mesure `1536 × 1024` pixels et comporte bien une
transparence exploitable : `1 064 145` pixels ont un alpha nul. Deux objets
principaux sont séparés dans l’image ; leurs rectangles à alpha supérieur à 10
ont été mesurés en lecture seule :

| Objet | x | y | Largeur | Hauteur |
| --- | ---: | ---: | ---: | ---: |
| Corps sans tête, à gauche | 53 | 45 | 863 | 967 |
| Tête détachée, à droite | 1061 | 57 | 424 | 472 |

Ces rectangles sont des métadonnées utilisables pour consulter les deux
accessoires statiques. Ils ne constituent pas une calibration de leur montage
sur le rig. Le corps est debout en pose neutre, garde sa peau dorée, son filet et
son équipement, et est déjà sans tête. La tête écorchée est une vue distincte,
inclinée et dessinée à une autre échelle. Le PNG ne fournit pas un raccord de
cou ni les poses du corps au sol et suspendu.

Le rattachement automatique au rendu générique Yautja a donc été écarté pour
des raisons de cohérence avec l’état de jeu :

- `flay` prépare un corps sans enregistrer le retrait de sa tête. Dessiner ici
  le corps sans tête supprimerait visuellement une partie sans reçu.
- Le catalogue anatomique actuel réserve `harvest-head` et `harvest-skull` aux
  entrées humaines explicitement admises. Le paramètre de rendu `skullRemoved`
  ne donne pas une nouvelle autorisation de prélèvement Yautja.
- Monter la tête inclinée sur ce cou, ou substituer cette peau et cette tenue
  à toutes les identités Yautja, introduirait une pose et une apparence non
  établies par les références.
- Le corps illustré n’est pas une texture de musculature écorchée complète ;
  le nom de fichier ne suffit pas à lui donner cet état anatomique.

Le fichier reste donc **livré comme accessoires statiques, sans utilisation
active**. Le rendu Yautja V270 existant et ses préférences de gore sont conservés.
Aucun pixel n’a été modifié, aucun nouveau dessin n’a été généré et aucune règle
de prélèvement n’a été ajoutée pour faire entrer cette image dans un état
incompatible. Les deux photos de référence sont `IMG_5661` et `IMG_5662` ; les
parties du corps absentes de ces vues avaient été reconstruites lors de la
génération initiale.

## Préférences d’affichage

- **Gore réduit** : le visage anatomique n’est pas chargé par ce chemin. Si
  l’image est déjà en mémoire lors d’un changement de préférence, le dessinateur
  n’y prélève aucun pixel. Il emploie un petit paquet opaque sans traits
  anatomiques. Les pièces explicites amovibles de personnalisation suivent
  séparément le filtre `goreLevel` de leur catalogue.
- **Mouvements réduits** : le balancement décoratif de la présentation est
  supprimé. La pose déterministe et la progression nécessaire de l’action
  demeurent lisibles ; les préférences ne changent pas son admission.
- **Image absente ou rectangle invalide** : le même prop opaque remplace
  l’illustration, sans fabriquer une nouvelle texture anatomique.
- **Interruption** : la disparition de l’opération fait immédiatement
  disparaître le prop. Aucun objet autonome ni temporisateur ne survit à la
  cinématique.

## Vérification et limites

Le test ciblé `tests/skinner-trophy-presentation-v1.test.mjs` exerce le module
et les fonctions de production de `HuntCanvas` dans un bundle temporaire en
mémoire. Il couvre le filtrage des identités, les trois modes, la reconstruction
déterministe, la limite de séparation, les appuis du rig, l’absence de mutation,
les préférences de gore, l’interruption et l’unique reçu de fin de `flay`.
Commande :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/skinner-trophy-presentation-v1.test.mjs
```

Cette vérification de comportement ne constitue pas une validation artistique
humaine. Les photos ne montrent pas les attaches arrière du revêtement, tous
les angles d’un corps entier ni une chronologie complète des gestes. Aucune
fidélité « 1:1 » de ces parties reconstruites n’est affirmée. Le changement
ajoute des courbes et des poses procédurales au rig ; il ne prétend pas livrer
une nouvelle feuille d’animation dessinée.

# SPEE 13 · Bases terrestres du clan

## Construire et entrer

1. Sur Terre, pose la navette sur une plaine sèche. Marche sur une vingtaine de mètres pour laisser de la place aux ailes du bâtiment et au rappel. Ouvre **Équipement** avec **U**.
2. Dans **Terrain**, déploie une balise. À moins de 4 m, transforme-la en avant-poste dans **Fabrication**. Le [guide du matériel](equipement-terrain.md) détaille les prélèvements et ces deux plans.
3. Dans **Installations**, sélectionne le vestibule. Le panneau donne la distance et le cap jusqu’au point d’accès, à 3,54 m au sud du poste. Rejoins-le, construis le vestibule et tourne-toi vers le nord. Passe le sas en marchant. La vue passe automatiquement à la première personne et revient à la vue choisie une fois le champ dégagé.
4. Depuis le vestibule, ouvre **U** et sélectionne une aile sur le plan. L’ordre de construction est libre, sauf pour la forge qui nécessite un générateur. L’atelier courant reste dans le vestibule. La réserve déplace le coffre à l’est.
5. Le sas s’ouvre et se ferme par **Installations**, depuis le vestibule ou face au seuil extérieur. Éloigne-toi du seuil avant de l’actionner. La commande fonctionne même sans énergie.

Chaque pièce occupe un carré de 5 m de côté. Les portes offrent 2,40 m de largeur et environ 2,60 m de hauteur. Le parcours garde le même repère géographique de la marche extérieure jusqu’aux machines. Ces installations mobiles sont une création originale pour le jeu. Leur construction ne donne aucun droit sur un territoire de campagne.

| Pièce | Accès | Fer | Quartz | Carbone | Usage |
| --- | --- | ---: | ---: | ---: | --- |
| Vestibule | Sud | 2 | 1 | 1 | Accès, atelier, commandes du sas et des ailes |
| Réserve | Est, violet | 3 | 0 | 1 | 48 unités au lieu de 24 |
| Générateur | Ouest, bleu | 2 | 2 | 1 | 1 carbone fournit 3 unités d’énergie, maximum 9 |
| Forge | Nord, orange | 3 | 2 | 1 | 1 fer, 1 quartz et 1 énergie donnent une cellule de saut |

Les quatre pièces coûtent **10 fer, 5 quartz et 4 carbone** en plus de l’avant-poste. Avec un paquetage de départ limité à 12 unités, plusieurs livraisons sont possibles. Les matériaux nécessaires sont pris dans le paquetage. Pour alimenter le réseau, entre dans l’aile ouest puis choisis **Alimenter**. Les anneaux éclairés du générateur correspondent au stock d’énergie. Rejoins ensuite la forge au nord. Une réserve de cellules pleine bloque la fabrication sans dépense.

## Replier une installation

Depuis le vestibule, sélectionne l’aile à retirer puis confirme le démontage. Pour la réserve, ramène le stock à 24 unités au maximum. Pour le générateur, démonte la forge et utilise ou dissipe l’énergie restante. Enfin, sors par le sud pour retirer le vestibule depuis l’extérieur. Chaque module récupère une unité de fer. Le coffre doit être vide avant de démonter l’avant-poste lui-même.

## Emprise et collisions

Le plan commun de `fieldHabitat.ts` décrit les murs, ouvertures, cloisons et meubles. Il sert à la fois au rendu 3D, à la marche, à la ligne de vue, au survol et au contrôle des emplacements. La validation teste 25 points par module, vérifie les bâtiments et les voies connus et laisse une marge de 13,2 m entre le centre d’un module et la navette posée. Un dénivelé supérieur à 19 cm par rapport au centre du poste oblige à chercher un terrain plus plat. Les changements de module sont refusés s’ils enferment le chasseur dans une paroi.

La marche vérifie les obstacles tous les 40 cm au maximum, même à vitesse accélérée. Le rappel cherche un point où la coque et le trajet à pied sont dégagés. La navette refuse de se poser sur les installations. Les hauteurs enregistrées du pilotage restent exprimées par rapport au relief. La caméra suit le plancher et le raccord du sas sans modifier les coordonnées sauvegardées.

La structure et les machines sont instanciées dans `FieldObjects.ts` et `fieldArchitecture.ts`. À distance, seuls les volumes extérieurs restent détaillés. Les pièces utilisent des couleurs de circulation et des témoins lumineux. Le sas a deux positions fixes. Les aménagements restent de plain-pied et ne simulent ni pression, ni personnel, ni production hors ligne. Un relief ou un plan externe chargé après la construction peut changer le terrain local. Les coordonnées des installations sont conservées.

## Sauvegarde et transfert

Dans **Équipement → Sauvegarde** au hangar, **Télécharger** exporte une archive JSON de la progression de terrain. Pour la transférer, choisis le fichier, examine le récapitulatif puis confirme le remplacement. L’import remplace le matériel et les bases ensemble. Les états du vol, des missions, de la campagne et des autres modes restent indépendants. Le bouton **Examiner** donne le même aperçu pour le secours local.

- La clé courante est `spee.earth.field-kit.v2`. La clé v1 de SPEE 12 est lue à défaut d’une sauvegarde récente. La migration conserve les objets, contrats, filons, balises et postes sans inventer de modules. Elle laisse la sauvegarde v1 intacte.
- Avant chaque écriture, le jeu conserve l’état précédent sous `spee.earth.field-kit.v2.previous`. Si l’état principal est tronqué, la prochaine ouverture tente ce secours et le signale. Un format futur est préservé et le jeu utilise une session temporaire. Une modification détectée dans un autre onglet interdit le remplacement.
- Les archives de terrain vérifient le format `spee/earth-field-kit`, une somme de contrôle contre les altérations accidentelles, une limite de 180 000 octets au choix du fichier et le schéma interne. Les règles contrôlent notamment les limites de stock, l’unicité des pièces et des sites et les dépendances d’énergie. La somme de contrôle ne garantit pas la provenance du fichier.

## Vérification

Les essais ciblés couvrent la marche à travers le sas, les collisions à vitesse accélérée, les coûts des quatre pièces, l’accès physique aux machines, le démontage, la sauvegarde en intérieur, la reprise des stocks et le rejet d’une archive tronquée.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-{field-kit,field-habitat,planet-flight,planet-recall,insertion,pilot-transition}.test.mjs
```

Le contrôle Chromium isolé a construit les quatre pièces depuis le panneau React, parcouru les ailes dans la simulation, utilisé le coffre, le générateur et la forge et réimporté le fichier téléchargé. Sur la scène de contrôle de 990 × 616 pixels, une base complète, les filons proches et un sol témoin représentent 9 appels de dessin et 28 746 triangles. Cette mesure exclut la planète complète, la faune et le pilote.

Références de conception dans la [colonisation](../spee/SPEE_Colonisation_V47.md), les [intérieurs](../spee/SPEE_Batiments_Interieurs_V55.md), la [cohabitation des sauvegardes](../spee/SPEE_Sauvegardes_Cohabitation_V85.md) et les contrôles QA-006 et QA-008 de la [matrice](../spee/SPEE_Matrice_V11.xlsx).

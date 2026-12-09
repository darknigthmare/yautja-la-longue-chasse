# Références film — synthèse portable de l’audit

## Portée

Ces notes conservent les observations du 7 décembre 2026 qui justifient les décisions de production et les manques maintenus ouverts. Elles s’appuient sur les captures natives consultées, dont seules les URL sont livrées ici. Aucun JPEG du film n’est recopié dans ce dossier. Une absence dans l’échantillon consulté ne prouve pas une absence dans le film entier.

Le bilan courant des fichiers et des scènes est dans [la livraison candidate.9](../../../v0.4.0/docs/DELIVERY_FILM_COMPLETION_20261207C.md). Le [registre de couverture](../../../v0.4.0/docs/SCENE_COVERAGE_CONTINUATION_20261207C.json) conserve 246 concepts historiques. La [seconde passe détaillée](SECOND_PASS_REFERENCES.md) et son [JSON](SECOND_PASS_REFERENCES.json) présentent les observations objet par objet.

## Objets identifiés et corrections

| Objet demandé | Observation de film | Décision |
|---|---|---|
| Corbeaux | [092](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-092.jpg) et [093](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-093.jpg) montrent des oiseaux sombres, tête/cou nus rose-rouge et bec clair crochu. | Vautours/urubus, espèce exacte non certifiée ; poses au sol et en vol séparées. |
| Cochon | [380](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-380.jpg) montre le sanglier couché déjà représenté par `boar`. | Réutilisation du sanglier nocturne. Aucun cochon domestique vivant identifié dans les plans de camp examinés. |
| Corps projetés | [153](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-153.jpg) et [170](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-170.jpg) montrent des guérilleros intacts projetés par une explosion. | Pose de cascadeur/ennemi projeté, pas nouvelle créature volante. |
| Camion générateur | [132](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-132.jpg), [133](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-133.jpg) et [137](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-137.jpg) attestent pickup sur supports, jante/poulie, courroie et pompe à eau. | Variante mécanique du pickup et écoulement séparé ; aucune génératrice électrique inventée. |
| Scorpion | [211](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-211.jpg) montre un petit scorpion jaune-ocre sur la lame. | Scorpion clair, queue fine et pinces étroites. |
| Lanterne | [025](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-025.jpg) montre un globe blanc-vert dans un corps métallique de lanterne, avec bouteille et verre à côté. | Lanterne de pression/camping, pas lampe de banquier ; nom technique ancien conservé. |
| Hélicoptère du camp | [207](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-207.jpg) montre un appareil camouflé, nez à droite, ouverture latérale en feu. | Variante distincte du crash H02 et de l’appareil d’insertion. Queue, rotor et parties masquées reconstitués. |

## Manques qui ne peuvent pas être fermés par une image arbitraire

**`ammo_boxes`.** Les contenants olive de [173](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-173.jpg) sont déjà représentés par `camp-storage-crates-stack`. Leur contenu n’est pas visible. Les rebaptiser « caisses de munitions » inventerait une information.

**`fuel_can`.** La pièce rouge supérieure gauche de [137](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-137.jpg) peut être un panneau intérieur de cabine/porte. L’étude `camp-fuel-jerrycan-red` avait reconstruit un bouchon et une poignée sans preuve. Elle est conservée comme étude désactivée ; le concept reste ouvert.

**`bonfire`.** [536](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-536.jpg) montre un petit allumage/fumée ; [543](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-543.jpg) et [547](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-547.jpg) montrent une torche portée. Les flammes de [556](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-556.jpg) appartiennent à un impact pendant la chasse. Ces plans ne confirment pas le grand feu de préparation distinct de l’inventaire historique.

**`billy_dropped_rifle`.** Billy porte clairement son arme en [471](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-471.jpg). En [476](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-476.jpg), une forme sombre au pied du tronc est vue en thermique. La pose et la couleur exactes de l’arme abandonnée ne sont pas relevables avec confiance dans cet échantillon. Une reconstruction partielle a ensuite été tentée sous `billy-dropped-rifle`. Le générateur a refusé cette sortie : aucun PNG, aucun réessai. Le [reçu du nouveau refus](../../../v0.4.0/art-source/blocked/billy-dropped-rifle.json) et le [triage mis à jour](OPEN_CONCEPTS_TRIAGE_20261207C.md) distinguent cette issue de la simple insuffisance initiale des références.

**`rope_bindings`.** En [093](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-093.jpg) et [095](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-095.jpg), les zones d’attache sont coupées ou masquées. Les lianes portées par Anna dans un autre moment ne prouvent pas ces nœuds. La fourche et le rideau de mousse ont été produits séparément, sans inventer des nœuds particuliers.

**`tripwire_stakes`.** [405](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-405.jpg) montre des fils/lianes fins au sol et des feuilles. Les plans 398–405 examinés ne donnent pas un piquet autonome clairement identifiable. Les pieux finaux visibles en 531 appartiennent au piège déjà couvert par `spike-trap`. Un fil bas procédural ne prouve pas un piquet.

**`spent_cases`.** Les plans de rafale examinés montrent tirs, éclats et bande de cartouches chargées en [302](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-302.jpg). Aucun point lumineux n’a été traité comme preuve d’une douille isolée de forme exacte. **`fallen_gear`** reste également non identifié dans les plans de l’équipe précédente examinés.

## Adaptations et reconstructions déclarées

- `previous-team-hanging-shadow` reprend la disposition générale des trois figures de 093 en silhouettes sombres. Il ne reproduit pas les détails anatomiques du film et ne répond pas à une exigence de copie 1:1 des dépouilles.
- `previous-team-support-branch` utilise la fourche pâle visible à gauche 093, avec parties masquées et extrémités reconstituées. Aucun point d’attache exact n’est certifié.
- `medical-tree-perch` reprend la fourche partiellement visible en [350](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-350.jpg) ; la géométrie complète cachée reste une reconstruction.
- `jungle-canopy` est une frange de feuilles et palmes reconstituée depuis 225/111. Le plan 111 regarde le sol ; aucun relevé d’une cime complète n’est revendiqué.
- `jungle-orb-web` suit la toile humide de [550](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-550.jpg). Certaines limites et attaches sont masquées ; elles sont reconstituées. Aucune araignée n’est ajoutée.

## Blocages et niveau de preuve

Les quatre refus historiques `dutch-improvised-bow`, `hunter-biomask-detached`, `claymore-prop` et `insertion-door-minigun` restent consignés dans `generationBlocks` du registre de couverture. Aucun nouvel essai n’a été effectué dans ce lot.

La conformité technique des PNG, leur présence dans un renderer et une observation de capture ne valent pas validation artistique humaine. Les indicateurs de fidélité 1:1 restent faux. Le scénario peut aider à retrouver une scène, mais ne remplace jamais l’apparence de l’objet réellement filmé.

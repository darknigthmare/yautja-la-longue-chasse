# Personnalisation et arsenal — LOT11

**Date :** 4 décembre 2026. **Base :** `903bd5a2167b42fe30ac7c08e08495d63a7b481b`.
**Branche :** `feat/customisation-arsenal-lot08`.
**Suivi :** [PR 257](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/257), conservée en brouillon.

Le LOT11 ajoute **six vues de corps** à trois études existantes et **un modèle de canon de poignet Assassin** à l’arsenal. Les images retenues sont raccordées au catalogue utilisé par le jeu. Le canon reçoit son montage d’avant-bras, son comportement de tir et ses contrôles de sauvegarde/rendu.

Le travail a été réparti entre trois sous-agents et le responsable du lot : production et raccord des corps, sources et revue visuelle indépendante, intégration des armes, puis vérification commune et publication. L’objectif artistique reste la fidélité aux références ; les ressources portent le statut `generated-unvalidated`, avec `canonicalFidelity: not-certified-1-to-1` et aucune validation artistique humaine déclarée.

## Canon de poignet Assassin

Le modèle `assassin-wrist-cannon-neca` reprend le module détachable montré dans les photographies NECA de l’Assassin. La [fiche officielle](https://store.necaonline.com/products/predator-2018-deluxe-armored-assassin-predator-12-inch-action-figure) confirme la présence du canon de poignet. Les deux photos utilisées et leurs empreintes sont conservées dans le [journal de production](../production/produced-arsenal/lot11-generated-review.json).

Le nouvel équipement appartient à la famille `wrist-cannon`. Il se monte sur l’avant-bras avant, avec le décalage du brassard correspondant à la morphologie. Le brassard existant reste présent. Le point de sortie du projectile est repéré dans le PNG natif et transformé avec les mêmes matrices que le modèle affiché ; la visée ne réutilise donc pas un point arbitraire de l’ancien équipement.

Le jeu applique un tir énergétique par pression. Le réglage initial utilise 40 points de dégâts, 12 points d’énergie et un intervalle de 850 ms. Ces nombres sont des choix d’équilibrage du jeu. L’accès suit la progression existante : 500 points d’honneur et la mission `ice-cryostalker`. La sélection du modèle est conservée par la sauvegarde et le délai de tir survit au changement de slot.

La visée explicite lève seulement le bras concerné. Un tir hors visée présente brièvement le canon pendant 0,18 seconde, puis le bras reprend sa pose. Au repos, le module suit l’avant-bras. L’escalade, l’extraction et les actions incompatibles gardent leurs poses et interdisent ce tir. Les anciens points de sortie main/épaule restent inchangés.

La ressource comprend le canon et son petit support articulé. Le brassard complet de la figurine n’a pas été produit dans ce lot. Les photographies permettent de comparer la silhouette et les matériaux ; la racine de fixation, les volumes cachés et certains détails de surface restent réinterprétés. La [revue indépendante de l’arme](../production/customisation-lot11/arsenal-art-cross-review.json) précise ces limites.

## Nouvelles vues de personnalisation

Les vues sont accessibles dans **Gabarit de référence**, pour la combinaison de morphologie et de corpulence correspondante. Le choix de l’angle sert à l’inspection locale. Les études conservent leurs vêtements et leurs couleurs propres ; elles restent distinctes du corps animé et de l’équipement du chasseur.

| Étude existante | Vues ajoutées au LOT11 | Vues désormais disponibles |
| --- | --- | --- |
| Ancien, gabarit puissant | Profil gauche, profil droit, dos | Face, gauche, droite, dos |
| Chasseresse, gabarit sec | Profil gauche, profil droit | Face, gauche, droite |
| Super Predator, gabarit athlétique | Profil gauche | Face, gauche |

« Profil gauche » désigne le côté anatomique gauche visible, regard vers la gauche de l’image ; le profil droit suit la convention inverse. Les profils ont été générés indépendamment. Le profil gauche de l’Ancien présente une légère obliquité, indiquée dans sa fiche.

Le catalogue passe à **23 PNG répartis dans 9 études**. Il couvre toujours **7 des 17 couples morphologie/corpulence**, dont 6 avec un gabarit de travail. **Trois gabarits de travail possèdent maintenant quatre vues** : Ancien athlétique, Ancien puissant et Jeune sang sec. Le LOT11 ajoute des angles à des études existantes ; il ne crée ni nouvelle anatomie ni nouveau costume canonique. Les références Hunting Grounds nommées conservent leur filtre propre et ne reçoivent pas automatiquement un gabarit générique.

Les fronts conservés ont servi de référence principale pour l’identité, la tenue et les proportions. Les photos NECA et le visuel officiel Valkyrie apportent des repères secondaires. Les détails invisibles dans ces sources, notamment l’arrière des dreadlocks, certains filigranes du masque et le bas du corps de Valkyrie, restent des reconstructions. L’ancienne page NECA Series 2 n’a pas pu être revalidée par l’accès web du lot ; sa photographie archivée et son empreinte ont été conservées.

## Fichiers natifs livrés

Chaque ligne correspond à un PNG réellement obtenu, conservé dans ses octets natifs et raccordé au jeu.

| Ressource | Dimensions natives | Octets | Fichier |
| --- | --- | ---: | --- |
| Assassin, canon de poignet | 1983 × 793 | 981 622 | [PNG](../public/assets/produced-arsenal/assassin-wrist-cannon-neca.png) |
| Ancien puissant, gauche | 1122 × 1402 | 618 091 | [PNG](../public/assets/produced-bodies/elder-powerful-training-profile-left-lot11.png) |
| Ancien puissant, droite | 1121 × 1403 | 623 301 | [PNG](../public/assets/produced-bodies/elder-powerful-training-profile-right-lot11.png) |
| Ancien puissant, dos | 1121 × 1403 | 977 666 | [PNG](../public/assets/produced-bodies/elder-powerful-training-rear-lot11.png) |
| Chasseresse sèche, gauche | 1024 × 1536 | 1 370 011 | [PNG](../public/assets/produced-bodies/huntress-lean-training-profile-left-lot11.png) |
| Chasseresse sèche, droite | 1024 × 1536 | 1 223 249 | [PNG](../public/assets/produced-bodies/huntress-lean-training-profile-right-lot11.png) |
| Super athlétique, gauche | 1024 × 1536 | 1 401 281 | [PNG](../public/assets/produced-bodies/super-balanced-training-profile-left-lot11.png) |

Total nouveau : **7 PNG, 7 195 221 octets**, dont 6 213 599 octets pour les corps et 981 622 pour le canon. Aucun front existant n’a été remplacé. Aucun PNG n’a été recadré, retourné, recoloré ou réencodé par script. Les contrôles portent sur les empreintes, les dimensions, le canal alpha et les limites des pixels visibles.

Les silhouettes sont entières, mais les marges verticales demandées ne sont pas toutes obtenues. Au seuil alpha 8, les profils Chasseresse n’ont que 7 et 9 pixels de marge haute, et le Super 14 pixels. Ces réserves figurent dans les notes du catalogue et dans la [revue des six vues](../production/customisation-lot11/body-art-cross-review.json).

## Arsenal cumulé et conservation des acquis

L’arsenal produit contient **38 équipements : 37 modèles d’armes et 1 lance-filet**, avec **57 PNG natifs**. Parmi ces ressources, 48 sont liées aux visuels ou composants utilisés par le catalogue et 9 restent auxiliaires. Le volume natif cumulé est de 60 935 732 octets.

Les 37 anciennes entrées d’équipement, les 56 anciennes ressources d’arsenal, les 17 anciennes images de corps et les dix choix de modèle par défaut des familles déjà produites sont conservés. Le [contrôle de conservation](../production/customisation-lot11/preservation-audit.json) compare ces données à la base publiée du LOT10. Les vérifications de sauvegarde complètent cette comparaison par les parcours de sélection et de chargement.

## Demandes bloquées et contenu différé

Onze demandes distinctes ont été effectuées avec `image_gen.imagegen` : neuf angles de corps et deux armes. Sept ont fourni une image retenue. Quatre ont été bloquées à la sortie par le contrôle automatique du générateur :

- Super athlétique : profil droit et dos ;
- Chasseresse sèche : dos ;
- pistolet à silex Golden Angel.

Aucun PNG n’a été reçu pour ces quatre demandes, et aucune nouvelle tentative ou reformulation n’a été effectuée. Elles n’ajoutent aucun bouton de vue ni équipement produit sans ressource. Le [bilan des générations](../production/customisation-lot11/generation-summary.json) réunit les résultats réels, tandis que les journaux gardent les prompts exacts, références, identifiants de demande et erreurs reçues.

Le pistolet Golden Angel reste documenté par la [source NECA](https://store.necaonline.com/blogs/toy-fair/toy-fair-2018-day-2-reveals-action-figures-from-aliens-series-13-alien-vs-predator-arcade-more), mais sa conception de tir unique à rechargement lent est différée avec son visuel. Aucun profil de fusil ou autre image ne lui a été substitué.

Les dix couples morphologie/corpulence encore absents restent ceux du LOT10. Les autres candidats d’armes précédemment différés conservent leurs réserves de référence ou de raccordement ; ils ne sont pas comptés comme produits.

## Vérification

**Passe commune finale : 197 tests réussis sur 197, aucun échec, aucun test ignoré.** Les 40 fichiers d’entrée suivis ont conservé leurs empreintes pendant l’exécution et après sa fin. Le premier passage avait révélé l’absence d’un nouvel import dans le contexte isolé d’un ancien test de visée ; l’import réel a été ajouté sans modifier ses assertions. Le premier journal et ses empreintes sont conservés séparément.

La commande commune est enregistrée dans [verification-test-command.json](../production/customisation-lot11/verification-test-command.json), avec son [journal complet](../production/customisation-lot11/verification-tests.log) et les [empreintes des entrées testées](../production/customisation-lot11/verification-tested-inputs.json). Le résultat consolidé est publié dans [verification.json](../production/customisation-lot11/verification.json).

La vérification couvre le nouveau tir depuis le poignet, les matrices DOM/Canvas, les poses, l’énergie, les blocages, les sauvegardes, les anciennes armes et la résolution des études de corps. Les tests spécialisés exécutés par les sous-agents recoupent la passe commune ; leurs nombres ne s’additionnent pas.

Les analyses TypeScript et ESLint portent sur les modules touchés et leurs dépendances résolues. Le contrôle des ressources utilise `python3 scripts/build-produced-arsenal-manifest.py --check` et l’audit des corps écrit dans [body-runtime-coverage.json](../production/customisation-lot11/body-runtime-coverage.json).

Les assertions de rendu comparent les transformations réellement utilisées par le code. Elles ne constituent pas une séance interactive dans le navigateur. Le lanceur Chromium présent sur le système pointe vers un binaire absent (`/usr/lib/chromium/chromium`) et échoue au contrôle de version ; aucune séance locale n’a donc été réalisée. Le build global de production n’est pas requalifié par ce lot. La validation artistique humaine et la fidélité exacte 1:1 restent à établir. La PR demeure le point de revue des contrôles GitHub sur le commit publié.

Le [reçu d’environnement navigateur](../production/customisation-lot11/body-runtime-browser-environment.json) conserve le résultat exact du contrôle, avec zéro interaction, capture, téléchargement ou installation.

## Journaux et prompts

- [Corps Ancien puissant](../production/customisation-lot11/body-generation-elder-powerful.json)
- [Corps Chasseresse sèche](../production/customisation-lot11/body-generation-huntress-lean.json)
- [Corps Super athlétique](../production/customisation-lot11/body-generation-super.json)
- [Armes Assassin et demande Golden Angel](../production/produced-arsenal/lot11-generated-review.json)
- [Couverture et métrique des corps](../production/customisation-lot11/body-runtime-coverage.json)
- [Bilan de génération et empreintes des nouveaux fichiers](../production/customisation-lot11/generation-summary.json)

Les liens vers les photos d’origine, les empreintes des références, les prompts réellement envoyés, l’outil utilisé et les chemins natifs sont conservés dans ces journaux. Les reçus des blobs Git permettent de contrôler que les fichiers publiés reprennent les mêmes octets.

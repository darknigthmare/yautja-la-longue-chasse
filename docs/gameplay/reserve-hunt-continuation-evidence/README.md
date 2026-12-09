# Preuves de reprise — Réserves, secours et commandes

Cette livraison poursuit « Interface de chasse Réserve 1 - Old » depuis
`b0c64bb598737da206af4458fe145f2de8c39362`, tête de l’intégration qui contient
la PR 289. Le commit source de cette tranche est
`84f181ad36cb8d6bc174328aae09c0d75b93a9d9`. Les résultats ci-dessous concernent cette tranche. Les preuves
historiques du projet et les reçus d’admission globaux sont conservés.

La [description du comportement](../reserve-hunt-rescue-controls-v3.md) expose
les règles, les commandes et les limites. Le [relevé de vérification](verification.json)
précise les versions, les périmètres et les références des journaux.

## Résultats distincts

| Vérification | Résultat et portée |
| --- | --- |
| [Suite Réserves et intégrations](node-tests.log) | 254 réussites, aucun échec ni test sauté. |
| [Secours final](rescue-tests.log) | 13 réussites après renforcement du contrôle face à une menace active et déplacement joué du blessé hors du rayon de la navette. Cette suite recoupe la précédente ; ses résultats ne s’y additionnent pas. |
| [Compatibilité](legacy-comparison.json) | 24 scénarios, 8 664 états JSON identiques et 8 632 ticks effectifs, pour les anciens contrats des quatre mondes, canopée comprise. |
| [TypeScript ciblé](typecheck-targeted.log) | 16 entrées Réserves, deux déclarations ambiantes Next réelles, 1 410 sources et aucun diagnostic. |
| ESLint | Sources modifiées, tests et recettes vérifiés avec zéro avertissement autorisé. |
| [Nouvelle recette navigateur](browser-continuation/report.json) | 31 contrôles réussis, aucune exception de page ni ressource demandée manquante. Les empreintes des sources utilisées sont consignées dans le rapport. |
| [Parcours navigateur existant](browser-existing/report.json) | 88 contrôles réussis sur les sources finales : préparation, traversées, ripostes, couverts, branches, plongées et retours. Aucune exception de page ni ressource demandée manquante. |

La grande suite a été exécutée avant les derniers ajustements du test de
non-combat et de la route de la campagne de secours. La suite finale de
13 tests couvre ces ajustements. Les corrections finales du HUD mobile sont
exercées par la recette navigateur de cette livraison.

## Parcours joué dans le navigateur

La première campagne passe réellement par la préparation, l’achat d’un captif
et le lancement. Elle vérifie la confirmation et le saut avec une manette
virtuelle remappée, le changement de contrôleur avec un bouton déjà maintenu,
la pause, la déconnexion et la sauvegarde lors des interruptions. Un refus
de stockage conserve les octets précédents ; la reprise explicite rejoue
exactement la commande refusée.

La seconde campagne déclare ses prérequis avant la première écriture : rang
Elite, 10 000 marques, recrutement de Ka’rhek et équipement netgun/capteur.
Le [journal de la blessure jouée](browser-continuation/played-injury.json)
conserve les 20 commandes suivantes et leur checkpoint : une véritable
tireuse met l’acolyte à terre, puis le chasseur la neutralise et la capture.
Les positions, PV et statuts ne sont pas injectés pendant la partie.

La carte pose un cap sans déplacer le chasseur ni le blessé. Le geste tactile
s’interrompt au relâchement. Le rechargement au milieu du secours restitue le
même état. La stabilisation laisse l’acolyte à 20 PV, qui marche jusqu’à la
navette pendant que la chasse continue. Le chasseur rentre ensuite : le
rapport conserve Ka’rhek blessé, sous la même identité, sans le compter disparu.

Le blessé reste proche de la navette et son trajet visible est court. Les
retraites sur plusieurs secteurs des acolytes, chiens et montures sont
démontrées par les tests de simulation, séparément de ce parcours navigateur.

## Captures brutes

- [Commandes de manette remappées](browser-continuation/01-remapped-gamepad.png).
- [Secours sur mobile, 390 × 844](browser-continuation/02-rescue-mobile.png).
- [Retraite physique de Ka’rhek](browser-continuation/03-physical-retreat.png).
- [Carte tactique pendant la pause](browser-continuation/04-rescue-route-desktop.png).
- [Bilan avec le compagnon blessé](browser-continuation/05-rescue-debrief.png).
- [Combat en profondeur — parcours existant](browser-existing/05-depth-combat.png).
- [Plongée mobile — parcours existant](browser-existing/16-dive-flight-mobile.png).

Ces images n’ont pas été retouchées. L’examen du panneau mobile a conduit à
mesurer son emprise réelle et à déplacer le relevé du groupe en dessous ; la
minicarte s’efface comme lors d’un autre contact. Le contrôle final mesure un
écart de plus de huit pixels entre le panneau et le relevé du groupe, et un
bouton tactile de 44 pixels de haut.

## Limites de qualification

Le navigateur local est Chromium 158.0.8127.0 avec rendu logiciel. Les touches,
les événements tactiles Chromium et une manette standard virtuelle exercent
les vrais composants. Ce résultat ne qualifie ni une manette physique, ni les
performances sur matériel cible, ni le GameClient complet en production.

Deux tentatives précédentes du parcours long se sont terminées par
`Target crashed`, à des étapes différentes. Le [rejeu diagnostique complet](browser-existing.log)
a ensuite réussi, sans augmenter le plafond V8 de 512 MiB ni modifier les
assertions. Il consigne séparément le heap JavaScript et la mémoire native des
processus. La cause des plantages antérieurs n’est pas établie ; cette réussite
ne constitue pas une qualification de stabilité sur matériel cible.

Le TypeScript global local n’a pas abouti : le processus a épuisé sa mémoire
par défaut, puis une tentative plafonnée à 4 096 MiB a été arrêtée. Seule la
vérification ciblée ci-dessus est déclarée réussie. Le contrôle global reste
présent dans le workflow GitHub.

Aucun nouvel art de secours n’est produit ici. Les corps, l’équipement et les
décors sont ceux du projet. Les contrats d’import inter-modes des captifs et
l’habitat interactif des secteurs isométriques et latéraux restent des
chantiers distincts.

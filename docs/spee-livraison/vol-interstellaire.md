# SPEE 13 · Vol interstellaire

Le vaisseau-mère et la navette peuvent quitter le Système solaire depuis l’orbite ou le [vol héliocentrique](voyage-heliocentrique.md). La carte **Galaxie** ouvre les **18 systèmes** et **7 secteurs** du registre du jeu. Le pilote dispose de **92 destinations** dans ces systèmes, dont **13 stations**. Dans les cinq systèmes dépourvus de station, l’arrivée se fait près d’un monde.

## Premier aller-retour en passant par Vigie Boréal

1. Aux commandes du vaisseau-mère, ouvre **Galaxie** avec **Y**. Dans la Couronne d’Oseris, choisis **Système Nivalis** et engage le transit. La navette peut suivre le même parcours.
2. Garde le manche au centre pour cette première arrivée. **V** alterne les vues extérieure et intérieure. Le quai de **Vigie Boréal** apparaît à 1 310 m du vaisseau-mère ou 875 m de la navette. La roue d’habitation tourne autour du moyeu éclairé. Les feux des appareils qui s’écartent passent à l’orange.
3. Vise la station et freine avec **X**. Lorsque **Amarrer** apparaît, appuie sur **E**. Les attaches rapprochent progressivement la coque du quai et l’anneau axial passe au vert.
4. Si la station te demande de relever **Nivalis-K**, accepte la commande avant de quitter le quai avec **E**. Sélectionne Nivalis-K, engage le saut local avec **J**, puis utilise **L** à portée. Reviens à Vigie Boréal avec le sélecteur et **J**, amarre-toi et dépose le rapport. Si tu as déjà exploré ce système, la station peut proposer une autre destination.
5. Quitte le quai avec **E** et utilise **K** pour regagner le Système solaire. Le point de départ local est conservé. Si tu es parti en vol héliocentrique, le retour suit le déplacement du corps de référence pendant ton absence.

Prends le temps de regarder la **Géante Boréal** et ses anneaux, puis **Lune Kite**. Vardos offre un autre repère visuel avec ses deux étoiles. Les étoiles servent à l’éclairage et à l’orientation.

## Agir pendant le trajet

En transit entre systèmes, **J** inverse le trajet en cours. Tu peux modifier l’orientation et décaler la sortie par les commandes de poussée. En saut local, une correction de cap dévie la suite de la trajectoire. Appuie à nouveau sur **J** pour sortir du saut là où tu te trouves. Le coût engagé reste débité. Une cible manquée reste sélectionnée.

En vol libre, utilise **ZQSD** ou **WASD** pour pousser, **Espace** et **C** pour te déplacer verticalement, les flèches ou la souris pour orienter le nez, et les touches de ponctuation `,` et `.` pour le roulis. **B** engage ou coupe l’impulsion. **X** freine relativement au repère local. Tu peux aussi approcher une station à la main. Sélectionne-la pour permettre le changement de repère et ajuste ta vitesse après le passage au repère du quai.

| Manœuvre | Vaisseau-mère | Navette |
|---|---:|---:|
| Transit aller | 6 s, 22 points | 7 s, 28 points |
| Retour solaire | 6 s, 14 points | 7 s, 14 points |
| Impulsion | 4 points/s | 5 points/s |
| Recharge en vol libre ou en freinage | 2,5 points/s | 2,5 points/s |
| Recharge au quai | 10 points/s | 10 points/s |
| Distance maximale de capture depuis le centre | 1 880 m | 1 250 m |
| Vitesse relative maximale de capture | 35 m/s | 35 m/s |

Les sauts à l’intérieur du système ont un coût variable affiché avant départ. La réserve est commune à la sortie et au retour. En cas de manque d’énergie, coupe l’impulsion et laisse la batterie se recharger.

## Registre et simulation

Le [catalogue](../../app/game/spee/starCatalog.ts) reprend les identités, noms, secteurs, types, descriptions et classes stellaires de [galaxyRegistry](../../app/game/galaxyRegistry.ts). La [projection orbitale du jeu](../../app/game/systems/planetaryOrbitV1.ts) fournit les parents des lunes, l’inclinaison axiale et les données de rotation disponibles. Le sens orbital rétrograde de la lune d’Umbra est conservé. Les itinéraires Warp historiques et le statut du clan restent indépendants de ce vol.

Les rayons, masses, axes, excentricités, phases, positions de stations et autres paramètres physiques manquants relèvent du modèle original **spee-orbits-1**. Le calcul utilise les mètres, les kilogrammes et les secondes de jeu. Les positions dessinées de la carte restent schématiques. Les distances physiques entre étoiles de ces systèmes fictifs sont inconnues. Le transit de six ou sept secondes représente un passage de jeu entre repères.

Les orbites elliptiques sont évaluées à l’instant demandé, avec résolution de l’équation de Kepler. Le système binaire de Vardos utilise un barycentre commun. Le modèle hiérarchique laisse de côté les perturbations mutuelles et l’évolution à long terme. Le pilote se déplace dans un repère local en translation. Le [moteur](../../app/game/spee/starflight.ts) contrôle le segment parcouru à chaque pas de vol libre contre les enveloppes des astres et des stations. Les anneaux, fragments de ceintures et anomalies sont visuels.

Le [trafic](../../app/game/spee/starTraffic.ts) reprend les contacts anonymes du registre interstellaire et ajoute deux appareils de service aux systèmes équipés d’un quai. Une patrouille peut voler de concert avec le pilote. Les contacts estiment la distance de passage et se déportent si la route devient dangereuse. La relève quitte la zone pendant l’amarrage. Ces réactions locales ne changent aucune allégeance.

La sauvegarde du vol interstellaire contient le système actif, le repère, les axes, l’énergie, le trajet et les contacts locaux. Les orbites sont recalculées depuis l’heure de jeu. Le [rendu](../../app/game/spee/StarView.ts) dessine les surfaces en unités de rayon puis les installations en mètres autour de l’œil du pilote. L’amarrage se déroule depuis le poste de pilotage. Les destinations de ce catalogue se visitent depuis l’espace.

## Contrôles reproductibles

`node --test tests/spee-starflight.test.mjs` couvre les 18 systèmes à la date initiale. Chaque appareil effectue l’aller-retour depuis le point d’entrée vers chacune des 74 autres destinations, soit **148 allers-retours**. Les contrôles portent aussi sur la fermeture des orbites, le barycentre, la reprise des sauts, l’évitement, les sauvegardes incohérentes et l’amarrage manuel. Les [tests d’intégration](../../tests/spee-frontiers.test.mjs) vérifient les contrats et la restitution du point de départ solaire.

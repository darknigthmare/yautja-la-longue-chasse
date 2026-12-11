# V262 — Acquisition jouable du Canopy

## Parcours du joueur

Le Canopy dispose d’une remise explicite au Garage. Le joueur rejoint le
comptoir des Forges, choisit **Canopy Glider**, effectue la leçon des courants,
puis confirme la remise du planeur. L’exemplaire acquis devient disponible
dans la traversée normale du monde natal, avec les options de vol et de portage
V262. Le catalogue et l’ouverture de la leçon ne donnent aucun véhicule.

La remise vérifie les prérequis suivants :

- Accès adulte aux Forges et rang Blooded reconnu.
- Marque de pilote obtenue avec la formation du Grav-Sled.
- Chasse régionale de la Jungle des Piliers réussie, avec la **Double mandibule
  du Traqueur des Piliers** rapportée.
- Aucune sortie de conduite active, aucune récupération à régler et une place
  disponible au hangar lors de la remise.
- Décollage, au moins deux secondes dans un courant ascendant, puis atterrissage
  sûr et immobilisation du Canopy pendant la leçon.

La leçon et la remise coûtent **0 marque**. Le planeur conserve son état,
sa réserve et sa distance réelle de retour ; la remise n’offre pas de réparation.
Le bouton final est distinct du retour de vol. Une annulation ou un accusé
d’écriture refusé ne sont jamais présentés comme une acquisition confirmée.

## Défaut constaté et preuve existante

Avant ce raccord, le modèle n°15 était classé `quest`, sans achat ni épreuve
dans l’ancienne aire de conduite. Aucune commande du registre ne le remettait.
Le Garage et `createTraversalBaselineV236` demandaient pourtant déjà une ligne
dans `mobilityV1.owned` : le nouveau vol et le portage ne suffisaient donc pas
à rendre l’engin accessible à une campagne qui ne le possédait pas.

La bible conservée dans
`app/game/systems/mobility/catalogue-source/11-20.json` annonce une première
grande chasse de canopée et l’apprentissage des courants. Le champ historique
`homeworld.expeditions` ne contient que les Marches de Cendre et le Désert de
Verre ; aucune fausse entrée `pillar-jungle` n’y est ajoutée.

La preuve réellement exploitable est
`homeworld.regionHuntsV1['pillar-jungle']`. Le parcours de chasse régionale de
`GameClient.tsx` enregistre son résultat avec `recordHomeworldRegionHuntV1`.
Le normaliseur existant contrôle la cohérence du résultat, le nombre de
tentatives, la graine et la date. La remise exige le meilleur résultat
`trophy-taken` et l’identifiant exact
`homeworld-trophy-pillar-jungle-alpha`, défini dans
`app/game/data/homeworldRegionHuntV1.json`.

Ce raccord est une **adaptation de conception originale** de la formulation
« grande chasse » de la bible : l’interface nomme précisément la chasse
régionale et son trophée. Un simple passage dans la région, un rapport de
reconnaissance ou un booléen d’expédition inventé ne suffit pas. Le système de
plongeon arboricole `reserveHuntCanopyV1` n’est pas assimilé à un apprentissage
du planeur.

## Contrat de la leçon

`canopyTrainingV262.ts` retrouve le bord réel
`pillar-jungle-district-4-terrasse-launch-v262`, à la Canopée des vigies,
dans les sites du vol V262.
Il ne conserve pas de coordonnées codées à la main. L’illustration, le terrain,
les collisions et la physique sont les mêmes que dans le monde natal.

Le départ initial du district 1 a été écarté par le contrôle final de largeur :
les ailes auraient touché les arbres. Le choix du district 4 utilise le même
filtre réel à sept sondes que les autres départs. La correction ne déplace ni
le terrain ni les arbres et ne réduit pas l’envergure du planeur.

Le départ fixe utilise les versions terrain 231, exploration 232, routes 237,
mobilité 238, lieux 241 et vol 262. L’exploration 232 reste requise pour activer
réellement les lieux 241 : leurs volumes visibles et leurs collisions restent
présents. Aucun compagnon, convoi, contrat de chasse ou quête n’est installé.

La scène d’école utilise `HomeworldOpenWorldV225` avec une option explicite de
leçon. Elle filtre les commandes **avant leur enregistrement et avant le pas
de simulation**. Seuls la direction, l’inclinaison, le frein et le lancement
sont conservés. Les actions E/F, le portage, les attaques, les choix de dialogue
et les ordres aux compagnons sont exclus ; leurs boutons et indications ne
sont pas affichés. Les entrées en lieu et les sorties vers une autre région
ne peuvent pas faire partie de cette leçon. Les départs normaux gardent leurs
commandes existantes.

La limite est de **10 800 pas, soit 180 secondes de simulation active**. La pause
arrête cette durée. La scène revient au compte rendu à la limite ; l’autorité
refuse également un relevé plus long avant de le rejouer. Les segments doivent
passer `validTravelSegmentsV227` avec le départ fixe, puis le contrôle des seuls
bits autorisés à cette leçon.

Le retour conserve les commandes en mémoire. Il ne soumet ni découverte,
récompense de chasse, position de campagne ou checkpoint de traversée. Le
compte rendu affiche le vol vérifié et propose ensuite :
**Confirmer l’apprentissage et recevoir le Canopy · 0 marque**.

## Autorité, propriété et sauvegarde

La commande `claim-canopy-v262` utilise le writer de mobilité existant et ses
protections de présence au comptoir, propriétaire et révision. Elle transmet
le nom de la leçon, son coût attendu et ses segments d’entrée. Elle ne transmet
aucun état final faisant autorité.

`actMobility` vérifie les prérequis actuels et rejoue les vrais inputs depuis
le départ fixe. La validation demande un décollage, deux secondes de courant,
autant d’atterrissages que de vols, aucun atterrissage dur, un chasseur vivant,
un planeur à au moins 25 % d’état, à l’arrêt sur un sol sûr. Les faits avancés
dans un résumé fourni par un client ne remplacent pas ce calcul.

Une réussite ajoute exactement une ligne `canopy_glider`, acquise par quête,
avec les ressources et la distance calculées. Le reçu facultatif
`canopyTrainingV262` conserve l’identité de la leçon, la preuve de chasse,
la révision de remise, les segments et les valeurs physiques résultantes.
La révision augmente une seule fois ; le rang, l’honneur, le portefeuille,
les trophées et les autres véhicules restent intacts.

Une seconde demande sur l’ancienne révision est refusée. Une seconde demande
sur la révision actuelle est aussi refusée si le Canopy ou son reçu existe.
Les anciens registres sans ce reçu restent lisibles et ne reçoivent rien
automatiquement. Un reçu futur ou incohérent reste protégé par l’inspecteur du
registre. La lecture ordinaire d’une sauvegarde vérifie la structure et les
bornes du reçu ; elle ne rejoue pas trois minutes de physique à chaque lecture.

Le panneau ne reconnaît une remise que sur un accusé accepté, avec le bon
propriétaire, la révision attendue, les mêmes segments et un seul exemplaire.
Après un échec d’écriture, il conserve la commande et son relevé pour la suite
du traitement, sans afficher de réussite ni changer de propriétaire.

## Catalogue et identité artistique

Le statut de production devient `playable-flight-training`. Les chemins de
quête/récompense du panneau d’acquisition indiquent maintenant la chasse,
la leçon et la remise réellement disponibles. Le modèle apparaît aussi dans
le filtre des modèles pilotables du Garage.

`trialEnabled` conserve son sens historique d’**aire de conduite** et reste
désactivé pour ce planeur. Le Canopy n’est pas ajouté à l’ancien circuit du
Grav-Sled. Son identité reste unique, sans achat de châssis supplémentaire,
nouvelle couleur comptée comme modèle, modification d’image ou certification
artistique 1:1. Les champs `artValidated` et `canonValidated` restent faux.

## Vérification

`tests/mobility-canopy-training-v262.test.mjs` exerce les vraies fonctions du
registre, de la physique et du départ normal, sans substitut de gameplay.
Les huit tests couvrent le vol et son replay exact, les preuves de progression,
les refus d’owner/révision/commande, le bornage et les flags, l’unicité,
l’accusé d’écriture, le round trip du registre et l’entretien après acquisition.
Le départ normal issu du planeur gagné active bien `canopyFlightVersion: 262`
et `canopyCarryVersion: 262`.

Les reçus datés sont dans
`production/freeroam-continuation-v262/canopy-acquisition/`. Le passage final
`node-tests-district4-final.tap` contient **8 tests réussis, aucun échec ni test
ignoré**. Le reçu `training-proof-district4-final.json` conserve les 378
empreintes des dépendances du banc et le résultat réellement rejoué depuis
le district 4 :

| Mesure du relevé final | Valeur observée |
| --- | ---: |
| Pas enregistrés, y compris arrêt après le vol | 1 500 |
| Pas en vol | 1 327 |
| Pas dans un courant | 223 |
| Vols / atterrissages doux / atterrissages durs | 1 / 1 / 0 |
| État du Canopy remis | 84,2 % |
| Réserve conservée | 100 % |
| Distance enregistrée | 1 589,265 unités |
| Exemplaires avant / après la commande explicite | 0 / 1 |

Les inputs exacts sont `[[0,0,16384,1],[0,0,0,1499]]` : un pas de lancement,
puis les commandes neutres réelles jusqu’à la fin du relevé. L’arrêt après le
contact au sol est simulé ; aucun état d’atterrissage n’est injecté. Le reçu
reprend l’état et la distance calculés, puis les tests vérifient leur
conservation après sérialisation et dans le départ normal.

Le premier passage `node-tests-initial.tap` avait identifié le prérequis
exploration 232 manquant au seed (7 tests sur 8). Le passage suivant
`node-tests.tap` avait réussi les 8 tests sur le district 1 avant les sept
sondes. Ces journaux et leurs reçus restent conservés ; ils ne sont pas
requalifiés en preuve du départ final.

La transformation syntaxique finale des sept fichiers TS/TSX est consignée
séparément. Les deux essais de lint, à 128 puis 512 Mo de heap Node, se sont
arrêtés par manque de mémoire avec le code 134 : **lint non validé**, sans
diagnostic de code exploitable. Aucun build ou typage complet n’est revendiqué
par ce lot. La recette navigateur de l’intégration reste un contrôle distinct
du rejeu Node et doit être lue dans son propre reçu.

La preuve ciblée de physique et de registre ne constitue pas un parcours
complet de campagne depuis l’enfance, ni une validation artistique 1:1.

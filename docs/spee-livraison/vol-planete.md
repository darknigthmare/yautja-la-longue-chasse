# SPEE · Vol libre autour de la Terre

Le [modèle de vol](../../app/game/spee/planetFlight.ts) partage les coordonnées de la [carte WGS84](geodesie-planete.md) et la [surface du globe](relief-planete.md). Il conserve le même point de référence pendant la montée, le voyage, le vol rasant et la marche. La carte et le [rendu des personnages](coque-planete.md) reçoivent des instantanés de cet état.

## Essayer un voyage

1. Partir de Paris, à 48,86° N et 2,35° E. Le vol commence à 140 km d’altitude avec une vue oblique. Un départ depuis une orbite active reprend son altitude. Les deux conservent la date choisie, même de nuit.
2. Dans le plan de vol, choisir une destination sur un autre continent et lancer le guidage. Choisir **Grand trajet** pour traverser rapidement la planète. La navette freine à l’approche et attend en altitude. Une commande de translation ou d’altitude interrompt le guidage.
3. **Descendre** stabilise la navette à 12 m du sol, ou plus bas si elle y était déjà. **Se poser et débarquer** effectue l’approche finale. On peut aussi lancer cette manœuvre directement depuis l’espace, au-dessus d’une terre dégagée.
4. À pied, s’éloigner puis choisir **Vers la coque**. La flèche indique la direction de la navette. À moins de 13 m de son centre, **Remonter à bord** replace le pilote aux commandes à 3 m du sol.
5. **Monter** vise 408 km au-dessus du niveau marin. Relancer la montée à cette altitude permet d’atteindre 20 000 km. Répéter une commande de montée ou de descente en cours interrompt la manœuvre et freine.

## SPEE 12 · Pilotage manuel et raccord à l’orbite

Le vol libre terrestre propose deux modes. En **Manuel**, pointer le nez vers le haut et pousser fait monter la navette. Tourner sans pousser laisse la navette dériver sur sa trajectoire. En **Stabilisé**, le pilote contrôle séparément sa direction et sa hauteur. Le bouton affiche le mode sélectionné.

| En vol manuel | Effet |
| --- | --- |
| Flèches ou glissement | Orienter le nez en cap et en tangage |
| Z ou W, S | Pousser dans l’axe du nez ou inverser la poussée |
| Q ou A, D | Se décaler à gauche ou à droite |
| Espace, C | Monter ou descendre selon la verticale locale |
| Maj | Renforcer la poussée |
| Touches physiques `Comma` et `Period` | Incliner la navette à gauche ou à droite |
| X | Interrompre le guidage et freiner sur les trois axes |

Le roulis accompagne les virages et les translations latérales. Dans l’air dense, l’inclinaison infléchit la trajectoire. Près du sol, les propulseurs amortissent les derniers mètres de dérive pour faciliter le stationnaire. La gravité est compensée et la traînée dépend d’un profil exponentiel simplifié. Ce modèle de jeu ne simule ni une rentrée balistique ni les limites thermiques d’un véhicule réel.

Depuis le vol spatial, franchir **120 km** au-dessus de la Terre en descendant donne directement les commandes atmosphériques. Pour repartir, cabrer et pousser ou maintenir Espace. Le [raccord](../../app/game/spee/pilotTransition.ts) transporte la position WGS84, le cap, le tangage, le roulis, les trois composantes de vitesse et la vue choisie. En montée manuelle, le calcul s’arrête au franchissement de la limite et laisse au vol spatial le temps restant de l’image. Une descente guidée volontaire reste possible. L’approche rend la main en mode manuel après le freinage.

Les anciens signets v2 dépourvus de mode reprennent en vol stabilisé. Une nouvelle sauvegarde retient aussi le choix du pilote et le roulis. En vol relié au vaisseau-mère, la sortie est enregistrée avec la mission.

### Sur les 29 autres mondes solides

Descendre en navette jusqu’à la zone de vol local puis utiliser **E** au-dessus d’une aire sûre pour se poser. Le plafond de la zone vaut 650 m sur la plupart des mondes, 418 m sur Phobos et 342 m sur Déimos. L’approche de Déimos peut durer plus de cent secondes du fait de sa faible gravité. Sur [la Lune et Mars](survol-lune-mars.md), la navette peut suivre le relief autour de l’astre entier. Les 27 autres mondes conservent une zone de translation locale autour du point d’entrée et le relief procédural des [sites](mondes.md).

Une fois posé, **E** ouvre la rampe et **R** guide le pilote vers chaque dépôt. **E** prélève l’échantillon visé à portée. Rejoindre ensuite la rampe ou demander un rappel avec **H** sur un terrain dégagé. **X** interrompt une pose en cours, freine en vol local ou rend les commandes après la pose. Maintenir **Espace** pour décoller et franchir le plafond. La navette rejoint le vol orbital autour du même astre à sa position de sortie. Le vaisseau-mère conserve sa propre position. Après une pose, le journal reçoit à la sortie le bilan des prélèvements, y compris si le pilote est reparti avant d’avoir terminé.

## SPEE 11 · Balancement du treuil et retour d’urgence

Pour observer le treuil, terminer la marche jusqu’au poste, se tourner vers la navette avec **B** et demander le rappel avec **H**. Lorsque le câble se tend, le masque affiche la longueur déroulée, l’angle par rapport à la verticale, le déport latéral et la tension en newtons. La longueur inclut l’inclinaison du câble. Le déport mesure la distance horizontale entre le crochet et la verticale du chariot. Sur les écrans étroits en paysage, le masque privilégie la longueur, l’angle et la tension.

Le [modèle de suspension](../../app/game/spee/planetWinch.ts) suit les déplacements et les vitesses vers l’est et le sud par pas de 1/120 s au plus. Le crochet de 7,5 kg et la charge totale de 124 kg après accrochage réagissent au vent relatif, aux rafales et au déplacement du chariot. Ce sont des paramètres de jeu. Le retour vers l’axe dépend de la tension et de la longueur verticale. Un amortisseur recentre la charge à l’approche du sol et du sas. Le modèle garde le câble tendu et ne simule ni son élasticité ni sa rupture.

| Signal | Réponse du système |
|---|---|
| Angle supérieur à 12° ou déport supérieur à 1,25 m | Freinage et recentrage de la charge |
| Tension supérieure à 2 400 N | Arrêt du treuil et retour préventif |
| Nouvelle façade ou trajectoire dangereuse | Contrôle du passage avant le déplacement, freinage et retour |
| Orage, rafales ou visibilité hors limites | Refus du départ ou interruption du rappel |

Les valeurs du masque passent à l’orange à l’approche d’une limite. Pendant une urgence, le motif s’affiche aussi si le pilote a retiré le masque. Le treuil maintient sa hauteur pendant 0,48 s pour amortir le balancement, puis inverse la manœuvre à vitesse réduite. Le pilote retrouve le sol avant le repli du câble et le retour de la coque. **X** interrompt également le transfert vers le siège. Le relevé acquis reste disponible.

Le contrôle de collision suit le déplacement du chariot sur 2,19 m vers l’arrière, le câble incliné, l’encombrement du pilote et le sol à l’approche des pieds. Il dépend des reliefs et volumes bâtis disponibles. La végétation décorative, les obstacles mobiles et les fils aériens absents des données peuvent traverser cette représentation.

## SPEE 10 · Rappeler la navette à pied

**H** appelle la navette dans un rayon de 12 km. Depuis le poste de reconnaissance, lancer le relevé avec **O** ou **L**, puis appuyer sur **H** pendant le retour à pied. La navette rejoint l’éclaireur. Le relevé reste à bord jusqu’à l’arrivée à 408 km. Le même rappel est possible après une pose libre avec **E**. Une extraction sans relevé laisse la reconnaissance inachevée.

1. Le pilote attend sur une zone dégagée. Près d’une façade ou sur un terrain instable, **Chercher un repli** examine six distances de 6 à 64 m, dans seize directions par distance. L’éclaireur rejoint à pied le premier emplacement accessible. La coque attend la fin de cette marche avant de décoller. En l’absence de passage, le pilote peut changer de position ou revenir à la rampe avec **R**.
2. La navette quitte son aire, suit une géodésique WGS84 et freine à la verticale du pilote. Le calcul du trajet ajoute 24 m au point le plus haut détecté parmi les toits et le terrain. La coque se stabilise ensuite à 16 m du sol.
3. Le crochet descend de 15,13 m en 3,45 s. L’attache du pilote se situe à 1,51 m au-dessus des pieds, celle de la coque à 64 cm au-dessus des patins. Après 4,1 s de remontée, les pieds se trouvent à 2,35 m sous la coque. L’entrée dans le sas prend encore 1,15 s, puis le transfert vers le siège dure 3,25 s. Le vol reprend au-dessus du point de prise et la montée vers 408 km commence. **Grand trajet** accélère le rappel à ×2.
4. **H**, **X** ou une commande de déplacement interrompent le rappel. La manœuvre se déroule en sens inverse. Si le pilote est déjà suspendu, il retrouve son appui avant l’enroulement du câble. La navette revient sur ses patins au point de départ. Le relevé reste disponible pour un nouvel essai. Après l’installation au siège, **X** interrompt la montée en vol.

Le [guidage du rappel](../../app/game/spee/planetRecall.ts) vérifie les bâtiments dans un rayon de 9 m, les rives à moins de 2 m, les pentes locales au-delà de 22° et le dégagement sous la coque. Le trajet vers un repli est sondé tous les 40 cm au plus. Les obstacles non cartographiés et la végétation décorative échappent à ces contrôles. La recherche suit des segments directs. Elle peut manquer une issue derrière un virage.

La [météo simulée](../../app/game/spee/weather.ts) peut interdire le départ ou déclencher le retour pendant le rappel. Les seuils de jeu sont l’orage, des rafales à partir de 16 m/s ou une visibilité sous 1 200 m. Les conditions sont contrôlées au point de pose, au point de prise et le long de la translation de la navette. L’heure de la partie détermine cette météo.

## SPEE 9 · Insertion et extraction en vol libre

Le pilote de reconnaissance détermine si la coque peut rejoindre le sol et si la sortie mène à un point d’observation accessible à pied. Un relevé local suffit à remplir cette tâche. Les rencontres avec la [faune](ecologie-planete.md) restent facultatives. Aucun mérite de clan ni trophée ne dépend du guidage.

Pour essayer l’opération complète, ouvrir **Terre entière** au Port Hercule. Avec **H**, monter à 408 km puis attendre l’arrêt. Choisir **Grand trajet** avec **F** pour accélérer le temps simulé. Le premier exercice peut également commencer à l’altitude courante.

| Étape | Action et résultat visible |
|---|---|
| Insertion | **O** lance la descente à la verticale. Pendant un guidage vers une autre position, **O** arme la pose à l’arrivée. L’eau, les bâtiments et les mauvais appuis interdisent la pose. |
| Entrée et freinage | Le masque indique l’entrée atmosphérique sous 120 km d’altitude et le freinage sous 12 km de garde au sol. La coque ralentit jusqu’à 12 m du terrain ou conserve la hauteur déjà inférieure. |
| Pose | Le terrain et le dégagement de la rampe sont contrôlés de nouveau. La coque termine l’approche et le pilote rejoint la berge ou la clairière. Un poste de relevé est proposé au-delà de la rampe. |
| Reconnaissance | Marcher vers le poste à l’aide du masque ou appuyer de nouveau sur **O** pour y aller automatiquement. **O** pendant la marche guidée l’interrompt. |
| Relevé | À 5 m ou moins, arrêter la marche guidée. Masque en place, **O** ou **L** enregistre le relevé pour 5 points de réserve et engage le retour. À distance, **L** effectue une lecture ordinaire. |
| Extraction par la rampe | En l’absence de rappel, la navette attend sur place. L’éclaireur retrace ses pas, remonte à bord à moins de 11,5 m de la coque et repart à 408 km. **O** peut interrompre ou relancer le retour à pied. |
| Répétition | À la fin de la montée, le relevé porte les coordonnées, l’altitude et le jour julien de sa lecture. Une nouvelle pression sur **O** prépare une autre reconnaissance. |

**X** interrompt l’opération. Une translation manuelle reprend la main en vol. À pied, cette reprise de contrôle permet de contourner un obstacle, puis **O** relance la marche vers le poste ou le retour avec le relevé. Après une pose classique par **E**, **O** peut aussi rechercher un poste depuis la coque. La marche et le retour guidés d’une opération sont limités à ×2 afin que les derniers mètres restent visibles.

Le [calcul du poste](../../app/game/spee/planetOperation.ts) examine sept directions dans le demi-plan situé derrière le vaisseau, jusqu’à 32 m de la sortie. Il vérifie l’eau, la pente et les bâtiments tous les 40 cm. Le premier trajet complet praticable avec une colonne dégagée et au moins 3 m de recul par rapport à la rive est retenu. Si tous les postes sont étroits, le trajet à pied reste disponible. À défaut, le pilote peut rejoindre le meilleur trajet partiel de plus de 10 m. Sans trajet praticable, la descente automatique s’interrompt avant la sortie. Un détour peut encore nécessiter une reprise manuelle.

Le vol, la sortie et le retour partagent le même état WGS84 et le même rendu. Cette opération concerne le vaisseau en vol libre. La capsule, le saut en harnais et les missions sectorisées restent dans la procédure du hangar. La vitesse verticale est régulée par un modèle de poussée de jeu. L’indicateur d’échauffement combine la vitesse et l’altitude pour piloter des effets visuels et sonores. Il ne prédit aucune température réelle. L’arrivée à 408 km stabilise la coque au-dessus du site.

## Mesures et temps

Les latitudes et longitudes sont en degrés. Le cap s’exprime en radians dans le sens horaire depuis le nord, le tangage est positif vers le ciel. La longitude reste dans l’intervalle [−180°, 180°[. Le cap de sortie de chaque pas géodésique devient le cap du pas suivant. Cette règle assure la continuité de la trajectoire à l’antiméridien et au franchissement des pôles.

L’altitude est mesurée par rapport au niveau moyen de la mer. La hauteur sol est la différence avec la surface sous la navette. En vol, cette hauteur reste entre 3 m et 20 000 km. À pied, elle vaut zéro. Les distances vers une cible ou la coque suivent la surface de l’ellipsoïde.

La vitesse affichée en m/s mesure le déplacement horizontal dans le plan tangent à l’altitude du pilote. Le modèle approxime la distance projetée au sol en divisant la distance parcourue par `1 + altitude / 6 371 000`, en mètres. L’accélération, le freinage et les limites de vitesse décrivent un appareil fictif capable de vol stationnaire. La poussée, la traînée, les contraintes thermiques et la mise en orbite balistique ne sont pas simulées ici.

| Allure | Facteur maximal en vol | Facteur en marche |
|---|---:|---:|
| Temps réel | ×1 | ×1 |
| Croisière, au départ | ×32 | ×1 |
| Transit | ×64 | ×4 |
| Grand trajet | ×512 | ×16 |

Le facteur actif diminue près du sol et à l’approche d’une destination. Au repos, il revient à ×1. Le jour julien avance avec le temps simulé. **Midi local** cherche le prochain passage du Soleil au méridien à plus de 4,6° environ au-dessus de l’horizon. Pendant la nuit polaire, cette commande peut avancer de plusieurs mois. La durée de jeu, les commandes de regard et la batterie suivent le temps de jeu actif.

La réserve du masque va de 0 à 100. La vision thermique consomme 0,65 point par seconde et le camouflage 3 points. Les coûts se cumulent. Couper les deux fonctions recharge 1,6 point par seconde. Retirer le masque ou vider la réserve désactive les deux fonctions.

## Contact au sol et limites

La simulation découpe chaque image en intervalles d’au plus 1/60 s avant accélération. Près du relief, elle sonde aussi la trajectoire entre les positions successives. La hauteur minimale est imposée à chaque sonde. Le [modèle de surface](../../app/game/spee/planetSurface.ts) indique séparément la hauteur et la présence d’eau. Les lacs et cours d’eau peuvent se trouver à plusieurs kilomètres au-dessus de la mer. La hauteur de vol se mesure depuis leur surface. La pose et la marche y sont interdites.

La navette vérifie l’aire de pose au départ de la manœuvre et au contact. Si le pilote change de cap pendant la descente, les appuis sont recalculés. En cas de refus, la navette reste en vol et affiche le motif. Une légère rotation peut suffire à stabiliser les patins, par exemple à 27,51° N et 86,62° E en tournant du nord au nord-est.

Le calcul ajuste un plan aux quatre patins. Dans le repère du vaisseau, les patins se situent à 2,17 m de l’axe, 2,32 m en avant ou 2,82 m en arrière du centre. La **pente** est l’inclinaison du plan en degrés. L’**écart** entre appuis est le dénivelé total entre les patins extrêmes. Le calcul vérifie aussi la distance verticale de chaque patin au plan.

| Motif de refus | Critère de jeu |
|---|---|
| Surface en eau ou rive trop proche | Eau sous le centre ou sur l’un des points sondés |
| Bâtiment sous la coque | Intersection avec un bâtiment dans un rayon de 9 m ou au débouché de la rampe |
| Pente trop forte | Inclinaison du plan supérieure à 8° |
| Appuis instables | Écart supérieur à 80 cm ou défaut de planéité supérieur à 15 cm sous un patin |
| Relief sous la coque | Bosse de plus de 45 cm au centre, sous le nez ou aux extrémités des ailes |
| Rampe impraticable | Écart au plan de plus de 30 cm au bout de la rampe ou pente supérieure à 35° sur la sortie |

En basse altitude, une façade bloque la progression horizontale à la dernière position libre. Le guidage prend de la hauteur avant de franchir le toit. En pilotage manuel, il faut monter ou contourner le bâtiment. La garde minimale en vol atteint 3 m au-dessus des toits détectés. À pied, le pilote contrôle un rayon de 42 cm autour de sa position. L’effet dépend des empreintes et des hauteurs OSM disponibles.

Ces sondes ponctuelles dépendent des côtes et du relief embarqués. Elles ne garantissent pas la précision d’une carte de navigation locale.

Le pilote sort 9 m derrière la navette. La coque immobile bloque un rectangle orienté de 8,8 × 13,6 m. Les pas de marche contrôlent la rive, la coque et la pente dans le sens du déplacement tous les 40 cm au plus, y compris en accéléré. Une pente de plus de 35° bloque le pas en montée comme en descente. La marche à 4,2 m/s et la course à 7,2 m/s ne comportent aucune limite de distance à la navette.

Le retour guidé remonte les changements de direction enregistrés, avec au plus 192 points, rampe comprise. Les anciens virages peuvent être oubliés au cours d’une longue marche sinueuse. Si un raccourci rencontre de l’eau ou la coque, le pilote s’arrête. Contourner l’obstacle à pied avant de relancer le retour. Les collisions du vol libre utilisent les bâtiments chargés autour du pilote.

## Reprise et contrôle

Le signet `spee.earth.free-flight.v2` est indépendant des sauvegardes de mission. Il contient le guidage, les vitesses, la date, l’équipement, le trajet à pied et la position de la navette. Le lecteur vérifie la version, les bornes, la cohérence avec le terrain et les combinaisons de modes. Une donnée invalide ou un navigateur qui refuse le stockage laisse le nouveau départ accessible.

En l’absence de signet v2, le lecteur vérifie le signet `spee.earth.free-flight.v1` avec le relief de SPEE 7. Il recalcule les altitudes sur une copie et la contrôle avec le nouveau relief. Le fichier d’origine reste intact. En vol jusqu’à 500 m du sol, la hauteur sol est conservée. Plus haut, l’altitude au-dessus de la mer est conservée dans la limite d’un dégagement d’au moins 12 m. À pied, le pilote reste sur place si la coque, sa position et ses points de retour restent praticables.

Si une ancienne position à pied, la navette ou un point de retour se trouve désormais dans l’eau, le pilote reprend le vol stationnaire à 12 m au-dessus de ses coordonnées. Une aire de pose devenue instable entraîne la même procédure. Une approche en cours vers un emplacement devenu dangereux est interrompue en conservant au moins 12 m de dégagement. La date, le cap, la destination et la charge du masque sont conservés. Le motif de reprise reste disponible jusqu’à la prochaine commande de déplacement.

Le signet reste en version 2. Il peut aussi mémoriser l’étape de reconnaissance, la position du poste ou le relevé et le retour en cours. Les contrôles rejettent notamment une étape incompatible avec la marche ou un poste hors de portée de la rampe. Si une nouvelle empreinte OSM masque une navette, la reprise place celle-ci au-dessus du toit avec 12 m de garde. Les [dalles HGT temporaires](dem-planete.md) ne sont jamais nécessaires pour rouvrir le signet. Une copie est recalée sur le relief permanent avant chaque sauvegarde, sans toucher à la position jouée. Quand les appuis du terrain permanent sont dangereux, cette copie prévoit une reprise en vol.

Le signet mémorise aussi le déport, la vitesse de balancement, la durée de freinage restante et le motif d’urgence. Les signets SPEE 10 conservent leur position relative dans la manœuvre et démarrent avec une vitesse latérale nulle. Au port, une ancienne position est vérifiée sur l’ancien rivage avant son adaptation aux nouveaux quais.

Le signet retient le point de prise, l’aire de départ, le profil de vol, l’étape du treuillage et le sens de la manœuvre. Si une dalle temporaire disparaît, le calcul conserve l’avancement dans l’étape en cours sur le relief permanent. Pendant le treuillage, la longueur de câble reste donc identique. Un emplacement de prise devenu dangereux interrompt le rappel sans valider l’extraction.

Exécuter le [banc de tests](../../tests/spee-planet-flight.test.mjs) hors ligne depuis la racine du dépôt sous Node.js 24.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-planet-{flight,survey,operation,recall,city,dem-stream}.test.mjs
node --experimental-strip-types --test --test-isolation=none tests/spee-{pilot-transition,remote-flight}.test.mjs
```

Il couvre notamment le midi polaire, les antipodes, le passage de 180°, les appuis dans l’Himalaya, le littoral méditerranéen, la Seine à Paris, les lacs Léman et Titicaca, le demi-tour à pied devant une pente au Chili et la migration d’anciens signets.


Les [essais de pilotage](../../tests/spee-pilot-transition.test.mjs) vérifient les composantes de vitesse, le roulis, la précision au sol et le raccord orbital. Les [essais de vol local](../../tests/spee-remote-flight.test.mjs) parcourent les 29 mondes solides hors Terre et contrôlent aussi les positions polaires, le retour au treuil, les sauvegardes et les rapports d’échantillonnage.

Les [contrôles d’opération](../../tests/spee-planet-operation.test.mjs) reprennent chaque étape après sauvegarde. Ils vérifient également le franchissement de l’antiméridien à pied, la marche au pôle Sud et au bord du Léman, le contrôle du masque, le freinage devant une façade, l’apparition d’un bâtiment pendant l’approche et la perte d’une dalle HGT qui aplanissait une pente impraticable.

Les [contrôles du rappel](../../tests/spee-planet-recall.test.mjs) suivent la navette, l’accrochage et la reprise aux différentes étapes. Ils couvrent l’annulation en suspension et durant le transfert au siège, le passage du chariot, les effets de l’inertie, le freinage sous rafales, la reprise des anciens quais, un orage, un repli devant une façade, un passage sans issue, le survol d’un toit, une dalle HGT manquante, les signets invalides, le pôle Sud et l’antiméridien.

Pour vérifier le jeu autonome, le [scénario Chromium](../../scripts/qa-spee-recall.mjs) lance le vol à Monaco en qualité éco, hors ligne. Il interrompt un premier rappel, effectue le relevé, recommence le treuillage, recharge le même fichier en pleine suspension et contrôle la présence du relevé dans le carnet après l’ascension. Le test utilise les commandes et les indicateurs visibles du jeu.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium SPEE_QA_CAPTURE=work/spee-recall \
  node scripts/qa-spee-recall.mjs out/spee/SPEE.html
```

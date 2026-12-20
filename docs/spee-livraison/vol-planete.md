# SPEE · Vol libre autour de la Terre

Le [modèle de vol](../../app/game/spee/planetFlight.ts) partage les coordonnées de la [carte WGS84](geodesie-planete.md) et la [surface du globe](relief-planete.md). Il conserve le même point de référence pendant la montée, le voyage, le vol rasant et la marche. La carte et le [rendu des personnages](coque-planete.md) reçoivent des instantanés de cet état.

## Essayer un voyage

1. Partir de Paris, à 48,86° N et 2,35° E. Le vol commence à 140 km d’altitude avec une vue oblique. Un départ depuis une orbite active reprend son altitude. Les deux conservent la date choisie, même de nuit.
2. Dans le plan de vol, choisir une destination sur un autre continent et lancer le guidage. Choisir **Grand trajet** pour traverser rapidement la planète. La navette freine à l’approche et attend en altitude. Une commande de translation ou d’altitude interrompt le guidage.
3. **Descendre** stabilise la navette à 12 m du sol, ou plus bas si elle y était déjà. **Se poser et débarquer** effectue l’approche finale. On peut aussi lancer cette manœuvre directement depuis l’espace, au-dessus d’une terre dégagée.
4. À pied, s’éloigner puis choisir **Vers la coque**. La flèche indique la direction de la navette. À moins de 13 m de son centre, **Remonter à bord** replace le pilote aux commandes à 3 m du sol.
5. **Monter** vise 408 km au-dessus du niveau marin. Relancer la montée à cette altitude permet d’atteindre 20 000 km. Répéter une commande de montée ou de descente en cours interrompt la manœuvre et freine.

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
| Extraction | La navette attend sur place. L’éclaireur retrace ses pas, remonte à bord à moins de 11,5 m de la coque et repart à 408 km. **O** peut interrompre ou relancer le retour à pied. |
| Répétition | À la fin de la montée, le relevé porte les coordonnées, l’altitude et le jour julien de sa lecture. Une nouvelle pression sur **O** prépare une autre reconnaissance. |

**X** interrompt l’opération. Une translation manuelle reprend la main en vol. À pied, cette reprise de contrôle permet de contourner un obstacle, puis **O** relance la marche vers le poste ou le retour avec le relevé. Après une pose classique par **E**, **O** peut aussi rechercher un poste depuis la coque. La marche et le retour guidés d’une opération sont limités à ×2 afin que les derniers mètres restent visibles.

Le [calcul du poste](../../app/game/spee/planetOperation.ts) examine sept directions dans le demi-plan situé derrière le vaisseau, jusqu’à 32 m de la sortie. Il vérifie l’eau, la pente et les bâtiments tous les 40 cm. Le premier trajet complet praticable est retenu. À défaut, le pilote peut rejoindre le meilleur trajet partiel de plus de 10 m. Sans trajet praticable, la descente automatique s’interrompt avant la sortie. Un détour peut encore nécessiter une reprise manuelle.

Le vol, la sortie et le retour partagent le même état WGS84 et le même rendu. Cette opération concerne le vaisseau en vol libre. La capsule, le saut en harnais, le treuil et les missions sectorisées restent dans la procédure du hangar. La vitesse verticale est régulée par un modèle de poussée de jeu. L’indicateur d’échauffement combine la vitesse et l’altitude pour piloter des effets visuels et sonores. Il ne prédit aucune température réelle. L’arrivée à 408 km stabilise la coque au-dessus du site.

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

Le retour guidé remonte les changements de direction enregistrés, avec au plus 192 points, rampe comprise. Les anciens virages peuvent être oubliés au cours d’une longue marche sinueuse. Si un raccourci rencontre de l’eau ou la coque, le pilote s’arrête. Contourner l’obstacle à pied avant de relancer le retour. Les collisions avec les bâtiments relèvent des missions locales.

## Reprise et contrôle

Le signet `spee.earth.free-flight.v2` est indépendant des sauvegardes de mission. Il contient le guidage, les vitesses, la date, l’équipement, le trajet à pied et la position de la navette. Le lecteur vérifie la version, les bornes, la cohérence avec le terrain et les combinaisons de modes. Une donnée invalide ou un navigateur qui refuse le stockage laisse le nouveau départ accessible.

En l’absence de signet v2, le lecteur vérifie le signet `spee.earth.free-flight.v1` avec le relief de SPEE 7. Il recalcule les altitudes sur une copie et la contrôle avec le nouveau relief. Le fichier d’origine reste intact. En vol jusqu’à 500 m du sol, la hauteur sol est conservée. Plus haut, l’altitude au-dessus de la mer est conservée dans la limite d’un dégagement d’au moins 12 m. À pied, le pilote reste sur place si la coque, sa position et ses points de retour restent praticables.

Si une ancienne position à pied, la navette ou un point de retour se trouve désormais dans l’eau, le pilote reprend le vol stationnaire à 12 m au-dessus de ses coordonnées. Une aire de pose devenue instable entraîne la même procédure. Une approche en cours vers un emplacement devenu dangereux est interrompue en conservant au moins 12 m de dégagement. La date, le cap, la destination et la charge du masque sont conservés. Le motif de reprise reste disponible jusqu’à la prochaine commande de déplacement.

Le signet reste en version 2. Il peut aussi mémoriser l’étape de reconnaissance, la position du poste ou le relevé et le retour en cours. Les contrôles rejettent notamment une étape incompatible avec la marche ou un poste hors de portée de la rampe. Si une nouvelle empreinte OSM masque une navette, la reprise place celle-ci au-dessus du toit avec 12 m de garde. Les [dalles HGT temporaires](dem-planete.md) ne sont jamais nécessaires pour rouvrir le signet. Une copie est recalée sur le relief permanent avant chaque sauvegarde, sans toucher à la position jouée. Quand les appuis du terrain permanent sont dangereux, cette copie prévoit une reprise en vol.

Exécuter le [banc de tests](../../tests/spee-planet-flight.test.mjs) hors ligne depuis la racine du dépôt sous Node.js 24.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-planet-{flight,survey,operation,city,dem-stream}.test.mjs
```

Il couvre notamment le midi polaire, les antipodes, le passage de 180°, les appuis dans l’Himalaya, le littoral méditerranéen, la Seine à Paris, les lacs Léman et Titicaca, le demi-tour à pied devant une pente au Chili et la migration d’anciens signets.


Les [contrôles d’opération](../../tests/spee-planet-operation.test.mjs) reprennent chaque étape après sauvegarde. Ils vérifient également le franchissement de l’antiméridien à pied, la marche au pôle Sud et au bord du Léman, le contrôle du masque, le freinage devant une façade, l’apparition d’un bâtiment pendant l’approche et la perte d’une dalle HGT qui aplanissait une pente impraticable.

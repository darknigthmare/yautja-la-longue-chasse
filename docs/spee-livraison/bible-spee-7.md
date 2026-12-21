# SPEE 7 · Terre entière

Depuis la rampe, la coque paraît immense. Quelques pas suffisent pour la faire disparaître derrière une crête. Si tu retires le masque à cet instant, il te reste le soleil, le relief et le souvenir de ton chemin.

Le premier exercice de ce chapitre consiste à retrouver ton vaisseau. Choisis toi-même ton point de départ sur la Terre. Le jeu garde sa position pendant que tu t’éloignes.

## Prendre le cap · Une seule Terre

Ouvre **Terre entière** sur la carte terrestre. Tu commences à la verticale du point sélectionné, à 140 km d’altitude. Si tu viens d’une orbite terrestre active, l’appareil en reprend l’altitude. Un signet existant te laisse choisir entre le dernier vol et ce nouveau départ.

Appuie sur **P**. Le [plan de vol](geodesie-planete.md) montre la direction de ta coque en vert et la cible en ambre. Touche la carte ou saisis deux coordonnées. Le plan accepte les virgules et les nombres signés. Les six repères sont des raccourcis. Le reste du globe est accessible de la même façon.

Pour reproduire le vol de contrôle, pars de **Monaco · Port Hercule**. Sélectionne **Sahara** puis lance le guidage. La distance initiale est d’environ **2 164 km** au cap **174°**. Appuie deux fois sur **F** depuis l’allure de départ pour passer en Grand trajet. Le temps simulé s’accélère dans les hautes couches. Le compteur à droite montre le facteur réellement appliqué.

Le cap change en chemin. Regarde autour de toi sans couper le guidage. Une commande de translation te rend la main. **R** relance la route mémorisée, **X** interrompt la manœuvre. Au-dessus du point choisi, la coque ralentit et attend ton ordre.

## Lire la Terre · Cinq coupes de terrain

Suis l’itinéraire du doigt ou déplace le curseur au clavier. Sur **Japon → Polynésie**, observe le passage du bord droit au bord gauche. Sur **Groenland → Sibérie**, le cap franchit le pôle Nord. Essaie enfin **Alpes → Himalaya**. Le dernier point est proche de l’Everest. Compare l’altitude lue au sommet réel pour comprendre la portée de la grille.

Pour examiner un autre lieu, ouvre aussi **SPEE-Carte.html** dans le dossier du jeu autonome. Touche un point ou utilise les flèches. Compare les deux couches, puis reporte les coordonnées dans le plan de vol. La carte d’inspection contient 1 036 800 échantillons espacés d’un quart de degré.

La distance suit la surface WGS84. La vitesse indiquée en vol est celle du véhicule à son altitude. Un kilomètre au sol garde sa longueur. La densité du maillage évolue avec la distance à la caméra.

| Couche | Ce que tu peux en déduire |
|---|---|
| [Globe WGS84](geodesie-planete.md) | La forme de la planète, la direction et la distance entre deux points. Le rayon équatorial mesure 6 378 137 m. |
| [NOAA ETOPO5](relief-planete.md) | L’ordre de grandeur des altitudes et des profondeurs. La grille de 4 320 × 2 161 valeurs est espacée de 5 minutes d’arc. Certaines régions reposent sur des mesures beaucoup plus espacées. |
| [Rivages et couleurs](surface-planete.md) | Les grandes côtes et une estimation de l’aspect du sol. Le jeu emploie les polygones d’eau de six secteurs portuaires OSM. Les petites îles et les eaux intérieures restent incomplètes. |
| [Maillage autour du pilote](sol-planete.md) | La forme jouable du terrain. Le pas descend à 50 cm sous les pieds. Une pierre, une touffe d’herbe ou une ondulation locale peuvent être entièrement simulées. |
| [Ciel et lumière](rendu-planete.md) | L’éclairage dépend du lieu et de la date. La texture de jour provient de mai 2004 et la carte lumineuse de nuit de 2012. Les nuages évoluent dans le jeu. |

## Descendre · De la haute atmosphère à la rampe

**N** demande une descente jusqu’à 12 m de garde au sol. Si la coque vole déjà plus bas, elle y reste. **V** donne la vue du poste de pilotage. Observe le train se déployer et la barre d’assiette réagir. À proximité du sol, l’allure ralentit pour laisser le temps d’observer la pente. **J** avance la date jusqu’au prochain midi local suffisamment éclairé. Pendant la nuit polaire, cela peut représenter plusieurs mois.

**E** engage la pose et le débarquement. La vérification prend en compte le centre, le nez, les deux extrémités d’aile et la sortie de la rampe. Un seul point sur l’eau peut suffire à empêcher la manœuvre. Une rive lointaine paraît souvent plus large qu’elle ne l’est. Déplace la coque vers l’intérieur des terres et vérifie à nouveau.

La [coque](coque-planete.md) reste orientée dans le sens de la pose. En vue extérieure, laisse le pilote achever sa sortie. Tu reprends le contrôle à 9 m derrière le centre du vaisseau. Le premier mouvement interrompt l’animation. La vue subjective évite la caméra de suivi.

## Le masque · Choisir ce qu’on observe

La reconnaissance reprend l’éclaireur Yautja, sa tenue, son vaisseau et ses instruments déjà présents dans le projet. Le jeu te donne un endroit à examiner. La décision de poursuivre vient de ce que tu y vois. Une anomalie thermique seule ne suffit pas à identifier une piste.

| Geste | Conséquence en vol planétaire |
|---|---|
| **M** · Retirer le masque | La visée, les coordonnées, le cap, la charge et la direction de la coque disparaissent. Les deux fonctions actives s’éteignent. Les commandes de jeu restent accessibles. |
| **T** · Comparer les signatures | La vue thermique simulée coûte 0,65 point de charge par seconde active. Une zone claire peut provenir du terrain ou de l’appareil. |
| **G** · Activer le camouflage | La silhouette se fond partiellement dans la scène. Le dispositif coûte 3 points par seconde. Le contour reste visible et la vision thermique peut encore montrer une signature. |
| **T et G** · Combiner les deux | Une réserve pleine dure environ 27 secondes. À zéro, les deux fonctions se coupent. Une seconde sans appareil actif rend 1,6 point. |
| **I** · Garder une image | La scène se fige. Cadre au doigt ou avec les flèches. **V** change la vue et **E** exporte une image PNG portant les coordonnées dans son nom. La grille de cadrage reste à l’écran. **I** ou **Échap** reprend le vol ou la marche. |

Les valeurs d’énergie servent à régler le jeu. La thermique et le camouflage sont des effets visuels. Une photo du vol libre ne valide ni une proie, ni un rang de clan. Sur Verdant, il faut encore rapprocher les [empreintes et l’observation directe](troupeau.md) puis rentrer avec un rapport.

## Retrouver la coque · Reprendre le voyage

Essaie de marcher trente secondes sans masque, en changeant deux fois de direction. Remets-le et compare la direction de la coque à ton estimation. **R** suit les changements de direction enregistrés. La mémoire conserve jusqu’à 192 points. Une rive ou la coque peut interrompre ce retour. Fais le détour à pied puis relance le guidage. À moins de 13 m du centre, **E** te ramène à bord.

**H** lance la montée vers 408 km. Après stabilisation, un second **H** vise 20 000 km. Le [modèle de vol](vol-planete.md) suppose un appareil capable de stationner et de freiner au-dessus d’une cible. Il simplifie les forces, la rentrée et la mise en orbite.

La pause et les changements de commande enregistrent un signet local. Pendant le déplacement, le jeu renouvelle aussi le signet toutes les cinq secondes de jeu actif. Une reprise à pied replace la coque au même endroit. **Remplacer le vol par ce départ** remplace ce signet unique. Les exports de mission et les parties de campagne ont leur propre stockage.

## Partir en mission · Du survol au rapport

Survole une terre et sélectionne **Préparer une mission ici** quand l’option est disponible. L’atlas reçoit les coordonnées et propose les procédures d’insertion autorisées. Le transfert demande une sortie qui peut encore changer de destination. Une mission déjà engagée sur le terrain conserve son objectif. Pour retrouver les bâtiments, les croisements et le treuil du [Larvotto](bible-spee-6.md), sélectionne sa mission nommée dans l’atlas.

Le vol libre et la mission locale se rejoignent aujourd’hui par ces coordonnées. Une nouvelle mission lancée depuis le survol reprend la famille de terrain, l’altitude et le relief mondial hors des secteurs disposant de relevés plus précis. À 24,3° N et 9,5° E, le désert reste un désert. Le chargement de la mission prépare une bande de pose et un couloir de marche. Les bâtiments, les arbres et les obstacles relèvent du secteur local. Les coordonnées sont arrondies au cent-millième de degré. Un ancien point GPS ouvert directement depuis l’atlas conserve son ancien terrain pour que son pilote puisse retrouver ses appuis. Le vaisseau, la capsule et le harnais suivent alors les procédures de mission. Rapporte les observations à la borne du hangar.

Pour changer d’astre, retourne à l’atlas et ouvre **Système solaire**. Le catalogue conserve 35 corps, 30 mondes accessibles au sol et 90 sites nommés. La Terre et les autres mondes gardent leur historique. Le Hunter Speeder reste accessible dans les Marais Luminescents du jeu principal.

## Avancement de la bible · M0 à M9

| Jalon | Déjà jouable ou vérifié | Prochaine preuve attendue |
|---|---|---|
| M0 · Sources | Grille mondiale, côtes, couleurs, dates et licences documentées | Associer une date et une précision à chaque niveau de détail supplémentaire. |
| M1 · Sauvegarde | Reprise indépendante en vol et à pied avec la position de la coque | Transférer le signet entre navigateurs, puis migrer un pilote lorsque le relief change. |
| M2 · Géodésie | Tours complets à l’équateur et par les pôles, passages de la ligne de date | Vérifier les altitudes dans les mêmes références verticales sur les raccords. |
| M3 · Terrain | Une Terre continue en vol et à pied, du globe aux anneaux de proximité | Affiner la terre et les eaux intérieures à toutes les longitudes avec un budget mémoire borné. |
| M4 · Coque | Poste de pilotage, train, rampe, maintien de la pose et retour en altitude | Refuser une pente excessive et garder chaque patin en contact pendant le chargement du relief fin. |
| M5 · Corps | Sortie, marche, course, camouflage et vues interne et externe | Placer les deux pieds indépendamment sur les pentes et tester la rampe en dévers. |
| M6 · Déplacement | Route mondiale, pilotage manuel et retour guidé à pied | Conserver la même trajectoire à travers les changements de données et de densité de voirie. |
| M7 · Reconnaissance | Masque, réserve, observation thermique et photo exportable | Retrouver un point observé depuis le cockpit en se fiant au terrain, puis rapporter une preuve datée. |
| M8 · Qualification | Tests hors connexion sur navigateur avec rendu logiciel, bureau et format mobile | Chronométrer sur GPU physique les pires images de descente, les chargements et la consommation mémoire. |
| M9 · Population | Vingt herbivores sur Verdant et deux pistes individuelles | Introduire des populations cohérentes avec leur habitat et conserver leurs traces après une absence. |

## Prochain chapitre · Revenir sur ses traces

**Critère de réussite proposé.** Choisis un point terrestre quelconque, repère un relief depuis le siège, pose la coque, marche jusqu’au repère, puis fais venir le porteur. À chaque étape, le masque doit pouvoir dire d’où vient une observation et quand elle a été faite. Un obstacle doit pouvoir invalider la verticale du treuil jusqu’au dernier contrôle.

La priorité de production est un fond mondial plus fin, avec hydrographie et relief à plusieurs résolutions, puis un raccord commun aux missions. Les tuiles proches pourront se charger selon la trajectoire, mais le fond mondial restera utilisable hors réseau. Un chargement tardif ne devra ni déplacer les pieds ni faire passer la rampe sous le sol. Les clés de tuiles à six faces ont leurs tests. Le rendu actuel utilise encore les couronnes locales.

Pour accepter ce chapitre, rejouer la même sortie sur une crête, une rive, une île coupée par le méridien de 180° et un terrain polaire. Renouveler l’essai après reprise de partie, puis avec les données fines indisponibles. Consigner le déplacement des appuis, le temps d’attente et la raison précise de chaque extraction refusée.

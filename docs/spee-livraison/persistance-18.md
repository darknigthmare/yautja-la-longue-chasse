# SPEE 18 · Réseaux souterrains et retour de la végétation

## Percer une troisième issue

Commence par [relier deux galeries](persistance-17.md). Entre sous la voûte, puis place-toi au milieu d’un tronçon droit de sept mètres, entre les arceaux ambrés. Tourne-toi vers le mur gauche ou droit. La flèche cyan au sol marque l’embranchement après le percement. Suis-la pour rejoindre une rampe qui débouche à la surface. Tu peux reprendre le même itinéraire en sens inverse.

| Geste à pied | Corps solide du système solaire hors Terre | Monde interstellaire |
| --- | --- | --- |
| Ouvrir ou prolonger une galerie droite | **J** | **B** |
| Au fond, viser vers le haut pour relier deux fronts | **J** | **B** |
| Dans une galerie reliée, viser un mur libre pour percer une issue | **J**, 7 unités de charge | **B** |
| Viser le raccord cyan pour faire tomber la voûte | **L**, 4 unités | **Retour arrière** |
| Dégager les gravats à moins de 5 m | **N**, 3 unités | **G** |

Chaque tronçon droit des deux galeries peut recevoir une issue par côté. Le couloir latéral et sa rampe mesurent ensemble **19 m** depuis la paroi. Le relevé du réseau indique le nombre d’accès et la distance à la sortie accessible la plus proche le long du passage. Les ouvertures latérales participent aux contrôles de collision, aux zones de pose et à l’exclusion de la végétation.

Un réseau peut former plusieurs carrefours sur les deux galeries reliées. Les branches débouchent en surface. Elles ne peuvent pas encore rejoindre une troisième galerie existante ou créer une boucle souterraine. Le [forage libre](volumes.md) reste réservé aux fronts indépendants. La Terre reste protégée.

## Condamner le raccord

Vise le passage aux arceaux cyan depuis son axe, à environ quatre mètres de l’endroit à condamner. Le jeu choisit la position disponible la plus proche de ce point parmi le quart, la moitié et les trois quarts du raccord. L’indicateur de l’exoplanète affiche le numéro du secteur ciblé. Recule si le point est trop près.

Une croix orange apparaît sur les deux faces des gravats. Le relief bloque le passage et le calcul des sorties écarte les issues désormais inaccessibles. Chaque moitié conserve son entrée principale. Un seul effondrement est autorisé à la fois sur un même raccord. Tu peux revenir par la surface et déblayer depuis la galerie opposée.

Le fichier de sauvegarde conserve les numéros signés des branches et la position de l’éboulement vue depuis chaque accès. Le chargement vérifie que les deux positions désignent le même obstacle. Les parties antérieures restent lisibles. Un réseau occupe deux emplacements principaux, plus un par branche, dans la limite de **16 accès** pour le registre solaire et de **16 accès** pour le registre interstellaire.

## Revenir dans une région exploitée

Sur une exoplanète, ouvre **Faune** puis **Milieux proches**. Un forage de surface ou une nouvelle issue endommage un pâturage. Durant la phase pionnière, le couvert reste plus bas et les jeunes frondes prennent des reflets jaunes. La phase de reprise suit la décrue du stress. La matière organique et la fertilité du biome accélèrent le retour du couvert. La repousse végétale laisse les excavations ouvertes.

Le jeu conserve les individus dans huit régions proches et douze archives compactes. Au-delà, le journal passe de 64 à **128 régions**. Il garde en priorité les terrains exploités. Les pertes, prédations et transferts de faune peuvent aussi y laisser une trace. À capacité égale, une entrée naturelle cède sa place avant une entrée avec forage.

Le journal mémorise les pâturages, l’avancement de la reprise, les effectifs des herbivores et des prédateurs et le temps de simulation écoulé. Au retour, le sol progresse par pas de quatre secondes, dans la limite de 150 pas par région. Le nombre d’animaux régénérés dépend des effectifs conservés, de la durée d’absence et de la nourriture disponible. Une région vidée ne retrouve donc pas immédiatement toute sa faune. Après éviction des archives vivantes, les identités individuelles ne sont plus garanties. La fermeture du jeu suspend l’évolution.

## Vérifications et mesures

| Parcours | Résultat |
| --- | --- |
| Mars et Europe, Chromium WebGL hors ligne | Aller-retour par la branche latérale, éboulement, export et reprise face aux gravats, déblaiement puis traversée |
| Nivalis | Passage à trois accès, reprise sous la nouvelle voûte et déblaiement depuis le côté opposé |
| Raccord polaire à seize accès | 4 maillages et 16 découpes, 5 063 040 octets de positions, normales et couleurs. Le 17ᵉ accès est refusé |
| 140 étapes géographiques | 8 régions proches, 12 archives et 128 sols. Le journal des sols occupe 43 328 octets dans le profil mesuré |
| Export du même profil | 176 079 octets avant ajout des chantiers, puis **197 716 sur 524 288 octets**, soit **37,7 %** |
| Région épuisée | Comparaison au retour immédiat, après 120 s et après 600 s. La récupération à 120 s reste identique entre deux cadences de simulation |

L’export chargé contient 128 forages et 16 galeries interstellaires, 112 fosses et 16 galeries solaires. Il s’agit du poids UTF-8 d’une partie de test. Les autres inventaires, les volumes forés et les populations peuvent changer ce résultat. Les attributs géométriques excluent les textures, le pilote et les autres ressources graphiques. Cette mesure ne donne pas la consommation totale de la carte graphique.

Pour reproduire les contrôles depuis la racine du dépôt, adapte le chemin du navigateur si nécessaire.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-biosphere.test.mjs tests/spee-exo-galeries.test.mjs tests/spee-solar-excavation.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --experimental-strip-types --test tests/spee-solar-excavation-view.test.mjs
```

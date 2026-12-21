# Verdant · Mémoire du troupeau

## Retrouver les animaux

Sur Verdant, descends à pied par la rampe et choisis **N · Pistes croisées** avant de lire les trois traces du parcours classique. **Flanc clair** porte une large bande crème. **Dos rayé** porte trois rayures. Seuls ces deux brouteurs laissent les marques que le masque permet d’examiner. Les étapes de lecture et d’observation restent celles de [Pistes croisées](faune.md).

Tourne-toi vers la droite en sortant de la rampe. Un premier groupe pâture à l’ouest de l’aire de pose. Les petits herbivores ont des oreilles dressées et des taches claires sur les flancs. Observe leur démarche, puis approche discrètement. Si l’un te repère, ses voisins peuvent détaler à leur tour. Deux autres groupes occupent la lisière à l’est de l’affût et le sous-bois au sud de la clairière.

Dans **Échap → Verdant · Mémoire du troupeau**, les compteurs indiquent les sorties déposées, les observations confirmées et les départs en fuite. Plusieurs animaux peuvent réagir à une seule approche. Les fuites de la sortie courante s’ajoutent dès que les animaux réagissent. Les visites et les observations sont comptées au dépôt du rapport.

## Ce qui reste à la sortie suivante

Les dix-huit herbivores des lisières conservent leur identité, leur position, le sens de leur marche, la distance parcourue, leur réaction en cours et leurs fuites passées. Un individu déjà surpris détecte le joueur découvert un peu plus tôt. Une alerte directe dure jusqu’à trois secondes après la disparition du stimulus. Les proches peuvent relayer le mouvement une seule fois.

Les deux sujets suivis gardent chacun leur bilan d’observations et de fuites. Leur premier passage près de la rampe se répète à chaque départ pour conserver la lecture initiale. Après le tronc, un animal déjà effarouché peut fuir jusqu’à deux mètres plus tôt. Une nouvelle sortie commence avec une liste de preuves vide.

Un déplacement de l’aire d’atterrissage peut occuper un ancien pâturage. Le jeu cherche alors un appui libre à proximité, en vérifiant la coque, la capsule, le terrain et l’espacement entre animaux. Une archive de la version 5 garde sa paire d’origine, ses preuves et ses déplacements. Les dix-huit autres individus apparaissent dans leur pâturage initial. La mémoire est isolée par sauvegarde et le dépôt répété du même rapport ne double pas les compteurs.

## Simulation locale

| Population | Comportement | Actualisation |
|---|---|---|
| 2 brouteurs suivis | Marche, esquive, dépôts, observation et fuite | 60 décisions par seconde pendant la reconnaissance à pied |
| 3 groupes de 6 en simulation détaillée | Perception, alerte proche, pâturage collectif, fuites et évitement local | 20 décisions par seconde dès l’entrée à moins de 20 m |
| Membres éloignés de ces mêmes groupes | Déplacements et interactions simplifiés hors champ | 4 décisions par seconde à partir de 25 m |

Entre 20 et 25 m, chaque animal garde son niveau de détail précédent. Les positions et les contacts avec le terrain sont actualisés à 60 Hz. Les deux sujets suivis demeurent en simulation détaillée, même hors de vue. Les compteurs décrivent cette charge de simulation. Le déplacement des groupes et l’usure des marques s’arrêtent en pause et à l’embarquement.

Les dix-huit silhouettes supplémentaires sont rendues en deux appels de dessin au maximum. Le détail distant est recalculé à 15 Hz. Le passage entre les deux représentations conserve le même animal, sans double affichage. Ces observations ne donnent aucun trophée ou crédit de campagne.

## Vérification hors ligne

`node tests/spee-herd.test.mjs` exécute neuf contrôles, dont la reprise en fuite, les seuils de détail, la migration d’une archive, la validation des identités, le retour sur une aire occupée et la libération des ressources graphiques.

`SPEE_HERD_SOAK=1 node tests/spee-herd.test.mjs` étend le parcours mobile à 30 minutes simulées. Sur l’environnement Node partagé, les 108 000 appels à `stepWildlife` ont pris **0,067 ms en médiane et 0,225 ms au 95e centile** par pas. Le bloc de mémoire archivé à la fin de cet essai occupait 3 202 octets en JSON. Le chronométrage couvre la simulation des vingt animaux et des traces. Il exclut le rendu, l’interface et la sauvegarde.

Quatre vues Chromium hors ligne à 720 × 405 ont servi à vérifier la silhouette des groupes, les taches du pelage et la transition visuelle. Les performances sur téléphone physique restent à mesurer. La simulation reste limitée aux pâturages de Verdant. Le suivi statistique d’autres régions, la migration entre îles, la reproduction et le rattrapage hors ligne restent ouverts dans le [chapitre population et écosystèmes](../spee/SPEE_Population_Ecosystemes.md).

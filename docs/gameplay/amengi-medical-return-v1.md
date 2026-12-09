# Amengi : continuité médicale du chasseur vivant

## Raccord du 9 décembre 2026

Les parcours Amengi utilisent le dossier `prostheticsV1` des autres chasses,
de la Maison des soins et de l’infirmerie du vaisseau. Au départ d’une mission
du présent, le mode de récupération et le facteur de déplacement sont figés
depuis le dossier du propriétaire. La gêne reste plafonnée par le système
médical existant ; le mode assisté conserve une vitesse normale.

Le bilan Amengi et sa conséquence médicale passent par une seule écriture
durable. Le compteur de rencontre correspond au nombre réel de tentatives de
cette mission Amengi. Le module désert utilisé comme terrain hôte ne reçoit
pas une fausse tentative de campagne ordinaire.

Une défaite accompagnée d’un Second souffle réellement déclaré par le rapport
natif peut produire un traumatisme sérieux du tronc. Les attaques Amengi de ce
lot ne fournissent aucune preuve anatomique identifiée : ce raccord n’ajoute
donc pas d’amputation. Un rapport qui tente d’introduire une telle preuve est
refusé. La règle de traumatisme et l’équilibrage sont des adaptations du jeu.

Un résultat déjà confirmé ne peut pas acquérir une blessure au deuxième envoi.
Le propriétaire, la sortie, le terrain hôte, le rapport et l’usage du Second
souffle restent liés au même reçu. Les anciens reçus sans cette information
conservent leur histoire et ne créent aucune blessure rétrospective.

## Souvenirs ancestraux

Le corps emprunté dans un souvenir n’est pas celui du joueur actuel. Ces
séquences utilisent la récupération assistée et désactivent la production de
traumatismes persistants. Leur résultat conserve les blessures, implants,
équipements et préférences médicales du chasseur vivant.

## Retour et soins

Le journal affiche l’avis médical existant après la confirmation du retour
d’une mission du présent. Une écriture refusée garde la sortie en attente ;
elle n’annonce ni rapport acquis, ni soin réalisé. Le joueur rejoint ensuite
physiquement la Maison des soins ou l’infirmerie selon les règles de proximité
déjà en place. Ce raccord ne facture aucun soin, n’applique aucune sanction
d’honneur et ne transforme pas le personnage en Bad Blood.

La capture en attente, les opérations de vie, le mentorat et la prédation
utilisent les mêmes protections de départ et de sauvegarde. Un récit Amengi
ne doit pas remplacer une activité qui attend encore sa confirmation.

## Vérification et limites

Les six tests de `tests/amengi-player-medical-v1.test.mjs` vérifient les modules
natifs : bilan atomique, refus de rapports étrangers, compteurs de tentatives,
vitesse bornée, conservation du dossier dans les souvenirs et compatibilité
des anciens reçus. Ils passent sur le raccord local initial. Les tests de
`tests/amengi-game-client-v1.test.mjs` couvrent séparément les callbacks réels
et les refus de sauvegarde ; leur qualification après consolidation figure
dans les rapports d’intégration.

Ces contrôles ne constituent pas une traversée navigateur complète des vingt
missions, ni une validation artistique des sprites de prothèses. La preuve
du trajet joué blessure → retour → poste médical conserve sa source et son
compte rendu propres.

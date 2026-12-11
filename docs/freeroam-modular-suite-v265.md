# Personnages modulaires — continuation V265

11 décembre 2026 · suite de V264 · PR en brouillon #318.

Cette suite raccorde les deux fixations hautes du tentacule Clan Leader,
fiabilise la préparation et le guidage du portage Canopy, et rend les services
Forge/Hauler accessibles depuis leurs fiches avec une disponibilité explicite.
Elle conserve les images existantes et leurs limites de validation artistique.

**Suite livrée :** [V266](freeroam-modular-suite-v266.md) attribue et corrige les
fragments parasites du Young relevés ci-dessous, contrôle le tracé avec le
Canopy porté et ajoute le service groupé de réparation/recharge à la Forge.
Les résultats V265 de cette page restent ceux de leur recette historique.

## Base de reprise

Le lot part du commit local V264 `f3f7a7cf7d554cc02b07d36b3c4dc004b64c0cf3`,
dont l’arbre `3bcdde18c375bf698df2488b0bd461adb07d880b` est identique à la
publication GitHub `63dd376a02a784eefd58dfce7c7b18b4c092b4e9`.
La branche de destination reste `fix/modular-characters-recovery-v258-20261210`.
La fusion et le déploiement ne font pas partie de cette recette.

## Clan Leader — quatre choix exclusifs pour le même équipement

Le Catalogue de l’Atelier des pièces ajoute les références de fixation hautes
à gauche et à droite du plastron. Le même tentacule possède donc quatre montages
exclusifs : poignet gauche historique, poignet droit V264 et deux fixations
hautes V265. Choisir un montage retire les trois autres sélections de ce même
objet ; les références d’autres équipements ne sont pas supprimées.

La [présentation officielle NECA](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-deluxe-clan-leader)
confirme les fixations aux poignets et aux épaules. Les photos primaires 2 et 6,
conservées avec leurs URL et empreintes, montrent que les fixations hautes
s’implantent dans le col du plastron. Le nouveau raccord suit donc le torse
retargeté, avec un emplacement propre à chaque côté. Le mouvement du bras et la
visée d’un canon voisin ne déplacent pas artificiellement cette embase.

Le mannequin, la chasse et la traversée utilisent la même adaptation. La passe
montée conserve la visibilité propre au côté sélectionné. Le rangement dorsal
ne dessine pas un second tentacule. Le master, les sept pièces, leurs dimensions
et leur échelle restent inchangés ; si une pièce manque, le rendu utilise le
master entier au lieu d’une chaîne incomplète.

Le choix V265 est explicitement enregistré. Une ancienne référence consultée
seule n’active pas une nouvelle fixation au rechargement. L’apparence n’accorde
aucune arme, aucun droit d’acquisition ni place d’emport.

**Limite artistique :** les logements circulaires du plastron NECA n’existent
pas dans le kit. Ce lot livre une adaptation de placement 2D du connecteur
existant ; il n’invente ni logement, ni face cachée. Les sources restent
`generated-unvalidated` et `not-certified-1-to-1`.

Le catalogue courant conserve 408 références et 236 entrées de modèles.
Les raccords d’arsenal passent de 70 à 72, et les références sans art raccordé
de 222 à 220. Les deux raccords représentent les fixations d’un même objet. Le
[suivi du montage Clan Leader V265](clan-leader-shoulder-mount-v265.md) décrit
les sockets, les sources et les contrôles de profondeur.
Les compteurs de références incluent aussi des effets, teintes et absences ;
ils ne constituent pas un nombre de nouveaux modèles physiques.

## Canopy — préparer le dos avant le départ

L’ancien contrôle bloquait le portage dès qu’une référence dorsale était
mémorisée, même quand aucun équipement ne lui était raccordé. Le cas Jungle
Hunter `dos-necajungle-jungle-hunter-backpack-amovible` reproduit ce faux refus.

Le nouveau contrôle distingue les sources actives des références conservées.
Un sac Feral raccordé, un module dorsal effectivement choisi, un paquetage V180
explicite, un fourreau avec son épée ou une arme rangée au dos restent bloquants.
Les composants d’un même ensemble sont dédupliqués. Un échec temporaire de
chargement d’image ne libère jamais une place occupée.

Dans le Garage, sélectionner le Canopy affiche le résultat avant le départ,
avec les noms des équipements à retirer. Les références mémorisées sont
conservées dans l’apparence. Le départ en harnais reste possible quand le dos
est occupé ; le portage à pied est alors annoncé indisponible.

### Sauvegarde et compatibilité

Les nouveaux départs du Garage enregistrent `canopyEquipmentVersionV265: 265`
et le résultat du contrôle dans le booléen de portage déjà existant. Le vol
reste V264, le portage V262. La politique de préparation ne devient pas une
nouvelle version de physique et n’ajoute aucun champ à l’état simulé.

Un départ ancien sans ce marqueur conserve son contrôle historique. Une reprise
utilise le booléen enregistré, sans consulter de nouveau le catalogue pendant
le rejeu. La comparaison avec la campagne utilise la même politique que celle
du départ ; un changement d’équipement qui modifie l’occupation du dos empêche
l’application d’un relevé devenu incompatible. Une teinte ou référence sans
effet physique n’invalide pas inutilement une sortie.

### Point de prise et passages

Le bouton « Rejoindre le point de portage » mémorise une destination de prise
explicite. À l’arrivée, le guidage nomme le véritable bouton de portage ou son
motif de refus. Il ne propose plus la touche E, réservée aux interactions du
monde. Cette destination survit à la pause et au rechargement ; elle est effacée
quand le Canopy quitte le sol à la fin de la prise.

Le cache de navigation se renouvelle à la prise et à la pose pour les départs
V265. Un message explique que les passages piétons peuvent rester trop étroits
pour le paquet, et qu’il faut le poser dehors avant de franchir un seuil.
Le planificateur reste indicatif : aucune nouvelle profondeur ou garantie de
passage n’est déduite d’une image. Les collisions conservatrices V262, leur
balayage et leur refus des entrées d’instance restent inchangés.

Le parcours de régression complet enregistre réellement les commandes : prise,
marche extérieure, refus au seuil de la capitale, pose, entrée, déplacement
intérieur, sortie et reprise. Ses 1 387 ticks et 485 segments couvrent
1 002,35 unités de marche extérieure et 288,03 unités à l’intérieur.
Les deux seules transitions d’espace sont les interactions normales d’entrée
et de sortie. Le rejeu exact retrouve l’état obtenu ; un seul appareil est
possédé à chaque instant contrôlé.

Le détail et les reçus du contrôle dorsal sont dans
[Canopy — équipement et passages V265](canopy-carry-equipment-v265.md).

## Forge et Grand Trophy Hauler — disponibilité réelle

Chaque fiche donne maintenant accès directement au poste déjà jouable :

| Modèle | Fonction accessible | Parcours restant à produire |
| --- | --- | --- |
| Forge mobile | Réparation, recharge et modules sur un châssis déjà possédé, avec prix natif confirmé. | Restauration de l’atelier ancestral, remise de la Forge et emploi mobile avec ses artisans. |
| Grand Trophy Hauler | Inspection gratuite des chaînes et ancrages à vide. | Service Colossus, chargement, transport, extraction et équipes en déplacement. |

Ces fiches remplacent la promesse générique d’une acquisition immédiatement
possible. Les nouveaux accès réutilisent les gardes du Garage, dont la relecture
d’un checkpoint apparu après l’affichage. Ils ne créent aucun objet, trophée,
preuve de Colossus, propriété ou transaction automatique.

Le [suivi des utilitaires V265](freeroam-utility-availability-v265.md) détaille
les contrôles de paiement unique, de reprise du comptoir et d’inspection sans
écriture de campagne.

## Validation consolidée

Le [résumé machine final](../production/freeroam-continuation-v265/verification/summary.json)
relie les reçus, les empreintes des sources et les limites du périmètre.

| Contrôle | Résultat final |
| --- | --- |
| Tests distincts | **145 réussis** : 56 Canopy/checkpoints/navigation, 86 arsenal et 3 gardes utilitaires. |
| TypeScript strict | **1 716 fichiers transitifs**, dont les 20 fichiers de production modifiés ou ajoutés ; aucun diagnostic. |
| ESLint | **38 fichiers**, zéro erreur et zéro avertissement. |
| Canopy, interface réelle | Cinq contrôles : référence conservée, bonne commande au point de prise, reprise dans un navigateur neuf, prise et pose avec indications adaptées. |
| Garage et utilitaires | Sept contrôles : cinq parcours utilitaires et deux préflights Canopy sur sauvegarde normalisée. |
| Atelier Clan Leader | 18 confirmations/rechargements et 96 vues sur huit anatomies ; seize captures relues. |
| Captures finalement retenues | **25** : seize Clan Leader, sept Garage/utilitaires, deux Canopy. |

La passe assemblée a d’abord produit 143 succès et deux échecs dans le nouveau
banc de refus des utilitaires. Le banc attendait à tort un registre de
remplacement lors d’un refus. Le contrat natif renvoie `state: null`, avec le
solde intact ; la campagne d’entrée reste inchangée. Après correction de cette
seule assertion, les trois tests de ce fichier passent. Le bilan conserve les
142 autres résultats et compte les trois reprises une seule fois. Le reçu
initial échoué et les sources avant/après restent archivés.

Le premier contrôle des types a aussi identifié un adaptateur de stockage de
recette incomplet. Ses membres `length`, `key` et `clear` ont été ajoutés avec
le même préfixe isolé ; les trois méthodes utilisées par les services et le
reste de la scène de recette restent identiques. Le contrôle TypeScript final
passe sur le graphe complet concerné. Aucune règle de sauvegarde du produit
n’est assouplie par ces corrections de recette.

La [réconciliation des sources](../production/freeroam-continuation-v265/verification/source-reconciliation.json)
relit 2 627 empreintes dans les trois graphes de recette et vérifie les 25 JPEG.
Les cinq scénarios utilitaires terminés dans une première tentative échouée
restent explicitement attribués à ce préfixe réussi. Les modifications
ultérieures de texte et de l’adaptateur de recette ont leurs preuves précises ;
les deux préflights sont rejoués séparément. Le suivi ne transforme pas la
tentative combinée d’origine en une exécution intégralement réussie.

La relecture des vues d’escalade Young relève de petites marques ocre isolées
près de l’avant-bras levé dans les deux présentations. Leur origine n’est pas
établie par ces captures ; cette observation reste ouverte dans le reçu visuel.
Aucun défaut bloquant du montage du tentacule n’a été observé. Les raccords ne
valent pas validation artistique de l’ensemble du corps.

## Travaux encore ouverts

- Logements d’armure et vues manquantes nécessaires à une reconstitution complète du Clan Leader.
- Vue latérale articulée City Hunter, anatomie propre Assassin et autres références sans source fidèle raccordée.
- Vue arrière et profondeur mesurée du Canopy, passages étroits, atterrissage sur branche, feuillage et armes en vol.
- Acquisition et mobilité des utilitaires ; propriété d’une prise Colossus, chargement et extraction.
- Analyse des petites marques isolées près du bras du Young en escalade.
- Validation artistique humaine des illustrations et des assemblages.

Les recettes de ce lot ne constituent ni un test exhaustif de la campagne,
ni un benchmark global, ni une validation artistique humaine 1:1.

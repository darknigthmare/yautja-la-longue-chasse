# Capture Jaw — proposition de gameplay véhicule

**Proposition de conception de La Longue Chasse, non implémentée et non testée en jeu.** L’objet visuel est le module frontal du Blade Fighter. Les valeurs ci-dessous sont des réglages de départ pour le jeu ; elles ne décrivent ni la mécanique réelle du jouet ni des performances officielles. Le kit visuel actuellement livré représente l’état fermé et quatre surfaces séparées. L’ouverture nécessitera un montage et une revue d’animation supplémentaires.

## Rôle et conditions d’accès

La mâchoire crée une courte fenêtre de contrôle frontal : annoncer l’ouverture, engager une cible, la retenir brièvement, puis la libérer ou la projeter. Elle récompense l’alignement et expose la proue pendant l’engagement. Une seule cible peut être détenue par module ; une cible ne peut appartenir qu’à un système de capture à la fois.

L’utilisation exige un Blade Fighter visible, piloté et autorisé dans une scène de combat véhicule, un socket frontal valide, une collision active et un module en état. K-93 et Viper sont des compatibilités envisagées, pas des montages interchangeables établis par les références. Aucun équipement en main n’est proposé.

La longueur du véhicule dans la simulation est notée **LV**. C’est une unité de réglage relative au châssis futur, indépendante des pixels du maître et des pouces du jouet. L’adaptateur de scène devra fixer sa conversion. Toutes les durées emploient le temps de simulation ; pause, menus et onglet suspendu ne les font pas avancer.

## Commandes proposées

| Action abstraite | Effet | Protection contre l’erreur |
| --- | --- | --- |
| Déployer / ranger | Ouvre les mâchoires, ou les referme à vide | Indisponible pendant l’engagement ; une cible tenue exige libération ou rejet |
| Maintenir l’engagement | Charge l’assaut après ouverture | Pas de déclenchement automatique à pleine charge |
| Relâcher l’engagement | Lance l’assaut si la charge minimale est atteinte | Relâcher trop tôt annule, avec les coûts déjà consommés |
| Libérer | Dépose la cible devant le véhicule | Toujours disponible, même sans énergie |
| Rejeter | Projette la cible dans un corridor frontal valide | Coût et destination vérifiés avant engagement ; sinon reste en maintien |

Les touches et boutons sont remappables. Un mode bascule remplace le maintien de charge. La libération possède une commande distincte, immédiatement accessible au clavier, à la manette et sur écran tactile. La commande de rejet ne dépend pas d’un double appui rapide.

## Cycle d’action

| État | Durée / condition | Sortie et comportement |
| --- | --- | --- |
| Rangé | Jusqu’à déploiement | Pas de volume offensif ni de capture passive par simple collision |
| Ouverture | 0,35 s | Coût 6 énergie ; signal sonore et contour visible ; aucun dégât |
| Prêt | 10 s maximum à vide | Coût 1 énergie/s ; charge possible si ressources suffisantes, sinon rangement automatique |
| Charge | 0,45 s minimum, 1,20 s maximum | 8 énergie à l’entrée et 10 énergie/s ; cône frontal annoncé ; arrêt automatique de charge à 1,20 s sans tir |
| Engagement | Jusqu’à 0,50 s | 14 énergie au départ ; déplacement maximal de 0,65 LV, direction peu corrigeable ; contact vérifié par balayage de collision |
| Fermeture | 0,22 s | Revalide cible et espace libre ; 18 dégâts une seule fois si elle est encore valide ; échoue si elle a esquivé |
| Maintien | 3,00 s normal, 1,20 s élite | 8 énergie/s ; véhicule à 25 % de sa vitesse et 35 % de son braquage ; pas de dégâts périodiques automatiques |
| Rejet | 0,30 s | 8 énergie ; trajectoire annoncée de 0,50 LV maximum ; 12 dégâts au rejet, une seule collision supplémentaire plafonnée à 8 |
| Libération | 0,25 s | Aucun coût ; place la cible sur une position autorisée, libère sa propriété et démarre la récupération |
| Récupération | Selon issue | Volume offensif désactivé ; puis état prêt ou rangé selon la commande et les ressources |
| Désactivé | Châssis détruit, module hors service ou raccordement invalide | Libération déterministe ; aucune cible conservée dans un état orphelin |

À pleine charge, la mise en attente maximale est de 0,40 s, puis annulation automatique. L’énergie déjà dépensée reste consommée ; aucun coût d’engagement n’est prélevé si l’assaut ne commence pas. Un obstacle rencontré termine l’assaut : aucun passage à travers un mur, aucune nouvelle tentative sur chaque trame et aucun transfert à une autre cible après un contact résolu.

## Cible et collision

Le corridor de sélection part du socket frontal : longueur 0,48 LV, largeur 0,36 LV, demi-angle de visée 22,5°. Ces valeurs servent à la proposition de collision, pas à l’échelle du dessin. La cible doit être vivante, ennemie, marquée capturable, libre d’un autre propriétaire de contrôle, dans la zone accessible et sur un plan de collision compatible. Une différence de hauteur logique supérieure à 0,15 LV ou une vitesse relative supérieure à 0,80 LV/s interdit la capture.

Le premier contact valide dans le temps du balayage est prioritaire. À temps égal, départager par distance puis identifiant stable. Une réservation à la fermeture empêche deux mâchoires de s’emparer simultanément du même acteur ; la validation finale a lieu après les 0,22 s. Un obstacle entre les mâchoires ou une sortie du corridor invalide le contact. Le test utilise des volumes dédiés, jamais le rectangle alpha ou un trou de sprite comme règle de collision.

Le maintien désactive le boost, le camouflage et les tirs offensifs du véhicule hôte. Il conserve les dégâts reçus, la visibilité de la cible et son interface de résistance. Si la cible meurt sous une autre attaque, un événement unique annule immédiatement la capture et conserve le résultat de combat déjà calculé ; aucun second trophée ni second événement de mort n’est créé.

## Ressources, récupération et limites fortes

| Paramètre | Valeur proposée |
| --- | --- |
| Capacité du condensateur du module | 100 énergie |
| Régénération | 6 énergie/s, après 2 s sans action, uniquement rangé ou en récupération |
| Chaleur d’un engagement | +28 |
| Chaleur du maintien | +6/s |
| Chaleur d’un rejet | +10 |
| Seuil interdisant une nouvelle charge | 85/100 |
| Surchauffe et libération forcée | 100/100 |
| Refroidissement | 15/s en rangement/récupération, après 0,50 s |
| Reprise après surchauffe | Au plus 60/100, récupération terminée |
| Annulation avant engagement | 1,00 s de récupération |
| Assaut manqué | 2,40 s |
| Libération normale ou fin de maintien | 3,50 s |
| Rejet réussi | 5,00 s |
| Évasion, interruption de capture ou refus de boss | 6,00 s |
| Immunité à une nouvelle capture après sortie | 8 s normale, 12 s élite |

Les coûts sont déduits à l’entrée de leur état ou proportionnellement au temps écoulé ; aucun coût n’est appliqué deux fois en cas de reprise de trame. L’énergie ne devient jamais négative. À zéro, le module libère sans exiger d’énergie supplémentaire. La réserve du module et son éventuel prélèvement sur le noyau du véhicule doivent être raccordés explicitement : le prototype de mobilité actuel ne fournit pas ce contrat.

La racine peut être visée pendant l’ouverture, la charge et le maintien. Dans cette proposition, 12 dégâts cumulés reçus par ce point durant un maintien provoquent une libération forcée. Un module à 25 % de condition ou moins ne peut plus initier de capture. EMP, destruction, perte de pilote, démontage, transition de scène ou socket invalide libèrent toujours la cible ; ils ne créent pas un succès de capture.

## Boss, résistance et contre-jeu

Les boss, géants et éléments de décor sont **non capturables par défaut**. Aucun verrouillage, transport, projection ou élimination instantanée n’est permis. Un boss dont un script de rencontre expose explicitement une fenêtre vulnérable peut recevoir un seul décalage d’action de 0,25 s, sans déplacement ; cette réaction possède 12 s d’immunité. Les phases protégées refusent même cette réaction. Une résistance ne transforme pas automatiquement le boss en cible normale.

Une cible standard peut s’évader en maintenant une commande de résistance pendant 1,40 s ; une élite, 0,65 s. Cette progression est temporelle, sans martèlement. Un impact allié sur la racine ajoute 0,45 s de progression, au maximum une fois par 0,25 s. La progression et la durée restante sont lisibles par la cible. Une évasion déclenche une libération sûre et l’immunité de recapture.

Le contre-jeu repose sur la préannonce de charge, l’esquive latérale, les obstacles, l’attaque de la racine et l’interruption par EMP. Le pilote accepte une direction verrouillée pendant l’assaut et un fort ralentissement pendant la prise. Le rejet vérifie la destination et le corridor ; pas de projection à travers une paroi ou dans une zone interdite. Si aucune position de dépose n’est sûre, chercher les points accessibles les plus proches du dernier contact valide, dans un rayon de 0,75 LV ; le pilote recule légèrement si nécessaire. L’intégration devra fournir ce contrat de recherche avant activation du module.

## Dégâts et objectif vivant

Le mode standard inflige 18 dégâts au contact validé puis éventuellement 12 au rejet et au plus 8 à sa collision terminale. Le maintien n’inflige ni écrasement répété ni saignement implicite. La cible prend une seule instance de chaque événement grâce à l’identifiant d’assaut.

Pour une mission portant explicitement l’étiquette de prise vivante, le contact de cette mâchoire est plafonné à PV = 1 et le rejet offensif est désactivé. Les autres sources de dégâts suivent leurs règles propres. Un objectif sécurisé doit être confirmé par la transaction de mission, jamais par la simple entrée dans l’état maintien. Ce module de contrôle bref ne crée pas à lui seul un transport permanent de prisonniers.

## Sons, effets et accessibilité

| Événement | Son à produire | Retour visuel proposé |
| --- | --- | --- |
| Ouverture | Servo bref, fin d’ouverture distincte | Silhouette des deux mâchoires et pictogramme d’état |
| Charge minimale / pleine | Deux hauteurs ou rythmes distincts | Jauge à deux seuils et corridor de capture annoncé |
| Contact / échec | Claquement sourd / arrêt mécanique sec | Impact bref, ou pictogramme de refus avec sa cause |
| Maintien | Boucle discrète modulée par tension | Durée restante, jauge de résistance et point faible de racine |
| Rejet / libération | Impulsion courte / relâchement doux | Trajectoire de rejet ou cercle de dépose, sans confusion |
| Surchauffe / EMP | Ventilation / coupure distinctes | Icône plus libellé, aucune information portée uniquement par la couleur |

Ce sont des briefs ; aucun fichier audio ou VFX final n’est livré ici. La cible reste visible entre les mâchoires. Les effets ne bouchent pas les ajours du maître et ne simulent pas de surfaces cachées. Le réglage de mouvements réduits supprime secousses et zoom d’impact ; les temps de simulation restent identiques. Les avertissements existent sous forme textuelle, graphique et sonore. Les volumes, vibrations et éclats sont réglables ; aucun clignotement intense répétitif n’est requis. Les états désactivés affichent une raison compréhensible.

## Sauvegarde, événements et sortie de scène

Le futur propriétaire de l’état est un contrôleur de combat du véhicule, identifié par véhicule, socket, module et numéro d’assaut. La prise utilise un jeton de propriété partagé avec la cible. Toute sortie terminale le libère exactement une fois. Le changement de scène et la sauvegarde requièrent une dépose déterministe de la cible avant sérialisation ; il n’existe pas de cible cachée retenue hors scène. Énergie, chaleur et récupération restantes doivent être conservées pour éviter une recharge par chargement. Les entrées en retard ou répétées ne recréent pas l’assaut.

Événements proposés : `jaw.open`, `jaw.charge-ready`, `jaw.commit`, `jaw.contact`, `jaw.capture`, `jaw.escape`, `jaw.reject`, `jaw.release`, `jaw.miss`, `jaw.overheat`, `jaw.disabled`. Chaque événement comporte le véhicule, le socket, l’assaut, la cible éventuelle et un motif. Les dommages restent dans le résolveur de combat ; le rendu consomme les événements sans les produire.

## Critères d’acceptation à exécuter lors de l’intégration

Les vérifications de pixels du kit sont exécutées séparément. Les critères suivants sont **spécifiés et non exécutés**, puisque ce gameplay n’est pas branché.

1. Aucun bouton d’attaque n’active le module sans véhicule visible, socket valide et scène autorisée.
2. À pied, le module n’apparaît jamais dans un ancrage de main, un tir ou un volume invisible.
3. Ouverture, charge et fermeture respectent leurs durées à 30, 60 et 144 images/s, sans dérive des ressources.
4. Pause, perte de focus et reprise ne font pas terminer un assaut en arrière-plan.
5. Une charge relâchée avant 0,45 s ne crée ni contact ni coût d’engagement ; les coûts déjà écoulés sont conservés.
6. La pleine charge n’effectue aucun tir automatique et s’annule après sa fenêtre d’attente.
7. Un mur ou une cible sortie du corridor avant fermeture annule la capture.
8. Un déplacement rapide ne traverse pas une cible ou une paroi : collision balayée, un résultat maximum.
9. Deux modules visant la même cible n’obtiennent jamais deux jetons de propriété.
10. Le maintien ne frappe pas à chaque trame ; un contact validé produit un unique événement de dégâts.
11. Une élite respecte 1,20 s de maintien maximum ; un boss reste non transportable et non projetable.
12. La fenêtre de boss explicite permet au plus 0,25 s de réaction, puis 12 s d’immunité.
13. Énergie nulle, chaleur maximale, EMP, destruction ou sortie de pilote libèrent la cible.
14. L’évasion fonctionne par maintien continu, au clavier, à la manette et en mode bascule accessible.
15. La récupération et l’immunité empêchent une recapture immédiate ou une boucle infinie de contrôle.
16. Un rejet ne traverse pas de géométrie et n’atteint pas une zone interdite ; échec de destination sans consommation du coût de rejet.
17. Une dépose cherche une position sûre ; aucun acteur n’est laissé dans la collision du véhicule ou sous le décor.
18. Une cible tuée par un tiers libère son jeton sans double mort, double trophée ou duplication.
19. Le mode de prise vivante plafonne uniquement les dégâts de ce module et désactive son rejet offensif.
20. Sauvegarder/recharger conserve ressources et récupération, et ne restaure aucune capture orpheline.
21. Les réponses aux commandes invalides indiquent leur cause, sans dépendre de la couleur ou de l’audio seul.
22. Les effets réduits ne changent ni la collision ni le temps de contre-jeu.
23. Le châssis, le socket et les mâchoires restent visibles et alignés sur toutes les orientations autorisées.
24. La revue d’ouverture vérifie les raccords et surfaces exposées ; aucune charnière n’est déclarée fidèle à partir des seuls pivots de placement.

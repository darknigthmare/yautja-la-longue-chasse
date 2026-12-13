# Activations natives des équipements — V284

Base : `8c5957a4c5715af5f26e43a6c998057f0d9fb5e4`, branche de travail
`feat/phg-vocalisations-v284-20261210`. Aucun fichier de test historique,
workflow, sauvegarde de campagne ou protocole réseau n'est modifié par ce lot.

## Comportement livré par le contrôleur

Le tir primaire passe par `resolveWeaponModelGameplay` et
`requestWeaponMechanismFire` avant tout coût accepté. Le Jotun utilise son cône
3D, l'appui au sol, les dégâts, la chaleur et les impulsions du profil natif ;
le boss conserve le facteur de réaction natif de 0,48. Le repérage sélectionne
les signatures visibles les plus proches, sans dégâts. Le gantelet Feral garde
sa limite de deux cibles et sa portée propre.

Le bouclier conserve sa fenêtre de 1,4 seconde, ses coûts et son absorption
contre énergie. L'attaquant réel est projeté sur l'orientation du chasseur, puis
`resolveWeaponShieldBlock` résout l'impact. Sans origine réelle ou depuis
l'arrière, aucune protection n'est inventée. Le bras exige un plasmacaster
équipé ; ses huit secondes d'assistance exposent l'acquisition ×1,4 et le recul
×0,5. Le multiplicateur d'acquisition concerne une vitesse, pas une portée.

La reconnaissance conserve les identités, charges, santé, endurance, cadence,
portée et durée des observations de `HUNT_SCOUT_PROFILES_V1`. La création
initiale des réserves vient de `createHuntScoutV1`. Une instance 3D par modèle
reste dans la session : F déploie, un second F refuse sans coût ; les commandes
explicites rappellent, maintiennent, suivent, récupèrent ou désignent un trajet.
Le Witch dépense un appareil au déploiement et son rappel le désactive. Le
Falconer récupère physiquement sa batterie restante, sans recharge gratuite.
Les segments de vol vérifient le rayon contre la géométrie native ; un ordre
bloqué est refusé. Ce raccord borné n'importe pas le graphe de navigation 2D et
ne prétend pas disposer de sa recherche de chemin autour des obstacles.

Les observations recopient la dernière position effectivement visible. Le
repérage de poignet reçoit ici une durée locale explicite de quatre secondes ;
les drones gardent les durées de leur profil. Les observations qui se
chevauchent conservent une position figée pour toute la durée du marqueur.
L'expiration et l'éviction au-delà de 32 observations retirent également leur
marqueur miroir. Elles ne peuvent donc pas rétablir le suivi des coordonnées
actuelles d'une cible cachée. Un véritable capteur générique pourra renouveler
son propre signal dans la boucle habituelle.

## Contrat de scène

- Entrées nouvelles : `maskWorn`, `jammed`, `visible(from,to)` et
  `reconCommand`. Une commande est `recall`, `hold`, `follow`, `recover`, ou
  `{type:'scout'|'patrol',point:{x,y,z}}`. `clear` reste la collision physique.
- Jotun, bras et bouclier sont physiques et restent utilisables sans masque.
  Le repérage et la liaison des drones électroniques demandent un masque porté.
  Le brouillage bloque les nouvelles activations énergétiques et coupe la
  liaison électronique. Une garde déjà déployée conserve sa fenêtre native.
- `out.activations` décrit exclusivement les événements acceptés et les vraies
  impulsions : identité, origine, rayon, cibles, durée et action. Les événements
  sonores existants sont émis une seule fois ; `out.fired` reste réservé aux
  projectiles matériels.
- `islesReconStateV284`, `islesObservedTargetsV284` et
  `islesWeaponAssistanceV284` renvoient les états lisibles par la scène. L'identité
  du drone s'appelle `modelId`. Les vues sont des copies.
- `mitigateIslesHitV268(state,amount,attackerId,{actor,attacker})` reçoit les
  coordonnées réelles ; `actor` comporte aussi `facing`. Le reçu immédiat
  `state.activationsV284.shieldImpact` porte une séquence de présentation unique.
- `damageIslesReconV284(state,amount)` ne doit être appelé qu'après un contact
  hostile réel. Il ne crée jamais de drone ni de réserve.
- Chaque impact de l'équipement porte son `weaponModelId` figé lorsqu'il existe
  et un `contact` explicite : `blade`, `projectile`, `throw` ou `status`.
  Une projection de technique garde `throw`. Le lot statuts consomme ces données
  après le propriétaire réel de la santé ; le contrôleur n'installe aucun statut.

Pause fige toutes les horloges. La suspension annule la charge et le
rechargement en cours sans payer ni refaire de réserves. La reprise ne rejoue
aucun déploiement. La mort supprime garde/assistance et fait atterrir le scout.

## Preuves et limites

`verification.json` réunit les commandes, empreintes et limites. Les 18 scénarios
initiaux échouaient avant l'implémentation. Le fichier final contient 22 cas
réussis, dont le dépassement réel de 32 observations, les commandes de patrouille
et les identités d'impact après changement d'arme. La reprise isolée du soutien
réussit ses 25 cas. La passe précédente avait aussi réussi les 18 cas modèles
V283 et les neuf collisions natives, mais le processus du fichier de soutien
avait échoué après avoir émis ses 25 succès : cette tentative est conservée.
Les 74 succès distincts constituent donc plusieurs exécutions ciblées, sans
revendication d'une unique passe globale verte.

Le lint final des trois fichiers réussit sans avertissement. L'unique contrôle
TypeScript sémantique à deux racines, plafonné à 512 Mo d'old space, a été tué par
SIGKILL sans diagnostic. Sa commande intégrale figure dans
`typecheck-command.mjs` et son échec de processus dans
`typecheck-process.json`. Aucun succès de typage n'est déclaré.

Les quatre attentes legacy demandent encore qu'une commande de mêlée inflige
des dégâts sous l'identité du bras, du drone, du gantelet et du bouclier. Ce
contrat contredit les véritables actions support et leur secours aux lames de
poignet. Les assertions sont conservées ; les nouvelles preuves exercent les
primaires réels et vérifient ce secours sans inventer des dégâts de soutien.

Les raccords de scène, contrôles publics, collisions hostiles du drone, effets
visuels/sonores et statuts sont livrés et qualifiés séparément par le parent.

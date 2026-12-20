# SPEE V0.14 — HUD, interfaces et commandes
Statut : conception, non implémentée. 17 décembre 2026.

## 1. Contrat visuel
Références prioritaires : Predator (1987), Predator 2, AVP 2010, Concrete Jungle, PHG. Comparer plusieurs captures par vision, appareil et œuvre ; consigner URL, scène, version, droits et différences. Les glyphes inventés sont décoratifs et ne doivent pas être présentés comme une traduction canonique. Mass Effect, Elite Dangerous et No Man's Sky servent uniquement de références ergonomiques. Respecter perspective, profondeur, parallaxe, taille et lisibilité. Aucun asset externe ne doit être redistribué sans droit.

## 2. États et transitions
Carte galactique → sélection du corps → globe → confirmation du voyage → cockpit orbital → rentrée → vol atmosphérique → atterrissage → sortie → TPS/FPS → extraction. Branche pod : préparation, confirmation, descente, ouverture, sortie. Branche maritime : surface, immersion, remontée. Branche stratégique : carte de territoire, ordres, résolution. Le menu rapide reste disponible hors transitions critiques. Toute transition possède un état pending, ready, failed et cancel si possible ; une erreur conserve le dernier état valide. Ne jamais afficher une destination comme jouable si elle ne l'est pas.

## 3. HUD par contexte
| Contexte | Informations | Actions |
|---|---|---|
| Galaxie | Corps, statut, distance, contrat | Sélection, filtre, retour |
| Globe | Latitude, longitude, époque, provenance, disponibilité | Rotation, zoom, balise, confirmation |
| Cockpit | Vitesse relative, énergie, intégrité, orientation | Pilotage, autopilote, caméra |
| Rentrée | Altitude, échauffement, disponibilité terrain | Stabiliser, interrompre si possible |
| Pod | Destination, état capsule, progression | Corriger si compatible, sortie après validation |
| Surface | Santé, énergie, équipement, objectif | Interagir, scanner, changer vision |
| Plongée | Profondeur, pression, autonomie | Remonter, changer équipement compatible |
| Intérieur | Salle, pression, portes, services | Interagir, carte locale |
| Stratégie | Territoires, effectifs, ordres | Sélection et confirmation |

## 4. Contrat de données proposé
Un ViewModel immuable par contexte expose mode, camera, selectedBodyId, destinationId, transitionState, telemetry, availableActions, warnings et dataQuality. Les valeurs sont lues depuis le runtime autoritaire ; le HUD ne modifie jamais directement les sauvegardes. Une commande validée renvoie accepted/rejected et motif. Une télémétrie indisponible affiche un tiret, jamais zéro inventé. Unités explicites : m/km, m/s ou km/h, pression, énergie. Actualisation télémétrique 10–20 Hz proposée, interpolation visuelle indépendante du tick physique. Les alertes critiques restent prioritaires et ne sont pas perdues au changement de caméra.

## 5. Biomask et perspectives
Masque équipé : interface diégétique adaptée à la vision active. Retrait : animation, son et transition vers vue naturelle ; ne pas conserver artificiellement les capteurs du masque retiré. Masque endommagé : défauts visuels bornés, informations critiques accessibles via option d'assistance. FPS : aligner masque et caméra sans masquer la cible. TPS : conserver silhouette et espace de lecture. 2.5D : adapter au cadrage existant, sans étirer les sprites. Stratégie : couche séparée des couleurs de faction. L'identité et la customisation du chasseur restent communes, pas de changement de gabarit implicite.

## 6. Entrées et accessibilité
Réutiliser le remappage existant avant d'ajouter des actions sémantiques : navigate, select, confirm, cancel, cameraLook, thrust, brake, roll, interact, visionCycle, autopilot. Contextes exclusifs pour éviter qu'un clic de carte déclenche une attaque. Clavier AZERTY/QWERTY, manette avec zones mortes, tactile avec sticks virtuels et zones sûres. Libérer les entrées au changement de contexte, à la perte de focus et à la déconnexion manette. Navigation clavier complète, focus visible, retour cohérent, textes traduisibles. Taille HUD réglable, contraste, alternatives aux couleurs, sous-titres, réduction des flashs et tremblements, FOV réglable selon caméra, réduction du mal des transports. Les options ne modifient pas les règles de sauvegarde.

## 7. Budgets et QA
HUD découplé du rendu terrain ; pas de reconstruction React à chaque tick physique. Mesurer CPU, GPU, mémoire, latence entrée-affichage et stabilité du focus. Cibles initiales non mesurées : 60 FPS PC, 30 FPS mobile. Tester 1920×1080, 2560×1440, ultrawide et mobile portrait/paysage ; zones sûres et texte sans chevauchement. Captures 16:9 réelles avec commit, mode, paramètres et référence ; les concepts ne sont pas des preuves ingame.

## 8. Lots et critères d'acceptation
| ID | Lot | Critère |
|---|---|---|
| HUD-01 | Audit UI existante | Inventaire des composants, actions et IDs, sans doublons |
| HUD-02 | Registre de références | Plusieurs sources par interface, provenance et écarts |
| HUD-03 | Machine d'états | Toutes transitions et annulations testées |
| HUD-04 | Carte galactique et globe | Sélection exacte, destination indisponible explicitée |
| HUD-05 | Cockpit | Télémétrie cohérente avec simulation |
| HUD-06 | Rentrée et pod | Alertes, échec réseau et reprise validés |
| HUD-07 | Biomask | Retrait, dommage et changement de vision testés |
| HUD-08 | Perspectives | Identité, équipement et état conservés |
| HUD-09 | Maritime | Profondeur et autonomie cohérentes |
| HUD-10 | Entrées | Clavier, manette, tactile sans action fantôme |
| HUD-11 | Accessibilité | Contraste, focus, taille et effets réglables |
| HUD-12 | Performance | Mesures sur matériel identifié, sans régression |
| HUD-13 | QA visuelle | Captures réelles et comparaison multi-références |
| HUD-14 | Documentation | Bible, Excel, prompt et preuves synchronisés |

## 9. Prompt complémentaire Astra
Avant toute modification, consulter les deux dépôts, épingler leurs SHA, examiner branches/PR, Bible et Excel, retrouver les composants et contrôles déjà existants. Implémenter HUD-01 à HUD-14 par tranche verticale : carte → orbite → descente → surface → retour. Conserver les modes 2D et sauvegardes, placer SPEE derrière une option tant que non qualifié. Ne pas inventer de télémétrie, de glyphes canoniques ou de preuve de fidélité. Exécuter typecheck, lint, tests existants et tests d'intégration, capturer le vrai jeu en 16:9, publier uniquement selon autorisation. Documenter les écarts et blocages.

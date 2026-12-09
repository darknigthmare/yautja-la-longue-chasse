# PROMPT COMPLET CODEX — YAUTJA : LA LONGUE CHASSE

**Version du brief : 31 août 2026.**

Ce document est une demande d'implémentation dans le jeu existant. Lis-le en entier avant de commencer. Exécute les passes dans l'ordre en gardant une version jouable ; le premier lot graphique doit accompagner le premier secteur de vaisseau validé. Ne lance pas une refonte globale ni une génération massive non autorisée.

Les observations initiales proviennent d'une lecture partielle du client déployé. Vérifie les sources locales actuelles ; l'audit associé précise les limites. Une instruction de contrôle ne signifie pas qu'un bug a déjà été reproduit.

---

# Contrat commun — Yautja : La Longue Chasse

Tu travailles dans le dépôt du jeu **Yautja : La Longue Chasse**. Ton objectif est d'améliorer le jeu existant, pas de fabriquer une nouvelle démonstration déconnectée.

Projet : https://github.com/darknigthmare/yautja-la-longue-chasse
Déploiement de référence : https://yautja-la-longue-chasse.vercel.app/

## Résultat recherché

Un jeu d'action et de chasse 2D cohérent, immédiatement compréhensible, agréable à contrôler et complet dans ses boucles : préparation à bord, choix du terrain, approche, traque, affrontement, prélèvement, extraction, retour, progression et nouvelle chasse. Le vaisseau devient un véritable lieu jouable. Les éléments graphiques sont produits avec OpenAI Images lorsque nécessaire, puis assemblés suivant des contrats techniques stables. Le jeu doit rester fonctionnel sans génération d'images pendant une partie.

Le navigateur est un canal de distribution, pas un défaut à corriger par principe. Priorise la qualité du jeu ; prépare une version autonome seulement après stabilisation et sans casser le déploiement existant.

## Méthode obligatoire

1. Lis les instructions du dépôt, le README, les scripts, les tests, les systèmes de sauvegarde, les manifestes graphiques et les documents de conception déjà présents. Vérifie la branche et conserve les modifications non liées de l'utilisateur. Ne réécris pas les fichiers compilés `/_next/static/chunks/`.
2. Lance le projet et parcours les fonctions accessibles. Relève erreurs, captures, commandes, résultats et limitations réelles. Retrouve les chemins source : les repères du présent brief sont issus d'une lecture partielle du client déployé, pas d'un accès à toute l'arborescence.
3. Classe chaque système : existant et testé ; existant à vérifier ; incomplet ; absent ; bloqué par un accès extérieur. Ne confonds jamais présence d'une définition, génération d'une image, intégration et validation en jeu.
4. Réutilise les modules corrects. Ne remplace pas automatiquement Next.js, le moteur de rendu, le rig, les missions ou les sauvegardes. Une migration exige une limitation démontrée, une alternative comparée et une stratégie de compatibilité.
5. Implémente par livraisons jouables : audit et corrections bloquantes ; pont principal ; premier kit graphique intégré ; première chasse complète ; extension du standard à la campagne ; finition et conditionnement autonome. Ne te contente pas d'un rapport ou d'une liste de tâches.
6. Pour chaque livraison, exécute les contrôles disponibles, garde le build fonctionnel et documente exactement ce qui reste incomplet. Une capture ne prouve pas les collisions ; une compilation ne prouve pas que la boucle de jeu fonctionne.
7. N'exécute pas de déploiement en production, de suppression massive ou de dépense API non autorisée. Une génération payante doit respecter un plafond explicite. En l'absence de budget autorisé, prépare les jobs en mode simulation et continue les travaux locaux non bloqués.

## Bases à retrouver avant de modifier

Le client consulté contient notamment les états `ship` et `deck`, un personnage articulé modulaire, huit missions, une armurerie, des améliorations, des sauvegardes locales avec reprise, des commandes configurables, un système audio, un atelier de trophées et une fin de campagne. Le bouton Jouer conduit d'abord à la console du vaisseau ; le pont physique possède une entrée secondaire. Vérifie ces branchements dans les sources actuelles et ne crée pas un système parallèle.

Les huit identifiants de mission relevés sont : `jungle-vey`, `ice-cryostalker`, `volcano-bad-blood`, `swamp-hydra`, `desert-sandmaw`, `ocean-leviathan`, `fungal-hivemind`, `ruins-ancient-guardian`.

La campagne comporte des créations originales au projet. Les références de franchise et les contenus originaux doivent rester clairement distingués ; n'efface pas l'histoire existante pour la remplacer arbitrairement par celle d'un film.

## Garde-fous de production

Pas de nouvelle monnaie, de multijoueur, de monde ouvert géant, de moteur 3D, de système de compte ou de refonte totale sans nécessité démontrée. Pas de boutons factices, de statistiques sans effet, de décors promis mais absents ni de labels « terminé » fondés sur le seul nombre d'entrées d'un manifeste. Pas de fichiers nommés « generated » lorsque la génération n'a pas été exécutée.

Respecte les paramètres d'accessibilité, la langue française, les équipements débloqués, les identifiants persistants et les sauvegardes anciennes. Toute modification de schéma doit avoir sa migration et ses tests.

## Documents durables

Complète les documents équivalents s'ils existent ; sinon crée : `docs/GAME_VISION.md`, `docs/GAME_AUDIT.md`, `docs/ART_BIBLE.md`, `docs/ASSET_CONTRACTS.md`, `docs/CONTENT_MATRIX.md`, `docs/QA_REPORT.md` et `docs/CODEX_HANDOFF.md`. Évite les sources de vérité concurrentes : les descriptions doivent renvoyer au schéma et aux données réellement utilisés.

Le compte rendu de fin indique les fichiers modifiés, le parcours jouable obtenu, les commandes de test et leurs résultats, les assets réellement générés puis intégrés, les limites non testées et la prochaine priorité. Ne transforme pas cette prochaine priorité en promesse de travail asynchrone.


---

# Passe 1 — Faire du vaisseau le niveau principal, et non un catalogue de menus

Applique d'abord le contrat `00_CONTRAT_COMMUN_CODEX.md`. Ce texte est une demande d'implémentation dans le dépôt actuel, pas seulement une proposition de maquette.

## Objectif perceptible

Après Jouer ou Continuer, je dois incarner mon Yautja dans son vaisseau. Je dois reconnaître le même personnage, le même équipement, le même état de progression et la même qualité d'animation que pendant la chasse. Je me déplace jusqu'à une installation, je l'utilise, puis je reprends le contrôle à l'endroit où je l'ai quittée. L'interface doit donner l'impression d'utiliser le vaisseau, pas d'ouvrir successivement des pages d'administration.

Exemple de parcours attendu : réveil ou retour dans le sas ; déplacement vers l'armurerie ; prise d'un Combistick disponible ; essai dans la zone d'entraînement ; sélection d'une destination sur l'hologramme de navigation ; préparation et départ depuis le sas ; retour avec le trophée ; installation de celui-ci dans la galerie. Les changements doivent avoir des effets réels et persistants.

## 1. Consolider l'existant avant de dessiner autre chose

Retrouve les états `ship` et `deck`, leurs composants et les callbacks des installations. Vérifie si le pont physique possède déjà déplacements, collisions, interactions et commandes manette/tactiles. Rends-le prioritaire. Ne construis pas un troisième hub à côté des deux représentations existantes.

Le titre peut rester un écran de titre. Après son action principale, l'entrée normale est le pont. La console devient une interface d'installation ou un accès rapide secondaire, pas un passage obligatoire avant le lieu jouable. Les fonctions avancées déjà disponibles restent accessibles.

Écris une table explicite des transitions : titre, chargement, pont, interaction locale, pause, navigation galactique, briefing, déploiement, chasse, débriefing, retour et fin de campagne. Spécifie le propriétaire de l'état, les données conservées et les transitions interdites. Un double clic, une touche maintenue ou un retour rapide ne doivent pas déclencher deux départs.

## 2. Un vrai espace compatible avec la caméra du jeu

Inspecte la projection et l'échelle du gameplay existant. Le jeu livré décrit une action 2D avec plateformes et déplacements horizontaux/verticaux ; n'introduis pas automatiquement une vue de dessus ou une perspective isométrique incompatible avec ses personnages. Pour un rendu latéral, construis une coupe du vaisseau avec salles, coursives, portes, plateformes et, si nécessaire, ascenseur ou échelle.

Définis un plan topologique compact avant l'habillage : les salles essentielles doivent être rapidement atteignables, leurs entrées lisibles et leurs connexions physiquement cohérentes. Le plan topologique n'est pas une obligation de changer la caméra.

Chaque salle doit avoir : dimensions dans les unités du moteur ; zones traversables ; obstacles ; points d'interaction ; entrées et sorties ; volumes de caméra ; points de retour sûrs ; éléments graphiques par couche ; sons et effets liés à des événements. Les sprites ne remplacent pas ces données.

Réutilise le contrôleur du chasseur et sa source d'entrées autant que possible. Partage les commandes de déplacement et d'interaction avec la chasse, tout en désactivant les actions dangereuses dans les zones sûres. La physique ne doit pas changer arbitrairement entre deux portes.

## 3. Les installations doivent correspondre à des fonctions réelles

| Installation | Expérience attendue | Connexion obligatoire |
|---|---|---|
| Passerelle | Le personnage active la carte ou l'hologramme ; la caméra cadre la console. | Navigation et destinations existantes, prérequis, mission sélectionnée, briefing. Conserver le pilotage existant s'il est fonctionnel. |
| Armurerie | Râteliers, socles et stations d'équipement montrent ce qui est disponible et ce qui est porté. | Inventaire, capacité d'emport, déblocages, améliorations, statistiques effectives et sauvegarde. |
| Forge / personnalisation | Inspection du même chasseur modulaire et remplacement d'une pièce à la fois. | Morphologie, masque, armure et accessoires du rig ; cohérence entre aperçu et équipement réellement sélectionné. |
| Galerie et atelier de trophées | Les trophées gagnés apparaissent sur des supports du décor ; l'atelier ouvre ses opérations existantes. | Proie, partie récupérée, qualité, condition, difficulté, nettoyage, préparation, exposition et rite. |
| Infirmerie | Une installation identifiable sert aux fonctions de préparation et de soin prévues par le jeu. | Paramètres et économie existants ; pas de nouvelle dépense obligatoire empêchant de repartir. |
| Entraînement | Petite zone où essayer les vraies armes et comprendre leurs conséquences. | Même logique de tir, mêlée, portée, énergie, collisions et retour sensoriel que la chasse ; aucun gain exploitable à l'infini. Conserver les épreuves existantes comme activités complémentaires. |
| Sas / nacelle | Le personnage confirme son départ, traverse le sas et bénéficie d'une transition courte. | Mission et chargement validés, initialisation unique de session, chargement des ressources et apparition sûre dans la mission. |
| Archives | Consultation d'un terminal ou d'une bibliothèque du clan. | Codex et archive de franchise existants, clairement distincts des trophées gagnés. |

N'ajoute pas une pièce immense pour chaque fonction si plusieurs stations tiennent mieux dans une salle. Le but est un vaisseau crédible et pratique, pas un centre commercial de menus.

## 4. Interactions sans friction

Une station s'active à portée, avec une priorité stable lorsqu'il y a plusieurs objets. Le libellé et la commande s'affichent selon le périphérique utilisé. Une simple proximité ne doit pas ouvrir un panneau sans action du joueur. Une icône ne doit pas être le seul moyen de comprendre l'installation.

Une interaction peut ouvrir un panneau partiel, un zoom local ou une interface holographique. Garde le lieu visible lorsque cela aide. Une interface de lecture complexe peut rester en DOM accessible : ne la peins pas entièrement dans une image générée. Les libellés, valeurs, textes, sélections, mises à jour et états de focus doivent rester programmatiques.

Définis explicitement ce qui est suspendu pendant une interaction. Empêche un ordre de déplacement ou de tir de traverser la couche d'interface. À la fermeture, rends le focus et le contrôle correctement, sans touche coincée ni déclenchement de l'action sous-jacente.

Clavier, souris, manette et tactile utilisent les mêmes actions métier. Le clic sur une station lointaine peut proposer de s'y rendre si cette assistance existe ; il ne doit pas déclencher secrètement une action hors de portée. Prévois les raccourcis nécessaires dans un mode de navigation rapide assumé.

## 5. Immersion ne signifie pas contraintes inutiles

Conserve à tout moment un menu de pause clair pour reprendre, régler le son, remapper les commandes, consulter l'aide, sauvegarder/quitter selon le système existant et sortir d'une situation bloquée sans récompense indue.

Ajoute un accès rapide aux installations déjà découvertes ou une navigation alternative équivalente pour les personnes qui ne souhaitent pas marcher entre chaque station. Cet accès réutilise les mêmes validations et ne duplique ni inventaire ni progression. La configuration ne doit pas imposer de traverser le vaisseau.

Pas de longue cinématique obligatoire à chaque départ ; transition répétable et raccourcissable. Pas de lecture du codex imposée avant chaque chasse. Pas de curseur de souris nécessaire pour des opérations censées fonctionner à la manette. Respecte le mouvement réduit, les contrastes et les tailles de texte.

## 6. Un vaisseau qui exprime la progression

Fais évoluer le lieu avec les systèmes déjà présents : emplacements de trophées remplis, nouvelle arme sur un râtelier, traces de réparations ou de retour de mission, destinations reconnues sur l'hologramme, marques de rang et souvenirs de campagne. Chaque changement doit être motivé par un événement de jeu ou une donnée persistante.

Évite les éléments purement promotionnels : une porte fermée annonce une condition réelle ou reste un élément décoratif non interactif. Une installation déverrouillée fonctionne effectivement. Les trophées de consultation encyclopédique ne deviennent pas automatiquement la propriété du joueur.

Les détails d'ambiance doivent rester sobres et contextualisés : cycles de portes, petites sources de vapeur quand l'environnement les justifie, écrans, reflets, bruits des machines et mouvement secondaire du chasseur. Pas d'accumulation d'effets gênant la lecture.

## 7. Introduction jouée

La première visite enseigne progressivement déplacement, interaction, équipement, lecture de mission et départ. Utilise des indications courtes à l'endroit utile, pas un mur de texte. Les visiteurs suivants retrouvent directement le contrôle et leur progression. L'introduction peut être ignorée ou rejouée sans bloquer l'accès au contenu déjà obtenu.

Une nouvelle sauvegarde doit pouvoir rejoindre la première chasse sans avoir besoin d'une explication extérieure. Une ancienne sauvegarde doit apparaître dans une position valide même si le plan du vaisseau a changé.

## 8. Ordre de réalisation et critères d'acceptation

Commence par un pont fonctionnel simple, avec les bonnes collisions et les connexions aux systèmes existants. Valide ensuite un secteur entièrement habillé avec le kit graphique de la passe 2. Étends uniquement après validation de cette tranche jouable ; un prototype non habillé reste explicitement un prototype.

La passe est acceptée lorsque :

- Jouer/Continuer conduit au bon personnage dans le pont ; la reprise d'une chasse suspendue reste proposée distinctement.
- Toutes les installations essentielles sont atteignables et utilisables sans souris en mode manette, et avec le clavier remappé.
- Équiper une arme change l'état persistant, les statistiques et les rendus qui doivent la montrer ; aucun aperçu fixe ne prétend refléter un chargement différent.
- Le départ crée une seule session ; annuler le briefing, revenir d'une mission et recharger le jeu rendent au bon contexte.
- La position du chasseur n'est jamais sauvegardée dans un obstacle sans solution de repli.
- Aucune interaction ne produit une double dépense, un double gain, une fermeture involontaire ou un déplacement restant actif derrière un panneau.
- Les screenshots montrent le résultat, et des tests du parcours démontrent les fonctions. Les parties non testables dans l'environnement sont identifiées.

Implémente maintenant la première tranche de bout en bout, puis documente ce qui est réellement utilisable et ce qui reste à traiter. Ne termine pas avec uniquement un schéma du vaisseau.


---

# Passe 2 — Produire et intégrer une bibliothèque graphique OpenAI cohérente et modulaire

Applique d'abord le contrat `00_CONTRAT_COMMUN_CODEX.md`. Le résultat demandé est une bibliothèque utilisée par de vrais niveaux, pas un dossier d'illustrations ni une page galerie.

## Objectif

Chaque élément artistique nécessaire au vaisseau et aux chasses doit avoir une origine et un rôle identifiables. Réutilise les ressources OpenAI existantes lorsqu'elles sont adaptées ; génère les éléments manquants avec les outils effectivement disponibles. L'ensemble doit partager une direction artistique, une projection, une échelle et des règles d'assemblage stables.

Ne transforme pas « tout avec OpenAI Images » en « tout peint dans une seule image ». Les images fournissent l'habillage. La géométrie de jeu, les collisions, les zones accessibles, l'intelligence artificielle, les animations, les lumières dynamiques, les sons et les données d'interface restent implémentés et testables séparément.

## 1. Inventaire, références et style verrouillé

Inspecte les images réellement présentes, leurs consommateurs dans le code et les manifestes déjà existants. Classe chaque ressource en réutilisable, à corriger, inutilisée, absente ou de provenance à vérifier. N'efface pas les versions correctes pour recréer des approximations.

Établis `ART_BIBLE.md` à partir du jeu et de références visuelles identifiées : vues de personnages, matériaux du vaisseau, portes, éclairage, arsenal et ambiances des biomes. Sépare référence de franchise et création originale. Une simple URL générale vers une franchise ne prouve pas qu'un détail inventé est exact.

Verrouille avant production : projection et angle de caméra ; plan de déplacement ; échelle du chasseur ; hauteur des portes ; rapport entre taille d'une texture et taille dans le monde ; matériaux ; palette globale ; contrastes ; direction de lumière ; niveau de détail ; contours ; ombres ; règles d'occlusion et d'animation.

Privilégie la continuité avec les ressources déjà validées. Pas de mélange involontaire entre photographie, pixel art, peinture réaliste et icônes plates. Une nouvelle ressource doit rester lisible à sa taille réelle en jeu, pas seulement dans un agrandissement d'atelier.

Crée un petit ensemble d'images maîtresses approuvées dans le projet. Réemploie ces fichiers comme références visuelles effectives dans les générations suivantes ; ne te contente pas de répéter leur nom dans le texte. Un changement de caméra ou de style implique une nouvelle version explicite du contrat, pas une variation silencieuse.

## 2. Contrat technique avant génération

Adapte les valeurs à celles du moteur existant ; ne choisis pas arbitrairement une nouvelle grille. Mesure un personnage, une porte et un segment jouable puis définis une grille commune. Distingue clairement pixels source, pixels d'affichage et unités de simulation.

Pour chaque type de module, documente et encode dans les données :

- identifiant stable, version, famille, biome et rôle ;
- dimensions source attendues et empreinte dans le monde ;
- origine, pivot, ligne de sol et points d'attache ;
- couches de rendu et ordre d'occlusion ;
- surfaces marchables et formes de collision indépendantes de l'image ;
- entrées/sorties nommées, position, hauteur, largeur utile, direction et type de raccord ;
- transformations autorisées ;
- états visuels et transitions ;
- ancrages de lumière, de particules, de son et d'interaction ;
- références et provenance ;
- étapes de validation et preuve d'intégration.

Les coordonnées de raccord sont exprimées dans un référentiel déterminé et accompagnées d'une tolérance numérique. Les dimensions de génération respectent les capacités du modèle ; le format final du jeu est obtenu ensuite par un traitement déterministe. Ne présume pas qu'un modèle accepte n'importe quelle taille de sprite.

Une porte de même famille conserve sa hauteur, son cadre et ses points d'attache dans tous les états. Un objet de même famille conserve une échelle compatible avec le personnage. Le cadre ne change pas de géométrie entre deux générations.

Pour une vue latérale, les raccords importants sont les entrées gauche/droite, les niveaux de plateformes, les passages verticaux, échelles, ascenseurs et embranchements entre salles. Ne demande pas automatiquement des corridors isométriques en L/T/X si la caméra du jeu ne peut pas les utiliser.

## 3. Séparer les couches et les responsabilités

Une salle peut combiner : arrière-plan lointain ; architecture de fond ; sol et surfaces jouables ; murs et structures ; cadres de portes ; vantaux mobiles ; objets interactifs ; objets décoratifs ; éléments de premier plan ; éclairage et effets.

Les personnages, armes, objets interactifs et effets ne doivent pas être incorporés par erreur dans la texture de fond. Une image de porte ouverte ne crée pas un passage si la collision reste fermée. Une plateforme dessinée n'est pas franchissable si elle n'a pas de surface de jeu.

Définis des kits plutôt que des images de salles indépendantes :

| Kit | Pièces attendues, adaptées au moteur |
|---|---|
| Structure du vaisseau | Sols, panneaux de fond, cloisons, plafonds visibles, extrémités, transitions, raccords de niveaux et éléments d'usure contrôlés. |
| Circulation | Coursives répétables, ouvertures de salles, sas, cadres de portes, portes à états, passages verticaux, ascenseur ou échelle seulement si utilisés. |
| Installations | Console de navigation, râtelier, établi, supports de trophées, station de soin, cible d'entraînement, mécanisme de départ. |
| Habillage | Câbles, tuyaux, grilles, caches, supports, petits objets et signalétique décorative cohérente. |
| Biomes | Sols, surfaces de plateformes, obstacles, éléments grimpables, couverture, transitions intérieur/extérieur, paysages de profondeur et premiers plans spécifiques. |
| Entités | Personnages et ennemis nécessaires aux rencontres, équipements visibles, objets ramassables, trophées correspondant aux proies. |
| Interface | Encadrements et motifs éventuels ; icônes cohérentes. Les textes, valeurs, curseurs, barres et états restent dynamiques. |

Les variantes propre/usé/endommagé et les modifications de biome ne doivent pas changer l'empreinte technique à l'insu du moteur. Les éléments structurels doivent s'emboîter ; les pièces décoratives peuvent varier sans casser la circulation.

N'exige pas de transparence pour une surface opaque de terrain. Exige un vrai canal alpha lorsqu'il sert à détourer une pièce, un personnage, une végétation de premier plan ou un accessoire. Ni damier dessiné ni couleur verte ne remplacent la transparence.

## 4. Art et topologie doivent être compatibles

Construis d'abord un niveau fonctionnel avec les empreintes et raccords. L'habillage doit épouser ce niveau, pas conduire à reconstruire les collisions au hasard autour d'une illustration séduisante.

Le kit peut être assemblé par données ou par génération procédurale contrôlée, mais la progression principale doit conserver une intention de level design. Ne remplace pas tous les niveaux par un tirage aléatoire de couloirs.

Déclare les compatibilités des raccords : largeur, altitude, plan de sol, type de porte, sens et état d'accès. Valide les sorties appariées et les destinations. Les portes verrouillées doivent avoir une solution accessible ; le générateur ne place jamais la clé derrière sa propre porte sans autre route intentionnelle.

Valide l'accessibilité avec les capacités réelles du contrôleur. Une connexion entre deux rectangles ne prouve pas que le personnage peut sauter, passer sous un plafond ou utiliser un ascenseur. Vérifie aussi les distances, marges corporelles et états d'objets.

Prévois des passages alternatifs, espaces de combat, points d'observation et respirations. Un module doit avoir une fonction spatiale ou un rôle de décor explicite ; évite les raccords visuellement beaux mais sans utilité de jeu.

## 5. Obtenir des raccords fiables

Un prompt « seamless » n'est pas un test. Pour les pièces qui doivent se répéter, conserve des bandes de raccord maîtresses, utilise des gabarits et des masques de retouche, puis normalise les bords de façon contrôlée lorsque nécessaire. Corrige les différences de matière, d'échelle et de luminosité aux jonctions.

Produis des scènes de contrôle : longue coursive répétée ; transition de salle ; porte ouverte/fermée ; changements de hauteur ; série de plateformes ; raccord entre biomes autorisé ; décor vu avec le chasseur à son échelle réelle. Une répétition 3 × 3 n'est exigée que pour les textures déclarées répétables sur les deux axes.

Vérifie : fissures entre textures, variation de sol, différence de perspective, coins coupés, contours parasites, ombres contradictoires et objets qui bouchent les entrées. Contrôle les résultats au zoom normal et aux échelles d'écran supportées. Gère le débordement des atlas et l'extrusion des bords si le mode de rendu l'exige.

Ne retourne pas automatiquement une image asymétrique. Un miroir peut inverser un équipement, une écriture, une porte ou un éclairage. Les transformations autorisées sont déclarées par ressource ; génère ou compose une variante orientée lorsque nécessaire.

## 6. Personnages et équipements modulaires

Préserve le rig existant et ses conventions. Les nouvelles pièces doivent respecter les points d'attache, orientations, occultations, zones de débattement et proportions. Ne mélange pas une tête frontale, un torse de trois quarts et des jambes latérales sans convention prévue.

Conserve indépendamment morphologie, tête/masque, dreads, filet, armure, accessoires, armes et objets portés lorsque le système le permet. Les pièces générées ne doivent pas contenir des duplications des couches voisines. Les surfaces cachées nécessaires aux mouvements doivent être prévues afin d'éviter les trous entre membres.

Chaque animation doit être testée : repos, marche/course, saut et réception, montée/descente, attaque, visée, tir, impact, interaction et états de défaite effectivement utilisés. Une unique image de posture n'est pas une animation complète. Utilise le rig ou les planches selon l'architecture existante ; n'invente pas automatiquement des dizaines de sprites incohérents.

Vérifie la continuité des pieds, du centre de masse, des armes en main, de la bouche du canon et des effets. La direction des projectiles et les points d'origine sont des données du jeu, pas des déductions fragiles à partir des pixels.

Le matériel de présentation ne doit pas mentir sur le matériel porté. Les aperçus de preset ou de catalogue peuvent montrer une configuration de référence distincte, mais elle doit être annoncée comme telle.

## 7. Génération réelle, maîtrisée et traçable

Inspecte d'abord les outils présents dans l'environnement Codex. Utilise l'outil OpenAI de génération/édition réellement exposé, s'il existe. Sinon, prépare ou réutilise un script de production côté développeur qui appelle l'API avec une authentification autorisée. La présence de Codex ne garantit pas, à elle seule, l'accès à une génération d'images.

Consulte la documentation officielle actuelle avant de choisir le modèle et ses paramètres. Vérifie particulièrement les images de référence, la retouche, la transparence, les tailles et formats admis. Le nom du modèle doit être configurable. N'invente ni paramètre de seed ni option de fidélité non supportés.

La génération se fait en production d'assets, jamais dans la boucle de jeu. Ne demande pas au joueur d'attendre une API pour ouvrir une salle déjà prévue. N'expose aucune clé dans le navigateur, les fichiers publics, une variable `NEXT_PUBLIC_*`, les logs ou le dépôt. Garde les secrets dans l'environnement autorisé de génération.

Prévois un mode simulation par défaut, un inventaire des jobs, une limite de dépenses autorisée, un plafond d'images, une concurrence limitée et des reprises sur incident. Ne relance pas indéfiniment une requête rejetée. Arrête sur erreur de paramètres, d'accès ou de budget et indique ce qui est bloqué. Respecte les contrôles de sécurité du fournisseur sans chercher à les contourner.

Pour chaque fichier, enregistre : demande initiale, prompt résolu, références effectivement envoyées, paramètres réellement acceptés, modèle, identifiant de job/requête disponible, date, fichier reçu, dimensions observées, hash du contenu, post-traitements, validation et consommateurs. Une empreinte du job sert à éviter une génération identique déjà disponible ; elle ne rend pas le modèle déterministe.

Conserve les sorties originales séparées des exports du jeu. Travaille dans un espace de staging avant remplacement. Les fichiers finaux validés sont importés localement, optimisés et versionnés ; pas de dépendance à une URL temporaire de génération.

Si l'outil, l'autorisation ou le budget manquent, prépare les manifests et jobs exécutables, conserve les assets déjà valides et indique la liste bloquée. Tu peux terminer la logique d'intégration avec une représentation provisoire explicitement identifiée, mais tu ne déclares pas la passe artistique terminée.

## 8. Gabarit de prompt d'image à instancier pour chaque pièce

Les variables ci-dessous doivent être résolues depuis le contrat et les références, sans me demander de les ressaisir pour chaque asset. Les images de référence et le gabarit sont réellement joints à la requête lorsqu'elle le permet.

```text
PROJET : Yautja : La Longue Chasse.
RESSOURCE UNIQUE : {asset_id}, version {asset_version}.
RÔLE EXACT : {asset_role}.
FAMILLE / BIOME : {family_id} / {biome_id}.

Références fournies : {reference_descriptions}.
Gabarit fourni : {layout_template_description}.
La référence de style détermine les matériaux et le traitement visuel.
Le gabarit détermine le cadrage, les proportions et les zones à préserver.

Produis uniquement {requested_piece}, sans assemblage de pièces étrangères.
Caméra et projection : {camera_contract}.
Échelle du sujet : {scale_contract}.
Ligne de sol / pivot : {anchor_contract}.
Zones et bords de raccord à conserver : {socket_and_edge_contract}.
État demandé : {state_id}.
Éclairage de référence : {lighting_contract}.
Matières et palette : {material_palette_contract}.

Reste fidèle aux références identifiées pour les éléments de franchise.
Pour le contenu original, conserve le modèle visuel approuvé du projet.
N'ajoute ni personnage, ni arme, ni objet, ni ouverture hors du rôle demandé.
Ne coupe pas les extrémités utiles et n'obstrue pas les zones de passage.
Ne dessine ni texte fonctionnel, ni bouton, ni HUD, ni mesure technique.
Ne change ni perspective, ni épaisseur, ni échelle entre variantes.
Fond et détourage : {background_contract}.
Livrable visuel : {source_format_and_size_supported_by_model}.
```

Ce prompt guide la génération ; le pipeline valide ensuite dimensions, alpha, raccords et intégration. Il ne remplace pas le contrat technique.

Pour une retouche d'état, fournis la pièce maîtresse et demande seulement la modification nécessaire : porte ouverte, panneau abîmé, éclairage d'alerte, accessoire différent. Réutilise les zones invariantes au lieu de régénérer toute la scène librement.

## 9. Validation et première livraison

Constitue d'abord un lot pilote représentatif, par exemple : sol répétable, panneau mural, raccord de coursive, cadre de porte, vantail, console, râtelier et premier plan. Ce nombre est une proposition de production, pas l'inventaire de fichiers déjà disponibles. Réemploie les équivalents validés avant de générer.

Intègre ce lot dans un secteur réel du vaisseau. Vérifie le personnage, la caméra, la lisibilité des interactions, l'occlusion, les portes et les raccords en mouvement. Corrige le contrat avant de produire le reste.

Le validateur doit au minimum détecter fichier absent ou illisible, dimensions incorrectes, alpha manquant lorsque requis, limites de cadrage non respectées, identifiants/raccords incohérents, consommateur manquant et ressources non référencées. Les critères de style et de fidélité demandent une inspection visuelle, pas seulement un test de hash ou des coins transparents.

Utilise des états distincts : `planned`, `generated`, `technically_validated`, `visually_reviewed`, `integrated`, `playtested`, avec preuves et résultats. Une bibliothèque n'est pas « complète » parce que tous les jobs ont une ligne.

Mesure le coût réel dans le jeu : chargement initial et par secteur, mémoire des textures décodées, nombre de ressources simultanées et stabilité des frames. Charge les archives et biomes à la demande ; ne précharge pas automatiquement tout le catalogue de trophées.

La livraison comprend les assets réels, les contrats et manifestes, les scripts de génération et validation utiles, une scène de vérification, le secteur jouable habillé, les résultats de tests et les ressources encore bloquées. Ne conclus pas avec uniquement des prompts ou des images non intégrées.

## Références techniques à relire avant exécution

- https://developers.openai.com/api/docs/guides/image-generation
- https://developers.openai.com/api/docs/models
- https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety

Les paramètres effectifs priment sur les exemples anciens du dépôt. Les règles de géométrie, de collision et de montage de ce document sont des exigences du projet, pas des garanties promises par un modèle d'image.


---

# Passe 3 — Donner de la profondeur à la chasse, achever la campagne et vérifier le jeu

Applique d'abord le contrat `00_CONTRAT_COMMUN_CODEX.md`. Préserve les améliorations du vaisseau et la bibliothèque modulaire des passes précédentes. Ne remplace pas le jeu par une démonstration de fonctionnalités isolées.

## 1. Mesurer le jeu réel, pas son catalogue

Établis une matrice des systèmes, missions, ennemis, armes, équipements, trophées et interactions. Pour chaque entrée, indique : défini dans les données ; asset présent ; comportement exécuté ; accessible au joueur ; récompense/progression reliée ; tests effectués ; problèmes restants. Ne compte pas les archives non jouables comme des ennemis affrontables ou des objets possédés.

Le client consulté comporte huit chasses et de nombreux systèmes. Il faut vérifier leur qualité et leur connexion, pas annoncer arbitrairement leur absence. Les cinq dernières missions partagent une fabrique d'objectifs et les mondes déclarent un découpage commun ; examine l'expérience réellement obtenue avant de conclure sur sa variété.

La priorité est une première chasse exemplaire qui prouve la boucle complète. Ensuite, applique le standard aux autres missions sans dégrader la première ni casser les sauvegardes.

## 2. Contrôle du personnage et sensation de jeu

Audite déplacements, accélération/freinage, saut, réception, changement d'altitude, accrochage ou escalade existante, collisions, caméra, visée, prise d'arme, attaque et interaction. Corrige les commandes ignorées, les transitions de pose qui cassent la silhouette et les interactions qui se déclenchent à une mauvaise distance.

Les attaques doivent partir du bon membre ou de la bonne arme, suivre une direction cohérente, avoir une portée et un volume de contact lisibles, puis produire un effet correspondant. La pose visuelle, le moment de contact, l'origine du projectile et l'état de l'ennemi doivent être synchronisés. Pas de dégâts donnés hors portée uniquement parce qu'une animation a été lancée.

Vérifie le buffering et les tolérances de déplacement si le jeu en a besoin, sans rendre la visée ou les esquives arbitrairement automatiques. Les améliorations doivent favoriser la précision et la lisibilité, pas transformer toutes les armes en attaques identiques.

La caméra anticipe raisonnablement le déplacement et le danger, ne montre pas le vide hors niveau, ne cache pas la cible lors d'une attaque et reste stable aux transitions de salles. Respecte le mouvement réduit et les secousses désactivées.

Les commandes doivent fonctionner à fréquence d'affichage variable. Évite que la simulation dépende du nombre de rendus d'interface. Gère le retour d'un onglet inactif, la perte de focus et la déconnexion d'une manette sans grand saut de simulation ni action coincée.

## 3. Une vraie chasse plutôt qu'un parcours de compteurs

Chaque mission doit proposer observation, choix d'approche, prise de risque et conséquence. Les traces doivent donner une information utile : type de proie, direction, passage récent, activité, danger ou contre-mesure. Scanner ne doit pas seulement faire monter un compteur si aucune décision n'en découle.

Donne plusieurs approches compatibles avec le niveau : hauteur, couverture, itinéraire direct risqué, détour discret, usage d'un leurre, piège ou exploitation de l'environnement. Évite les routes alternatives qui reviennent au même combat obligatoire sans avantage ni coût différent.

Les ennemis disposent d'états observables et justifiés : activité normale, suspicion, recherche, alerte, combat, repli ou comportement propre à l'espèce. Vision, audition et autres sens doivent avoir une portée, des obstacles et des règles. Une proie ne connaît pas automatiquement la position exacte d'un chasseur qu'elle n'a pas détecté.

Les échanges d'information entre ennemis reposent sur un moyen effectif : communication, proximité ou réseau propre au biome. Une alerte peut modifier une patrouille ou fermer une approche sans faire apparaître une armée sans explication au contact du joueur.

Le camouflage, les visions, l'énergie, les leurres, le Medicomp et les armes ont des usages complémentaires et des contreparties compréhensibles. Vérifie ce qui existe déjà et corrige les stratégies dominantes. N'ajoute pas une nouvelle jauge pour chaque problème.

## 4. Différencier les huit missions existantes

Les directions ci-dessous approfondissent des promesses déjà présentes dans les données. Vérifie si elles sont implémentées avant de les recréer. Une description de phase doit correspondre à un comportement observé et testable.

| Mission et monde | Signature de gameplay à rendre effective | Vérification importante |
|---|---|---|
| `jungle-vey` — Oseris-IV | Traque d'une unité organisée, routes de canopée, couverture, technologie à reprendre et contre-mesures de Vey. | Les scans et le sabotage changent réellement l'approche ; les fusées/contre-mesures n'agissent pas hors de leurs règles ; le duel et l'extraction concluent l'histoire de la mission. |
| `ice-cryostalker` — Nivalis-K | Lecture de traces froides, meute à disperser, charge de l'Alpha exploitée contre des piliers, environnement qui évolue après l'affrontement. | L'armure peut réellement être brisée par la mécanique annoncée ; indices accessibles avec l'équipement disponible ; trajet de sortie praticable après les modifications du terrain. |
| `volcano-bad-blood` — Cinder-12 | Retrouver les traces du clan, reprendre les balises, poursuivre un chasseur rival, respecter ou rompre le duel, empêcher la purge. | La phase de duel modifie vraiment les possibilités et l'honneur ; le compte à rebours et les consoles suivent des règles explicites ; aucune console obligatoire n'est inaccessible. |
| `swamp-hydra` — Naraka-Delta | Lecture des remous, différence entre routes sèches et chenaux, marée modifiant les appuis, plusieurs zones de menace de l'Hydre. | La marée modifie la circulation sans piéger injustement le joueur ; les attaques des différentes têtes sont lisibles ; les prélèvements sont distincts du trophée final. |
| `desert-sandmaw` — Serekh-9 | Détection par vibrations, alternance entre roche et sable, diversion, embuscades souterraines et routes à risque. | Marcher/courir et changer de surface ont des conséquences mesurables ; la proie n'applique pas simplement une détection visuelle recolorée ; les sorties du sable sont annoncées. |
| `ocean-leviathan` — Pelagos-M | Déplacements entre arches et structures émergées, verticalité, bonds du Léviathan, vagues et fenêtres d'extraction. | Conserver une chasse sur récifs si c'est la structure du jeu ; ne pas ajouter un mode sous-marin complet par défaut. Les vagues, dégâts et ruptures de plateforme correspondent à ce qui est visible. |
| `fungal-hivemind` — Mycora-V | Réseau sensoriel localisable, relais mobiles, routes contaminées, interruption des liens et réponses adaptatives limitées. | Détruire un relais change réellement le partage d'information ; l'adaptation n'accorde pas une omniscience arbitraire ; une route reste praticable après contamination. |
| `ruins-ancient-guardian` — Acheron-Sigma | Étude de l'équipement par les sentinelles, contre-mesures progressives, prismes, dispositifs gravitationnels et conclusion. | Les réponses du Gardien sont annoncées, bornées et contournables ; l'équipement obligatoire est disponible ; le vide/les conditions du monde, la fin et le retour à bord sont cohérents. |

Chaque niveau doit combiner des séquences distinctes : découverte et apprentissage ; appropriation des outils ; complication ; moment fort ; conclusion. Le nombre et la longueur des écrans ne doivent pas être identiques par simple habitude. Des routes secondaires, raccourcis ou secrets ne sont ajoutés que s'ils enrichissent une décision.

Ne résous pas la variété en augmentant uniquement le nombre de points de vie, en changeant la couleur des ennemis ou en remplaçant un nom de biome. Les gabarits partagés restent utiles pour le code, mais pas pour imposer exactement le même déroulement à toute la campagne.

## 5. Boss, honneur, prélèvement et extraction

Un boss a des annonces d'attaque, une exécution, des fenêtres de réaction et des occasions de riposte. Les transitions de phase changent une règle ou une situation, pas seulement une vitesse. Les contrôles et indications restent lisibles sans dépendre de la couleur seule.

Les règles d'honneur sont des règles du jeu et doivent être expliquées. Ne présente pas automatiquement chaque pénalité d'équilibrage comme une règle universelle de tout le lore Predator. Distingue la tradition adoptée par ce clan, les choix du projet et les faits de franchise sourcés.

Journalise les événements qui accordent ou retirent de l'honneur et expose une explication au débriefing. Une pénalité ne doit pas surgir après la mission sans règle connue. Les événements de reprise ou les callbacks répétés ne doivent pas compter deux fois.

Vérifie la chaîne complète : proie vaincue → objet réellement disponible → interaction de prélèvement → qualité/condition → transport logique → extraction → trophée sauvegardé → apparition correcte dans la galerie → opérations d'atelier.

Tous les trophées ne sont pas des crânes. Vey donne notamment un insigne dans les données consultées, le Paria un masque, et d'autres proies des mandibules, une crête ou un noyau. L'image, le texte, la partie anatomique et l'animation de récupération doivent correspondre. Corrige les identifiants génériques seulement avec une migration compatible et des vérifications de leurs consommateurs.

L'extraction est un événement de gameplay compréhensible, pas nécessairement une longue séquence. Vérifie ce que le joueur doit avoir conservé, où il doit se rendre et quand la mission est réellement validée. Échec, abandon, mort après le boss et interruption technique ont des issues cohérentes et documentées.

## 6. Progression et rejouabilité sans inflation artificielle

Conserve les monnaies, rangs, améliorations et déblocages existants. Vérifie prix, capacités, ressources, coût d'équipement et rythme d'accès aux outils. Aucun objectif obligatoire ne doit nécessiter une récompense obtenue après cet objectif.

Les améliorations doivent produire des différences utiles sans annuler tout choix. Un objet cosmétique reste cosmétique sauf effet explicitement prévu. La personnalisation montre les bons composants et ne débloque pas silencieusement un équipement verrouillé.

Les difficultés doivent d'abord changer la pression, les aides et les comportements de façon maîtrisée. La difficulté Elder déjà prévue doit être vérifiée comme vraie suite rejouable, pas uniquement comme multiplication de santé/dégâts. Ne retire pas automatiquement l'accessibilité avec la difficulté.

Utilise les variations de chasse ou d'écologie déjà présentes : patrouilles, événements, combinaison de menaces et objectifs secondaires compatibles. Une nouvelle tentative garde une identité reconnaissable. Les placements procéduraux sont validés et utilisent des seeds de gameplay reproductibles pour le débogage ; cela ne suppose pas que la génération d'images soit déterministe.

Les secrets, trophées secondaires et défis facultatifs peuvent donner du sens aux outils déjà obtenus. N'ajoute de nouvelles planètes, armes ou espèces qu'après validation des huit missions et d'un manque de rôle concret. Une grande archive ne remplace pas un système de rencontre.

## 7. Cohérence du lore et du monde

Pour les éléments de franchise, retrouve les références précises et la continuité utilisée. Pour les créations originales, conserve leur bible interne et leur identité. Pas de nouveau mélange Alien/Predator/crossover imposé ni de remplacement arbitraire des huit mondes.

Vérifie noms, espèces, morphologies, équipement, trophées, chronologie, niveaux de technologie, objectifs et textes de débriefing. Les variantes de personnages doivent correspondre aux références choisies, sans mélange accidentel d'armures ou d'anatomies.

Vérifie aussi la cohérence physique et locale : échelle des portes et proies, sols et grimpe, végétation du biome, source des lumières, effets d'eau, climat, transport des trophées et rôle des installations.

Point à résoudre dans les textes consultés : Acheron-Sigma est nommé planète dans un briefing et lune dans le codex. Choisis le référentiel cohérent déjà établi ailleurs et harmonise. Le monde est décrit sans atmosphère : rends cohérentes la protection du chasseur et la présentation des effets/sons, sans ajouter une simulation de survie envahissante par défaut.

Certains gabarits emploient des familles génériques que des systèmes écologiques plus récents peuvent remplacer. Inspecte le chemin exécuté avant de déclarer que la mauvaise espèce apparaît. Toute approximation restant utilisée doit être identifiée, pas présentée comme référence exacte.

## 8. Points de code précis à reproduire et corriger si confirmés

**Relance après débriefing.** Le client consulté semble relancer la mission en changeant directement d'écran, tandis que le départ normal initialise davantage la session. Vérifie que relance, nouvelle chasse, reprise et checkpoint passent par des transitions correctes : run unique, état réinitialisé, sauvegarde propriétaire, captures de checkpoint et récompenses non dupliquées.

**Aperçu de personnalisation.** Vérifie les armes de présentation fixées dans cet écran. Un aperçu artistique est permis s'il est explicitement séparé du chargement porté ; autrement, branche-le sur les mêmes données que les autres rendus.

**Parties de trophées.** Vérifie les identifiants génériques employés pour les mandibules, le noyau et la crête. Ne corrige pas seulement le texte si la sélection d'image et les actions de prélèvement restent incohérentes.

**Commandes.** Vérifie les dispositions AZERTY/QWERTY, l'usage des codes physiques et les libellés affichés. Un remappage accepté doit agir partout où l'action existe, avec gestion des conflits et une manière sûre de restaurer les valeurs par défaut.

Ces points sont des observations de lecture et des hypothèses de défaut, pas des bugs déjà reproduits. Produis des tests avant d'annoncer une correction.

## 9. Audio, interface et finition

Le client contient déjà un système audio procédural. Réutilise ses événements et améliore ambiance, transitions musicales, spatialisation adaptée, impacts, pas selon surface, alertes et silence dramatique lorsque pertinent. Ne remplace pas arbitrairement un système fonctionnel par des fichiers aléatoires.

Les images OpenAI ne fournissent ni sons ni logique sonore. Les sons ajoutés doivent provenir d'une chaîne de création ou de ressources utilisables et documentées. Sépare les buses déjà prévues, respecte volumes et mute, et teste initialisation, pause et retour de focus.

Le HUD affiche en priorité l'état utile à la décision. Les informations secondaires se replient dans une consultation accessible. Les annonces de boss, objectifs, loot et interactions ne doivent pas se superposer au point de cacher le danger. Aucun défilement de page ne doit être nécessaire pendant une action normale de jeu.

Vérifie les chargements, changements de résolution, formats d'écran, plein écran, reprise, erreurs compréhensibles et absence de faux boutons. Les textes doivent correspondre à des fonctions effectivement disponibles.

## 10. Sauvegardes et fiabilité

Conserve les sauvegardes existantes. Teste versionnement, migration, données invalides, espace de stockage indisponible, abandon, fermeture, rechargement, reprise, checkpoint et redémarrage. Une migration ne doit pas inventer de progression ni effacer une sauvegarde récupérable.

Définis une validation unique d'une fin de run : relancer un callback ou recharger la page ne donne pas deux fois les marques, l'honneur ou le trophée. Vérifie la cohérence entre progression générale, progression du vaisseau et chasse suspendue.

Ajoute une exportation/importation validée si elle est absente et utile au changement d'appareil ou au passage en version autonome. Vérifie type, version, taille et cohérence des données importées. N'annonce pas une synchronisation cloud qui n'existe pas.

## 11. Plan de tests et définition de « terminé »

Exécute les tests existants et ajoute les contrôles nécessaires au périmètre modifié. Au minimum :

1. Nouvelle partie → pont → équipement disponible → entraînement → destination → départ → scans utiles → combat → trophée → extraction → débriefing → trophée exposé → rechargement avec progression conservée.
2. Même chaîne avec une ancienne sauvegarde et une chasse suspendue ; relance après débriefing ; mort et reprise ; abandon puis nouvelle chasse.
3. Parcours accessible au clavier, à la manette et via les commandes tactiles prévues ; conflits de touches ; changement de périphérique ; focus et fermeture des panneaux.
4. Chargements d'assets, erreurs réseau, audio bloqué initialement, absence de clé API côté joueur, stockage refusé et retour après onglet inactif.
5. Niveau : raccords valides, portes cohérentes, collisions, occlusion, trajets accessibles, sorties après événements de boss, absence d'objectif derrière son propre verrou.
6. Campagne : tous les identifiants référencés existent ; tous les prérequis sont atteignables ; armes et trophées corrects ; fin et déverrouillage Elder ; chaque comportement majeur annoncé possède une preuve de fonctionnement.

Mesure les performances avant et après sur des environnements identifiés. Une cible de 60 images/seconde peut servir de budget de conception, mais pas de résultat déclaré sans mesure. Relève les temps de frame, chargements et mémoire de textures ; ne confonds pas poids compressé sur disque et mémoire utilisée après décodage.

Les tests automatisés peuvent vérifier de nombreuses règles ; ils ne remplacent pas l'évaluation visuelle et le jeu réel. Sépare test passé, test échoué et test non exécuté. Documente précisément les blocages d'environnement.

## 12. Distribution autonome, seulement après stabilisation

Préserve la version navigateur. Examine ensuite une version de bureau embarquant le jeu et ses assets : fonctionnement hors connexion lorsque possible, sauvegardes persistantes, résolution/fenêtre/plein écran, contrôleur, audio et lancement propre.

N'appelle pas « version autonome » une fenêtre qui charge seulement l'URL Vercel. Évalue Tauri ou une solution adaptée au dépôt sans imposer de migration de moteur. Pour Tauri avec Next.js, vérifie réellement la possibilité d'un export statique et les dépendances serveur avant d'appliquer une configuration. Les deux cibles doivent avoir des contrôles de build distincts.

N'intègre aucun secret ni environnement de développement dans le paquet. Garde les permissions minimales. Si l'environnement ne peut pas compiler ou tester la cible souhaitée, livre une configuration et des instructions honnêtes ; ne prétends pas fournir un exécutable vérifié. La distribution commerciale et les autorisations sur les ressources demandent leur propre validation avant publication.

Référence technique à relire : https://v2.tauri.app/start/frontend/nextjs/

## Livraison attendue

Livre des modifications de code et de données réellement intégrées, les migrations nécessaires, les assets associés, la matrice de contenu, le rapport de tests et un état de reprise documenté.

La priorité absolue reste un parcours complet et agréable, puis son extension cohérente à la campagne. Ne substitue ni un catalogue plus long, ni un habillage superficiel, ni un fichier exécutable à la profondeur du jeu.

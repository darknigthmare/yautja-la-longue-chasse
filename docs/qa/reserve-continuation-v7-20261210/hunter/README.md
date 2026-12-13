# Réserve V7 — chasseur Endgame et geste du filet

Passe finale complète : **160/160 assertions, 22 captures, 951 sources et 287 ressources inchangées**.

Exécution du 10 décembre 2026, **15:28:00.533–15:34:09.274 UTC** (16:28–16:34 à Paris). Durée totale : **368,741 secondes**, dont **272,864 secondes** pour la galerie des corps et du modulaire. Chromium **158.0.8127.0**, dix processus successifs. Le budget actuel de huit minutes couvre cette exécution froide avec environ 111 secondes de marge.

Le rapport brut est `report.json`. SHA256 : `55f2869768746f98937c5242c93db10aa35eef865813cc1bc187966688fc3687`. Son contenu est conservé sans modification. `motion-metrics.json` rassemble les mesures issues de ses observations RAF ; `artifact-sha256.json` protège les fichiers de ce dossier.

## Chemin réellement exercé

La fixture monte les composants de production EndgamePanel, EarthDuelScene et HunterRig. La capture Dune commence par le réducteur natif ; les actions ordinaires proviennent des vrais clics et raccourcis du panneau. La rencontre desktop reste continue jusqu’à la décision de capture vivante puis au relâchement natif. Aucun appel de progression du moteur n’est effectué par l’observateur d’animation.

Les contrôles portent sur l’armement, le lancer accepté, la récupération, le token du préfixe de commandes, les matrices réelles des bras et des mains, et la proximité entre les attaches du filet et les pixels décodés des mains natives ou des gants modulaires Rhino. Ils vérifient également la suspension sans rattrapage, le remontage sans rejouer un lancer, les armes rangées, le masque porté ou retiré, le dialogue natif, les six corps, le proxy Assassin, les deux ensembles d’équipement et le mouvement réduit sur mobile.

La cible Dune utilise le renderer commun ReserveHuntActorArtV5 ; sa provenance **generated-original / human-review-pending** est conservée. Le proxy anatomique Assassin reste explicitement déclaré. Ce passage navigateur ne vaut pas validation artistique humaine.

## Cas QA explicitement injectés

Les prérequis de campagne, les costumes et les équipements sont déclarés dans la fixture. La sauvegarde reste en mémoire. Un unique refus de confirmation est injecté pour observer l’interface de reprise ; le retry suivant exécute bien la commande du réducteur natif. Ce cas ne valide pas le véritable writer de sauvegarde. Un autre contrôle groupe deux commandes natives acceptées dans un seul rendu React afin de vérifier l’observation des préfixes coalescés.

Les cas indépendants de la galerie utilisent des navigateurs successifs pour libérer les textures. Aucune assertion ni aucun geste n’a été supprimé ; cette galerie ne représente pas une campagne continue. Le parcours GameClient complet, la préparation, la persistance réelle et l’admission en réserve restent hors de la portée de cette recette.

## Intégrité et lecture visuelle

Aucune exception JavaScript de page, erreur HTTP, ressource manquante, requête échouée ou terminaison Chromium. Le journal de diagnostic contient des messages de plateforme NETLINK/sandbox sans échec de la recette ; les catégories d’erreur suivies par le rapport sont toutes vides. Les 951 empreintes de sources exécutées et 287 empreintes de ressources servies ont été revérifiées à la fin ; aucune différence. Le serveur lit les fichiers de travail et, pour les ressources absentes du checkout, les blobs exacts du HEAD Git V6 déclaré dans le rapport. Il n’emploie aucun asset de substitution.

Captures utiles : `desktop-net-armed.png`, `desktop-net-flight-paused.png`, `desktop-net-recover.png`, `desktop-live-net-decision.png`, `body-gallery-body-assassin-proxy.png`, `modular-gallery-modular-rhino-bare.png`, `mobile-reduced-live-net-decision.png`. Les lire à leur échelle native. Toutes les 22 captures sont énumérées dans le rapport.

La passe repart d’un dossier temporaire neuf après la reconnexion de l’environnement. Les essais préliminaires interrompus ne sont pas agrégés à ce résultat. Leurs anciens fichiers temporaires ont été perdus lors du redémarrage ; les observations de diagnostic ne doivent pas être présentées comme des reçus bruts encore disponibles.

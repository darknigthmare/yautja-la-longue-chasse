# Biomask V3 — impacts, présence réseau et continuité des sorties

Date : 10 décembre 2026. Suite de la PR #319, après les cycles physiques V1 et la campagne/atelier V2.

## Comportement en jeu

Le biomask reste la même pièce lors du port, de la déconnexion, du rangement, du dépôt et de la récupération. Cette tranche raccorde ce cycle à trois systèmes qui avaient encore besoin de transmettre son état réel : les tirs humains de The Isles, la présence des autres chasseurs et deux sorties spécialisées de campagne.

### Tirs humains de The Isles

Les tireurs humains des systèmes People, Free et Reverse produisent une trajectoire en mètres, puis cherchent la première intersection avec les volumes de la cible. La dispersion utilise le générateur déterministe déjà présent. La couverture est vérifiée sur chaque intervalle de terrain traversé jusqu'au contact. Les dégâts de base, les cadences, la défense et les destinataires des attaques restent ceux de leurs systèmes ; le taux de réussite statistique change avec la dispersion spatiale et ne prétend pas reproduire l'ancienne probabilité scalaire.

Un contact sur la partie antérieure de la tête peut user le biomask effectivement porté. Le critère utilise la normale et l'orientation enregistrées au moment de l'impact. Tourner ensuite la caméra ou le chasseur ne réinterprète pas ce contact. Un impact derrière le crâne, au torse ou aux jambes peut blesser le chasseur sans endommager sa coque frontale. Les attaques visant un compagnon ne modifient pas le masque du joueur.

Les fenêtres d'esquive et de parade sont interrogées avant que la parade soit consommée par le système de défense commun. Les dégâts résiduels d'une parade ne produisent pas une deuxième collision avec le biomask. Un masque déconnecté mais encore physiquement sur le visage peut subir l'impact ; une pièce rangée ou au sol ne reçoit pas les tirs destinés au corps.

Les volumes debout sont enregistrés par rapport au rig natif, avec une conversion de 160 pixels par mètre. Le profil de collision reste une enveloppe de gameplay. Les poses sans volume de tête enregistré — saut, nage, escalade — utilisent une zone corporelle non localisée. Les morsures, pièges, gaz et dégâts de boss sans trajectoire précise conservent leurs dégâts de santé ; ils ne deviennent pas artificiellement des tirs à la tête.

À intégrité nulle, les fonctions du masque s'éteignent immédiatement et le retrait d'urgence commence. Le même tir ne peut plus interrompre immédiatement ce geste dans le bilan de santé de fin de tick. Un impact ultérieur, une action incompatible ou la mort peut toujours l'interrompre selon les règles physiques existantes. La pièce cassée reste récupérable et ne se répare pas en étant ramassée.

### Présence des autres joueurs

Le canal réseau du biomask complète le protocole de présentation existant. Il transmet une copie bornée de l'identité, de l'intégrité, de la localisation et de l'opération en cours. Les contrôles de session, de révision d'apparence, de séquence et d'horloge évitent de réappliquer un ancien message à un nouveau chasseur.

L'observateur peut lisser deux échantillons confirmés dans le même segment d'animation. Il ne peut pas extrapoler une déconnexion, un décrochage, un ramassage ou un redémarrage non reçu. Une pause du propriétaire fige son geste. L'arrivée tardive reçoit l'état physique connu ; le départ du pair libère sa représentation locale.

Un masque déposé possède ses propres coordonnées de terrain. Son image utilise la banque d'assets native de son propriétaire et un petit canevas privé. Le rendu de cet objet ne fait pas avancer l'animation du corps, la voix ou les optiques. Le budget reste de neuf peintres de corps distants/compagnons et de huit copies d'objets au maximum, dont la pièce locale. Aucun message cosmétique ne permet de récupérer, réparer ou transférer la pièce d'un autre joueur.

### Sauvegarde et sortie de The Isles

Une écriture n'est confirmée qu'après relecture exacte du texte enregistré. Une exception de quota, une écriture perdue silencieusement ou une relecture impossible conserve l'état à enregistrer et autorise une nouvelle tentative. Quitter ou rejouer passe par ce même contrôle.

En cas d'échec, la chasse reste ouverte et le dialogue indique que l'enregistrement n'a pas été confirmé. Le joueur peut réessayer, reprendre la chasse ou choisir explicitement de sortir sans enregistrer. Cette protection concerne les sorties contrôlées par l'interface ; elle ne garantit pas une écriture après une fermeture externe du navigateur ou un arrêt du processus.

Les données de biomask illisibles ou d'une version future restent conservées sans être transformées en pièce neuve. The Isles garde son profil propre et ne modifie pas l'inventaire de campagne.

### Expédition de capture et abordage depuis une route spatiale

Les deux hôtes utilisent le contrat de sortie V2 et la pièce de campagne. L'identité de départ, le dernier état physique et le résultat terminal sont enregistrés avec leur propre transaction de sortie. La réservation n'est pas prise en ouvrant simplement un briefing. Une récupération, un retrait ou une panne ne produit pas de nouvel exemplaire.

Dans l'abordage natif, la clé de checkpoint distingue les étapes physiques du biomask sans dépendre de chaque fraction de seconde de l'animation. Déconnexion, dépôt, ramassage et redémarrage peuvent ainsi provoquer une sauvegarde sans attendre le délai périodique de quinze secondes. Les anciennes reprises contenant déjà une usure sont importées ou réglées dans la même écriture que leur fin ou leur retrait.

## Fidélité et limites

La logique V1 des profils reste appliquée : raccords et fuite d'air pour la référence classique explicitement prévue ; aucun tuyau ni dégazage n'est ajouté automatiquement à un masque ouvert comme Feral. La transition de vision conserve le mode sélectionné et suit la disponibilité réelle des capteurs.

Les timings, seuils d'intégrité et enveloppes de collision sont des adaptations du jeu. Les tests techniques et les captures natives ne constituent pas une validation artistique plan par plan des films. Cette tranche ne fournit pas une nouvelle planche de sprites pour chaque masque, une collision découpée suivant chaque coque, ni une physique de projectile sur les objets déposés.

Le raccord durable spécialisé de cette tranche couvre l'expédition de capture V2 et l'abordage natif d'un contact de route. Les autres hôtes spécialisés conservent leur comportement existant ; ils ne sont pas déclarés intégrés à ce registre par ce document.

## Vérification

Les résultats exécutés, empreintes de sources, captures et limites de vérification sont réunis dans [le dossier V3](../../production/biomask-lifecycle-v3/README.md). Les preuves V1/V2 restent inchangées.

Principaux points d'entrée reproductibles :

- `tests/isles-shot-contact-v3.test.mjs` : trajectoires, corps, couverture et producteurs de tirs.
- `tests/isles-biomask-combat-v3.test.mjs` : impact réel, orientation, défense, casse et retour du profil.
- `tests/isles-biomask-profile-v3.test.mjs` : callbacks réels de sauvegarde/sortie et pannes d'écriture.
- `tests/isles-biomask-network-v3.test.mjs` : protocole, deux clients, ordre, reprise et objets distants.
- `tests/biomask-specialized-hosts-v3.test.mjs` : hôtes natifs, contrats de sortie et writer de campagne.
- `scripts/qa-isles-biomask-combat-v3.mjs` : recette de tirs d'un PNJ réel, rendu natif, sortie refusée, nouvelle tentative et rechargement du navigateur. Son exécution Chromium V3 reste non validée après arrêt du renderer ; les scénarios du moteur exécutés sous Node sont comptés séparément.
- `tsconfig.biomask-runtime-v3.json` : contrôle TypeScript du graphe runtime ciblé, hors vérification globale de `GameClient.tsx`.
- `tsconfig.biomask-models-v3.json` : contrôle plus restreint des nouveaux modèles avec leurs dépendances réelles. Les deux commandes TypeScript V3 ont été arrêtées avec le code 137 sans diagnostic et ne sont pas déclarées réussies.

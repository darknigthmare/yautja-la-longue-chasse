# SPEE 14 · Crues et contrats terrestres

## Première enquête

Dans le registre Terre, choisir le site 01 et **Démarrer · T-CT-01A**. Rejoindre le repère et poser la navette avec E. À pied, suivre la flèche du masque jusqu’à la piste de Lisle. Presser L à moins de 7,5 m en visant le repère. Pour le second indice, tourner vers l’est, activer la vision thermique avec T et presser L à nouveau. Revenir à la coque à pied ou demander le retour guidé avec R. Remonter avec E. Le registre accessible par Y présente le rapport et ouvre T-CT-01C.

Les 20 relevés libres restent accessibles indépendamment. Une enquête déjà terminée ne rapporte aucun second crédit. Une observation partielle ou une sortie sans remontée à bord ne valide aucun contrat.

## Qualifications locales

Les contrats reprennent les identifiants, les sites et les noms du classeur Terre, exportés dans `app/game/spee/data/earthRegister.json`. Les exercices adaptent les étapes de reconnaissance des sections 4 à 7 et 13.1 de *Terre, terrain de chasse* du 21 novembre 2026. Ils utilisent des repères géodésiques et une patrouille d’exercice. L’éléphant, le guide et Varga sont des traces à examiner. Aucun combat, décès, trophée ou déblocage de campagne ne découle de ces observations. Les conditions Blooded de la campagne, dont R2-M021 et R2-M023, restent intactes.

| Qualification SPEE | Sites | Accès |
| --- | --- | --- |
| Blooded | 01 à 06 | Entrée de l’exercice |
| Adjutant | 07 à 12 | 01A puis 01C, 02A puis 02B, enfin 06C sans image transmise |
| Elite | 13 à 18 | 09C et 10C puis 12C sans camouflage |
| Elder | 19 et 20 | 14C et 16A puis 18C sans image transmise |

Les 22 contrats fixes et une finale forment un dossier de 23 rapports. Le score d’honneur local ajoute 4 points par dépôt, 3 pour la discrétion et 2 sans camouflage. Un refus ou un abandon après engagement retire 2 points. Ce barème et les prérequis des trois épreuves sont des choix de conception du SPEE. Seules les épreuves ouvrent les qualifications. L’Indice global mesure séparément les images transmises, avec les seuils ARGOS existants. La mission Cleaner C3 au site 14 après 14C exige une sortie discrète et abaisse l’Indice de 12, sous réserve du plancher ARGOS de 40.

Le piège 19A exige un Indice de 80. La finale du site 20 suit le dossier à l’acceptation. Le retour de 19A mène à la relève d’ARGOS, celui de 17A à l’héritier. En leur absence, un pic d’Indice inférieur à 40 mène à la piste du puma et les autres parcours à la chasse libre. La cinquième branche Bad Blood dépend d’un fait de campagne encore absent du SPEE. Les variantes et le scénario Cleaner sont individualisés à partir des lignes groupées du classeur.

## Franchissement et refuge

Les sites 01, 02, 03, 05, 07, 08, 10 et 14 ont un cycle local de 49 à 96 secondes. Le compteur avance à pied à moins de 200 m du site actif. Le masque affiche la phase, sa durée restante, la profondeur maximale et la direction du refuge. Le canal se trouve environ 22 m au sud du repère d’atterrissage.

- Une alerte précède la montée. À 42 cm, la progression vers une eau plus profonde se bloque, même pendant un retour guidé. Si la crue surprend le joueur, il peut se dégager vers une zone moins profonde.
- Au-delà de 18 cm d’immersion, le camouflage se coupe. La vapeur du geyser au site 10 coupe aussi le thermique.
- Contourner par l’est ou entrer sous le refuge à 20 m à l’est et 22 m au sud du repère. Son rayon de 3 m protège de la surveillance. L pendant la crue permet d’attendre la décrue, masque alimenté et guidage interrompu. Les deux modes actifs s’éteignent et la batterie se recharge. Le temps de vol, la date et le cycle avancent une seule fois.
- La position, le maillage et le blocage utilisent le même profil. Les hauteurs du fond sont recalculées lors d’une modification du relief. Le modèle local est un exercice de franchissement, sans données hydrologiques réelles, prévision de marées ou dégâts de santé.

## Sauvegarde et contrôles

Le registre conserve sa clé et sa version 1. Le dossier optionnel contient les dépôts, les fautes et le pic d’Indice. Sur une ancienne sauvegarde sans historique des pics, la valeur initiale est l’Indice courant, au moins 60 si ARGOS est actif. Le temps écoulé de la sortie suffit pour reconstruire le niveau et la révision du passage à la reprise. La pause et le temps hors ligne sont sans effet. Une nouvelle sortie démarre son propre cycle. Le transfert d’expédition inclut les pièces du registre et les étapes en cours. Les contrôles vérifient les prérequis, l’absence de doublons, les étapes et la finale à l’acceptation.

Les tests ciblés de SYS03-R1-07 et SYS03-R1-08 se lancent avec `node --experimental-strip-types --test tests/spee-terre-orders.test.mjs`. Pour contrôler le parcours complet à travers l’interface hors ligne, utiliser `SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-enquete.mjs chemin/vers/SPEE.html`. La variable `SPEE_QA_CAPTURE` sélectionne le répertoire des captures.

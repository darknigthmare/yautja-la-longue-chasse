# HUD et interfaces de La Longue Chasse

Le réglage **Interface en chasse** propose **Biomask et gantelet** et **Classique · barres et minicarte**. Le choix est conservé dans la sauvegarde. La minicarte affiche les secteurs explorés, la position du joueur et le repère qu’il a posé. Le gantelet prend le relais du masque en vision directe. [Planche des glyphes et des deux affichages](interface.jpg)

| Ensemble | Graphismes du lot | Où les voir |
| --- | ---: | --- |
| HUD de chasse | 24 | Ressources du chasseur, vision, camouflage, chronomètre, minicarte, Medicomp, acquisition du Plasmacaster, perception du Gardien et gestes du rite |
| Salles du vaisseau | 7 | Pont, armurerie, archives, salle des trophées, infirmerie, entraînement et hangar. Les relevés du vaisseau, de la carte et du briefing se déplient au clavier et au toucher |
| Repères de terrain | 10 | Parvis du monde natal, dernière piste, atelier du masque, combistick au sol, mouvement du temple, ouvertures du Quatza-Rij en triade et en solo, appuis du mentor |
| Consoles et missions | 12 | Compte à rebours local des trois consoles de purge, équipes et balise du convoi, dossier d’Adjutant, pièces et voyants du Warp, danger du successeur et interférence de l’arène vivante |
| Guerre des clans | 5 | Détection, portée, contact visible, priorité de tir et camouflage de l’escouade en mode Assaut |
| Dialogue | 13 | Huit citoyens et cinq équipiers ont reçu les costumes prévus pour leur fenêtre de dialogue. [Les dix-huit interlocuteurs en jeu](../v200/portraits.jpg) |
| Table de charte | 5 | Quatre cadrans et un calque de remplissage. La bible propose réserves, coque, moral et fatigue. La charte utilise les réserves et la coque réelles du registre d’opérations, le moral de l’équipage et la fatigue du membre sélectionné. [Fiche des cadrans](../../../production/hud-modes-v208/cadrans-charte.md) |
| The PIT en équipe | 11 | Sept états de l’assistance, une plaque de soutien, un cadre de jauge et deux cellules réutilisables pour les trois profils d’équipe jouables |
| Manette tactique | 2 | Navigation et validation pour les commandes de terrain du RTS |

La [planche V208](modes.jpg) conserve la première livraison. La [suite et ses contrôles](../hud-v209/README.md) documentent le raccordement des trois kits et les missions complétées.

Chaque texture du lot figure dans l’[inventaire des 89 visuels](inventaire.json), avec son chemin en jeu, son fichier source, ses dimensions et son empreinte SHA-256. L’atlas de purge contient les dix chiffres. Les états de verrouillage et les marques rituelles reprennent le langage graphique du jeu. Les symboles dessinés pour cette adaptation n’ont pas valeur de transcription officielle de la langue yautja.

Les 18 graphismes du kit V200/V202 restent utilisés, dont le cadre de transmission, la roue du monde natal, les huit glyphes d’action et les sept objectifs. La campagne réutilise notamment le glyphe de parole pour les camarades et celui du scanner pour la lecture du masque. Les glyphes de portée et de perception traduisent les informations disponibles dans la simulation. La direction artistique suit le rouge du viseur, le bronze noirci et les incrustations d’os spécifiés par la bible. [Fiche d’interface V201–V203](../../ui-aaa-diegetique-v201.md) · [Présentation de la vision du Predator par IllFonic](https://blog.fr.playstation.com/?p=89333)

Les captures montrent les composants du jeu ouverts avec des sauvegardes ou des états de test. Les tenues des habitants et équipiers sont des créations du projet. Les PNG sources et les WebP des treize portraits restituent exactement les mêmes pixels. La comparaison image par image aux films et à *Predator: Hunting Grounds* reste ouverte. [Captures de chasse](../../../production/qa/evidence/hunt-hud-v208) · [Vaisseau, carte et briefing](../../../production/qa/evidence/interface-stations) · [Contrôle des repères](../../../production/qa/evidence/field-v208)

## Vérifications du premier lot V208

Le rapport consolidé compte 211 tests ciblés distincts réussis. Deux contrôles échouent également sur le commit de départ de la PR 234. L’un traverse le temple avant la sauvegarde M029/M031. L’autre attend une ancienne expression dans le code des dangers. Les 24 fichiers TypeScript et React modifiés passent la vérification syntaxique et sémantique par fichier. La compilation TypeScript de tout le dépôt a atteint la limite mémoire de l’environnement. [Rapport et empreintes des fichiers](../../../production/qa/evidence/campaign-hud-v208/verification-consolidee.json)

Chromium a affiché les deux HUD de chasse ainsi que le vaisseau, la carte et le briefing à 390 × 844 et 1440 × 900. Des scénarios ciblés vérifient les chiffres des consoles de purge, les déplacements des deux équipes, les voyants de l’établi Warp, l’alerte du successeur et le brouillage de l’arène vivante. Le parcours continu ville → The PIT → RTS → ville reste à valider. [Captures et résultats des missions](../../../production/qa/evidence/campaign-hud-v208)

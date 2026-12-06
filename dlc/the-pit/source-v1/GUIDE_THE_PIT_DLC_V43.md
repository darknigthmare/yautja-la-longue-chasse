# THE PIT — Guide des DLC V43

Cette livraison regroupe **18 packs détachables : 16 combattants jouables et 2 boss**, avec **36 secteurs liés par paires, 54 défis et 54 cosmétiques**. Chaque dossier contient le personnage ou boss et ses ressources existantes, un panorama original partagé entre deux secteurs, trois défis, un titre, une bannière et un cadre de profil, ainsi que ses textes de présentation et de continuité.

**Le jeu doit recevoir la mise à jour V43 pour détecter ces dossiers.** Un pack complet et reconnu rend son contenu disponible. En son absence, le combattant et les stages concernés apparaissent en silhouette noire et restent non sélectionnables. Un dossier incomplet ou incompatible ne suffit pas à débloquer le contenu.

**Installation sur PC**

Cette mise à jour s’applique à une installation PC complète V41, V42 ou V43. Elle ajoute aussi les ressources V42 nécessaires aux anciennes arènes. Les éditions plus anciennes ou plus récentes sont refusées pour éviter une mise à jour inadaptée.

1. Ferme le jeu et ouvre le dossier qui contient réellement `Yautja-La-Longue-Chasse.exe` et son dossier `resources`.
2. Extrais les fichiers de la mise à jour V43 dans ce dossier. `INSTALLER_MISE_A_JOUR_THE_PIT.cmd`, `RESTAURER_VERSION_PRECEDENTE.cmd` et le dossier `PIT_DLC_UPDATE` doivent se trouver **au même niveau que l’exécutable**.
3. Lance `INSTALLER_MISE_A_JOUR_THE_PIT.cmd` et attends le message de fin. Le programme conserve une sauvegarde du moteur précédent pour permettre sa restauration.
4. Extrais les packs souhaités dans `DLC/ThePIT`, à partir de ce même dossier du jeu. Garde le nom et le contenu de chaque dossier `pit-…`. Par exemple, le manifeste de Jungle Hunter doit se trouver à `DLC/ThePIT/pit-jungle-hunter/manifest.json`.
5. Lance le jeu, ouvre **THE PIT**, puis utilise **Actualiser les packs**. Si les 18 dossiers sont installés et valides, le compteur affiche **18 / 18 packs installés**. Tu peux aussi n’installer qu’une partie de la collection.

| Élément | Emplacement par rapport au dossier du jeu |
|---|---|
| Exécutable | `Yautja-La-Longue-Chasse.exe` |
| Installation de la mise à jour | `INSTALLER_MISE_A_JOUR_THE_PIT.cmd` |
| Restauration du moteur précédent | `RESTAURER_VERSION_PRECEDENTE.cmd` |
| Données de la mise à jour | `PIT_DLC_UPDATE/` |
| Exemple de pack installé | `DLC/ThePIT/pit-jungle-hunter/manifest.json` |

**Pour un duel normal, installe au moins deux combattants jouables distincts.** THE PIT conserve la règle V42 qui interdit de choisir le même personnage pour les deux côtés. Un seul pack jouable permet de consulter son contenu, mais ne fournit pas à lui seul un adversaire de duel. Pour relever un défi de boss, il suffit du pack de ce boss et d’au moins un combattant jouable installé.

Si un pack reste noir, vérifie d’abord que la mise à jour a abouti, puis que `manifest.json` et `assets` se trouvent directement dans son dossier `pit-…`. Évite un niveau de dossier supplémentaire tel que `DLC/ThePIT/pit-jungle-hunter/pit-jungle-hunter/`. Réextrais le pack complet si nécessaire, puis actualise dans THE PIT.

**Les 18 packs et leurs deux secteurs**

Les deux colonnes de lieux ci-dessous donnent les noms exacts du catalogue livré. Chaque paire possède son propre panorama original et son raccord de décor.

| Combattant ou boss | Dossier dans `DLC/ThePIT` | Premier secteur | Second secteur | Accès du personnage |
|---|---|---|---|---|
| Jungle Hunter | `pit-jungle-hunter` | Sous-bois du bivouac | Ravine du piège | Tous les modes existants* |
| City Hunter | `pit-city-hunter` | Toit des antennes | Toit des conduites | Tous les modes existants* |
| Scar | `pit-scar` | Autel des initiés | Galerie des marques | Tous les modes existants* |
| Celtic | `pit-celtic` | Salle du duel | Seuil des blocs mobiles | Tous les modes existants* |
| Wolf | `pit-wolf` | Collecteur de Gunnison | Chambre des vannes | Tous les modes existants* |
| Feral | `pit-feral-hunter` | Clairière des trappeurs | Lisière du bourbier | Tous les modes existants* |
| Berserker | `pit-berserker` | Camp des trophées | Aire de la navette | Tous les modes existants* |
| Falconer | `pit-falconer` | Prairie du duel | Lisière du guetteur | Tous les modes existants* |
| Scarface | `pit-scarface` | Toit de Neonopolis | Passerelle Borgia | Tous les modes existants* |
| Valkyrie | `pit-valkyrie` | Grève des drakkars | Parvis du grand hall | Tous les modes existants* |
| Witch | `pit-witch` | Sentier des mégalithes | Clairière des peaux | Tous les modes existants* |
| Enforcer | `pit-enforcer` | Lisière de la traque | Carrière abandonnée | Tous les modes existants* |
| Tracker | `pit-tracker` | Piste de rabattage | Enclos de la meute | CPU, local, entraînement |
| Greyback | `pit-greyback` | Galerie des prises | Sas de l’ancien | CPU, local, entraînement |
| Theta | `pit-theta` | Rampe du vaisseau | Soute des prélèvements | CPU, local, entraînement |
| Machiko Noguchi | `pit-machiko-noguchi` | Enclos de Ryushi | Quai colonial | CPU, local, entraînement |
| Warlord | `pit-kok-warlord` | Vestibule des captifs | Cercle du Warlord | Adversaire uniquement |
| Stone Heart | `pit-stone-heart` | Couloir d’augmentation | Chambre de contention | Adversaire uniquement |

\* Les douze premiers combattants conservent leurs accès à **Versus CPU, Versus local, Entraînement, Arcade, Circuit et Descente**. Les adversaires et arènes imposés par les parcours doivent eux aussi disposer de leurs packs requis. Installer un seul de ces combattants ne garantit donc pas l’accès à un parcours entier.

**Tracker, Greyback, Theta et Machiko Noguchi** restent limités à CPU, local et entraînement. Leurs packs ajoutent les lieux et défis d’exhibition décrits ici ; aucune nouvelle chronique Arcade, Circuit ou Descente n’est annoncée.

**Warlord et Stone Heart restent des boss adversaires.** Installer leurs packs donne accès à leurs rencontres et à leurs arènes, sans les ajouter aux personnages contrôlables dans la sélection normale. Pour les affronter directement, explore leur pack et utilise **Relever le défi**.

Les secteurs DLC se choisissent librement en CPU, local et entraînement. Arcade, Circuit et Descente gardent les lieux prévus par leurs parcours.

**Passer d’un secteur à l’autre**

Sélectionne le premier secteur d’un pack pour utiliser son **Parcours lié**. Le parcours peut être désactivé pour conserver un duel sur un seul secteur. Le second secteur reste aussi sélectionnable séparément.

Avec le parcours actif, une projection réussie près d’une limite emmène les deux combattants dans le second secteur. Il y a un seul passage par manche, puis un retour au premier secteur à la manche suivante. Le passage ne donne aucun dégât de décor supplémentaire. Les deux scènes doivent être disponibles avant le départ.

**Gagner les défis et équiper les cosmétiques**

Ouvre **Les packs THE PIT · personnages, lieux et défis**, choisis un pack dans **Explorer un pack**, puis clique sur **Relever le défi**. Ce bouton prépare un nouveau match CPU dans le premier secteur du bon pack et active le parcours lié. Pour un pack jouable, il choisit son combattant côté joueur et un adversaire distinct disponible. Pour un pack de boss, il place le boss en face de ton combattant disponible.

**Chaque défi exige une victoire finale dans l’un des deux secteurs de son propre pack.** Une victoire ailleurs ne suffit pas. Pour un pack jouable, tu dois jouer ce personnage ; pour un pack de boss, tu dois battre ce boss. Plusieurs défis peuvent être accomplis au cours du même match si toutes leurs conditions sont réunies.

| Type de défi | Ce qui est réellement compté |
|---|---|
| Victoire | Gagner le match complet, avec le personnage ou contre le boss requis. |
| Match parfait | Gagner tout le match sans perdre de vie ni concéder de manche. |
| Limite de temps | Gagner dans le nombre indiqué de secondes actives de simulation, toutes manches comprises. Les objectifs vont de 80 à 120 secondes. |
| Touches de technique | Atteindre le nombre demandé d’impacts de technique causant des dégâts, puis gagner. Une activation ou un effet de marquage seul ne compte pas. |
| Projections | Réussir le nombre demandé de projections, puis gagner. |
| Contres | Faire confirmer les impacts de la technique de contre du personnage, puis gagner. Une garde ordinaire ne compte pas comme ce contre. |

Le bouton de défi fournit le parcours direct en CPU. Tu peux aussi réussir les défis dans un nouveau match CPU préparé manuellement, avec le personnage, l’adversaire et la scène requis. **Les matchs locaux à deux joueurs, l’entraînement, les replays et les matchs repris en cours ne débloquent pas ces récompenses.**

Chaque défi débloque un élément de présentation : **titre, bannière ou cadre de profil**. Les déblocages sont sauvegardés avec le profil ; les éléments s’équipent depuis la collection du pack pour la session. Les trois emplacements sont globaux : un titre, une bannière et un cadre. Les récompenses de boss peuvent donc être portées par un combattant jouable. Ils n’ajoutent ni santé, ni dégâts, ni portée, ni arme, ni monnaie, ni progression de campagne.

**Retirer, remettre ou restaurer**

Pour désinstaller un pack, ferme le jeu et déplace son dossier `pit-…` hors de `DLC/ThePIT`. Relance THE PIT et actualise. Le personnage, ses arènes et ses cosmétiques deviennent indisponibles ; la progression sauvegardée reste conservée. Remettre le dossier complet puis actualiser rend le contenu de nouveau accessible. Les déblocages acquis ne sont pas remis à zéro par ce retrait.

La progression et les replays restent enregistrés lorsqu’un pack manque. Un combat, une reprise ou un replay qui exige ce contenu reste bloqué jusqu’à sa réinstallation.

Pour revenir au moteur précédent, ferme le jeu et lance `RESTAURER_VERSION_PRECEDENTE.cmd` depuis le dossier de l’exécutable. Ce programme utilise la sauvegarde du moteur créée lors de la mise à jour et conserve les sauvegardes de partie ainsi que les dossiers DLC. L’ancien moteur peut ne pas savoir utiliser les nouveaux packs ; la restauration ne rend pas une ancienne version compatible DLC.

**Identité des œuvres et limites de cette version**

Les panoramas ont été créés pour THE PIT. Les lieux, raccords, dimensions et scénarios d’exhibition sont des adaptations au combat latéral ; ils ne constituent pas des reproductions image par image des films, jeux ou comics. Le catalogue distingue les cadres attestés et les pièces ou jonctions inventées. Par exemple, la pyramide antarctique et son initiation viennent bien d’[Alien vs. Predator](https://www.20thcenturystudios.com/movies/alien-vs-predator), tandis que les deux compositions propres à Scar et à Celtic sont originales.

Les dessins, animations et techniques des combattants reprennent le lot V42 existant. Les actions qui n’ont pas d’animation complète conservent leur pose de repli. Cette livraison ajoute les packs, les scènes, les raccords et les défis ; elle ne prétend pas produire un nouvel ensemble complet d’animations ou corriger tout l’arsenal canonique.

- **Jungle Hunter :** le kit de jeu actuel utilise un disque et un combistick. Il conserve donc un écart avec l’identité d’arsenal du chasseur de 1987, dont la [présentation officielle NECA](https://store.necaonline.com/products/predator-ultimate-jungle-hunter-7-scale-action-figure) sert de référence.
- **Valkyrie :** les rivages, drakkars et grand hall sont des lieux originaux fondés sur son inspiration nordique. Sa présentation officielle associe le personnage au [marteau nordique à deux mains](https://blog.playstation.com/2021/02/16/new-year-new-mode-new-content-for-predator-hunting-grounds/), alors que le kit V42 conserve sa lance.
- **Witch :** les mégalithes et la clairière sont des créations originales inspirées de la Britannia antique de sa [biographie officielle IllFonic](https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352). Cette source présente des drones jetables ; le gameplay V42 conserve son projectile à collet. Un drone dessiné dans un décor n’ajoute pas une commande de drone.
- **Tracker, Greyback et Machiko :** les chiens, le silex et les armes à feu présents dans leur identité ou leur présentation ne deviennent pas de nouvelles actions jouables. La continuité comics de Machiko s’appuie sur les [recueils officiels Dark Horse](https://digital.darkhorse.com/books/9bb496a44e944fcda26662b44db247be/aliens-vs-predator-the-essential-comics-volume-1) ; les plans des enclos et du quai de Ryushi restent recomposés.
- **Theta et Enforcer :** les installations proposées sont originales. Certaines anciennes pages NECA et les pages Marvel citées dans le catalogue sont restées inaccessibles lors de la revue ; elles ne justifient aucune certification visuelle de ces décors.
- **Stone Heart :** sa capture, ses augmentations et son conditionnement par Borgia sont attestés par la [fiche officielle NECA](https://store.necaonline.com/products/predator-7-scale-action-figure-concrete-jungle-stone-heart-predator). Le couloir et la chambre de contention du pack sont de nouvelles compositions fondées sur cette origine.

Les références et contrôles de fichiers ne constituent pas une validation sur matériel Windows. **L’essai final de l’installation et du jeu sur un PC Windows réel reste à effectuer.**

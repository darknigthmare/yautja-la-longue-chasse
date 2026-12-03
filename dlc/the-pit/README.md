# THE PIT — Packs de combattants

**Arid Ermit Yautja et Yautja Mutated sont inclus dans le jeu de base.** Tu peux les opposer en duel contre le CPU, en versus local ou en entraînement avec un dossier de DLC vide. Arid Ermit Yautja combat au **Cercle Ambre** et Yautja Mutated au **Cercle Sang**. Chacun a son défi de victoire contre le CPU et son titre à gagner. Leurs ressources sont livrées [avec le jeu](../../public/game/the-pit/base/).

![Sélecteur de The PIT sur un profil neuf avec Arid Ermit Yautja et Yautja Mutated disponibles et aucun DLC installé](roster-jeu-de-base.webp)

Les 199 autres combattants ont chacun un DLC installable séparément. Les fiches de la sélection donnent les lieux, les sources, les défis et les récompenses de chaque personnage.

| Distribution | Combattants | Secteurs sélectionnables | Défis | Récompenses |
| --- | ---: | ---: | ---: | ---: |
| Jeu de base | 2 | 2 | 2 | 2 |
| DLC historiques V43, dont Warlord et Stone Heart | 18 | 36 | 54 | 54 |
| Autres DLC | 181 | 181 | 181 | 181 |
| **Total** | **201** | **219** | **237** | **237** |

Chaque pack V43 contient un panorama partagé par deux secteurs voisins et trois défis propres au personnage. Les 181 autres DLC fournissent chacun un portrait de sélection, la fiche des variantes et techniques, un duel contre le CPU et un titre à gagner. Ces duels utilisent les mouvements et décors du jeu installé. Plusieurs personnages peuvent donc combattre dans le même lieu.

### Créations du projet et première édition

Les deux combattants inclus sont les Yautja identifiés comme créations originales de *La Longue Chasse* dans les [fiches de provenance](../../app/game/systems/pitFidelityV91.ts). **Amengi female**, également introduite en V56, figure parmi les DLC en tant qu’invitée. Le [registre du contenu de base](../../app/game/data/pitBaseRoster.json) donne les identifiants distribués avec le jeu.

La [première édition](../../app/game/systems/pitFirstEdition.ts) désigne les 12 combattants qui ont accès aux parcours Arcade, Circuit et Descente. Le tableau V43 ci-dessous les regroupe avec les quatre extensions Tracker, Greyback, Theta et Machiko Noguchi, puis les deux boss. Les 180 identités au préfixe `user-` proviennent des collections de visuels importées. Elles se retrouvent par identifiant dans le [catalogue des combattants et de leurs lieux](../../app/game/systems/pitDlcCatalogue.generated.json).

![Les dix-huit panoramas des packs de THE PIT](APERCU_18_DECORS_THE_PIT.jpg)

## Installer un combattant dans le navigateur

Une première visite donne accès aux deux combattants de base. Depuis le sélecteur, ouvre **Options, packs & parcours**, puis **Combattants, DLC et défis**. Dans **Explorer un combattant**, choisis un DLC et clique sur **Installer ce DLC**. Le navigateur télécharge et vérifie le manifeste et les ressources avant de débloquer le combattant et ses secteurs. Le choix est conservé dans ce navigateur. **Retirer ce DLC** reverrouille son contenu et conserve les récompenses déjà gagnées.

Avec une sauvegarde de campagne, **Ton Yautja** reste une case personnelle supplémentaire pour le duel, le versus local et l’entraînement. L’avatar porte sa tenue de campagne et peut affronter un combattant de base sans installer Jungle Hunter.

## Installer un ou plusieurs packs sur PC

1. Utilise une édition PC construite avec **la prise en charge des packs THE PIT**. Dans le menu **Jeu → Dossier des DLC The PIT**, ouvre le dossier d’installation. Les packs sont disponibles dans le [répertoire des packs](../../public/game/dlc/the-pit/).
2. Copie chaque dossier `pit-…` souhaité, avec son `manifest.json` et son sous-dossier `assets`, dans `DLC/ThePIT/` à côté de l’exécutable. Crée ces deux répertoires si nécessaire. Pour ajouter City Hunter au roster de base, copie uniquement `pit-city-hunter`.
3. Dans la sélection de THE PIT, choisis **Actualiser les packs**. Pour jouer un défi de boss, installe le boss et affronte-le avec un combattant du jeu de base ou un autre combattant disponible. Pour retirer un pack, déplace son dossier hors de `DLC/ThePIT/` et actualise la sélection. Si le dossier manque ou échoue au contrôle, le personnage et les secteurs propres au pack apparaissent en silhouette et leur sélection est bloquée. Un lieu d’extension partagé reste accessible tant qu’au moins un pack associé est installé. Les huit arènes de première édition, les deux exhibitions du jeu de base et leurs décors restent accessibles.

Les silhouettes des combattants optionnels sont fournies avec le jeu. Voici la sélection avant et après le retrait du dossier Jungle Hunter.

![Dans le sélecteur, Jungle Hunter passe du portrait à sa silhouette noire. City Hunter reste disponible.](selection-avec-et-sans-pack.webp)

Le chemin complet d’un manifeste installé ressemble à `DLC/ThePIT/pit-wolf/manifest.json`. Si le pack reste verrouillé, vérifie ce chemin et recopie le dossier entier. Le catalogue contrôle la taille et l’empreinte des fichiers.

Le mode **Chasse coordonnée** reprend l’exhibition en équipe de la branche de personnalisation. Installe les quatre packs Tracker, Falconer, Scar et Celtic. Le jeu vérifie les deux combattants actifs et les deux réserves à l’ouverture du mode et au lancement du combat.

### Préparer un ZIP depuis Git

Depuis la racine du dépôt, sur le commit qui contient les packs, cette commande crée un ZIP installable avec **deux** dossiers de combattants. Extrais son contenu dans `DLC/ThePIT/`. Pour constituer un pack individuel, conserve un seul nom de dossier en fin de commande.

```sh
git archive --format=zip --output=the-pit-duel.zip HEAD:public/game/dlc/the-pit pit-jungle-hunter pit-city-hunter
```

## Les 183 duels associés aux arènes du jeu

La recherche par `fighterId` dans le [catalogue des packs](../../app/game/systems/pitDlcCatalogue.generated.json) donne pour chaque personnage son secteur de duel (`stageIds`), le décor chargé (`runtimeArenaId`), le motif de l’association (`continuityNote`) et les sources disponibles (`sourceUrls`). Par exemple, `user-ahab` mène au terrain « LV-223 — traces de l’expédition ».

| Lien entre le personnage et le terrain | Duels | Exemple |
| --- | ---: | --- |
| Cadre partagé issu d’une œuvre | 90 | Ahab sur LV-223, dans le cadre de *Fire and Stone* |
| Adaptation latérale dédiée | 4 | Bad Blood dans les Pine Barrens du New Jersey |
| Terrain d’exhibition original | 88 | Arid Ermit Yautja au Cercle Ambre |
| Tenue associée à un lieu commun de son jeu | 1 | Emissary dans Overgrowth, décor de *Predator: Hunting Grounds* |

Les deux duels inclus et les 181 duels de cette série de DLC se répartissent sur **61 décors du jeu**. Les sources d’un pack peuvent attester un lieu ou une époque. La fiche précise les éléments recomposés pour le combat de profil. Trois exhibitions utilisent l’arène commune de THE PIT faute de lieu individuel établi.

## Les 18 packs historiques et leurs secteurs

Chaque ligne correspond à un dossier installable. **Warlord et Stone Heart sont jouables** en duel contre le CPU, en versus local et en entraînement lorsque leur pack est installé. Leurs défis demandent de les affronter avec un autre combattant.

| Combattant | Premier secteur | Second secteur | Dossier |
|---|---|---|---|
| Jungle Hunter | Sous-bois du bivouac | Ravine du piège | [pit-jungle-hunter](../../public/game/dlc/the-pit/pit-jungle-hunter/) |
| City Hunter | Toit des antennes | Toit des conduites | [pit-city-hunter](../../public/game/dlc/the-pit/pit-city-hunter/) |
| Scar | Autel des initiés | Galerie des marques | [pit-scar](../../public/game/dlc/the-pit/pit-scar/) |
| Celtic | Salle du duel | Seuil des blocs mobiles | [pit-celtic](../../public/game/dlc/the-pit/pit-celtic/) |
| Wolf | Collecteur de Gunnison | Chambre des vannes | [pit-wolf](../../public/game/dlc/the-pit/pit-wolf/) |
| Feral | Clairière des trappeurs | Lisière du bourbier | [pit-feral-hunter](../../public/game/dlc/the-pit/pit-feral-hunter/) |
| Berserker | Camp des trophées | Aire de la navette | [pit-berserker](../../public/game/dlc/the-pit/pit-berserker/) |
| Falconer | Prairie du duel | Lisière du guetteur | [pit-falconer](../../public/game/dlc/the-pit/pit-falconer/) |
| Scarface | Toit de Neonopolis | Passerelle Borgia | [pit-scarface](../../public/game/dlc/the-pit/pit-scarface/) |
| Valkyrie | Grève des drakkars | Parvis du grand hall | [pit-valkyrie](../../public/game/dlc/the-pit/pit-valkyrie/) |
| Witch | Sentier des mégalithes | Clairière des peaux | [pit-witch](../../public/game/dlc/the-pit/pit-witch/) |
| Enforcer | Lisière de la traque | Carrière abandonnée | [pit-enforcer](../../public/game/dlc/the-pit/pit-enforcer/) |
| Tracker | Piste de rabattage | Enclos de la meute | [pit-tracker](../../public/game/dlc/the-pit/pit-tracker/) |
| Greyback | Galerie des prises | Sas de l’ancien | [pit-greyback](../../public/game/dlc/the-pit/pit-greyback/) |
| Theta | Rampe du vaisseau | Soute des prélèvements | [pit-theta](../../public/game/dlc/the-pit/pit-theta/) |
| Machiko Noguchi | Enclos de Ryushi | Quai colonial | [pit-machiko-noguchi](../../public/game/dlc/the-pit/pit-machiko-noguchi/) |
| Warlord (boss) | Vestibule des captifs | Cercle du Warlord | [pit-kok-warlord](../../public/game/dlc/the-pit/pit-kok-warlord/) |
| Stone Heart (boss) | Couloir d’augmentation | Chambre de contention | [pit-stone-heart](../../public/game/dlc/the-pit/pit-stone-heart/) |

## Origine du contenu

Les 18 manifestes et leurs 188 fichiers de jeu reprennent les octets de `THE_PIT_DLC_V1_18_PACKS.zip`, livré le 20 septembre 2026. Son empreinte SHA-256 est `8cf818c10bb4049ebcf3546d985a74f080c2dc4eaa5e30a256b58af1a3991241`. La mention V42 dans les notices individuelles désigne les dessins et mouvements historiques de ce lot. La compatibilité du moteur PC dépend de la version du jeu qui intègre le lecteur de packs.

## Mettre les packs à jour après un changement du roster

Depuis un checkout du dépôt qui contient les portraits de sélection, exécute ces commandes après avoir modifié un combattant, ses variantes ou son arène associée.

```sh
node scripts/prepare-pit-roster-packs.mjs
node scripts/prepare-pit-dlc-silhouettes.mjs
node scripts/prepare-pit-dlc-web.mjs
node scripts/prepare-pit-roster-packs.mjs --check
node --test tests/pit-dlc-roster-coverage.test.mjs
```

La première commande relit les registres utilisés par le sélecteur. La deuxième reconstruit les silhouettes depuis les poses de référence. La troisième contrôle les fichiers installés et publie leur état pour la version web. Sur PC, le jeu contrôle directement les dossiers présents à côté de l’exécutable.

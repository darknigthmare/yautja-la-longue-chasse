# PREY — La Chasse de 1719

Ce dossier conserve l’import historique V0.6 et les sources de son raccordement local/PC. L’import initial (#123) était volontairement non activé ; son [README historique](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/843c3e21a7a7f4f7e23facdeff85818a2e623f84/dlc/prey-2022/README.md), blob `ec08ef0c58a80b5aa7e5821196713b65d2469900`, reste la référence de cette étape. Les archives, empreintes et rapports antérieurs gardent leur portée d’origine.

Le DLC propose **22 chapitres avec Naru et Taabe** et **15 avec le Feral Predator**. Le moteur, les objectifs et la progression partent de la V0.6. Le dossier [archives](archives/) rassemble les six ZIP d’origine, de la V0.1 à la V0.6, avec leurs empreintes.

## Jouer depuis le Mausolée

Lancer le jeu avec `npm run dev` ou utiliser la version PC préparée par `npm run build:desktop`. La préparation du DLC fait partie de ces commandes. Dans une partie de rang **Young Blood** ou supérieur, entrer au **Mausolée des Grandes Chasses**, approcher le piédestal **Prey** dans la première galerie, examiner le masque, puis choisir **Lancer la chronique**. Le bouton **Revenir au piédestal** ramène le chasseur à sa position. L’aperçu du menu sans chasseur permet de visiter la galerie.

À la manette, LT/L2 rappelle le tomahawk. RT/R2 appelle Sarii avec Naru ou active le bouclier avec le Feral. Vue/Select ramène le joueur au piédestal.

Les deux campagnes conservent leurs checkpoints dans la sauvegarde PREY propre au chasseur. Le Mausolée affiche la chronique terminée lorsque les 22 identifiants humains et les 15 identifiants Feral figurent dans cette sauvegarde. La préparation écrit uniquement le lecteur et ses ressources dans `public/game/dlc/prey-1719/`, puis publie `installed.json` en dernier (`id: prey-1719`, version `0.6.0`, entrée `index.html`, schéma de sauvegarde `6`). L’hôte ne l’active qu’après lecture de ce descripteur valide, en développement, sur localhost ou avec le protocole PC `yautja:`. Les sources historiques et la copie publique générée restent exclues de Vercel ; la présence des archives ne crée donc aucun bouton jouable sur le site public.

Avant le lancement, le Mausolée doit enregistrer le propriétaire du chasseur, la chronique, la galerie et les coordonnées de retour. Un refus ou une exception d’écriture empêche le démarrage. La suspension de l’hôte gèle la même iframe ; la fermeture du lecteur revient au piédestal, sans transformer une consultation en victoire ni accorder un trophée de campagne.

## Personnages, animaux et décors

La [planche des 33 sprites et trois accessoires](qa/PLANCHE_SPRITES_PREY.webp) montre les personnages, les animaux et les indices de piste. Le Feral masqué réutilise ses animations de repos et de marche du jeu. Les poses originales de Naru, Taabe et de la faune sont détaillées dans [l’inventaire graphique](qa/SPRITES_PREY.md). Les [planches et dessins sources](art-source/) permettent de retravailler les silhouettes.

Les [captures en jeu](qa/APERCU_EN_JEU.jpg) montrent la clairière brûlée, la rivière, Taabe à cheval et le bourbier final. Les 37 chapitres se partagent [quinze décors](SCENERY.md), avec une version diurne du bourbier pour H07 et une version nocturne pour le duel final.

La piste aux bisons, les Bois rouges, le camp ravagé et l’arbre du cougar disposent de leurs propres vues. La [planche de captures des accessoires](qa/ACCESSOIRES_EN_JEU.jpg) montre le piège en fer, les cages, la loge, la tente des voyageurs et la fleur orange de Naru. Le carreau du Feral s’oriente dans le sens de son tir.

## Jouer hors ligne

Télécharger [le jeu autonome](distribution/PREY_1719_JOUABLE.zip), extraire `PREY_1719_PORTABLE.html` et l’ouvrir dans un navigateur. Les deux campagnes et les sprites sont inclus dans ce fichier.

Pour reconstruire le même HTML depuis les sources, exécuter cette commande à la racine du dépôt avec la version Node du projet.

```sh
node dlc/prey-2022/tools/export-portable.mjs
```

Ouvrir ensuite `dlc/prey-2022/.generated/PREY_1719_PORTABLE.html` directement dans un navigateur. Ce fichier embarque le moteur, les chapitres, les icônes et les sprites. Les boutons d’export et d’import du menu Campagnes permettent de transporter une progression. Le mode autonome a sa propre sauvegarde.

## Vérifier le parcours jouable

Après `npm ci`, exécuter les tests de l’hôte. La recette navigateur utilise également le paquet Python `playwright` et un Chromium installé (`python -m playwright install chromium` ou un exécutable existant). La recette utilise le composant React du Mausolée, le moteur Canvas, un stockage de test et une partie autorisée. Pour sélectionner un Chromium déjà installé, renseigner `PREY_CHROMIUM` avec le chemin de son exécutable.

```sh
node --experimental-strip-types --test tests/mausoleum.test.mjs tests/prey-mausoleum.test.mjs tests/desktop-protocol.test.mjs
node --test dlc/prey-2022/tools/test-sprites.mjs dlc/prey-2022/tools/qa-scenery.mjs dlc/prey-2022/tools/test-props.mjs
python3 dlc/prey-2022/tools/qa-playable.py
python3 dlc/prey-2022/tools/qa-opening-chapters.py
```

### Vérification du raccordement du 3 décembre 2026

La nouvelle recette utilise le vrai composant du Mausolée et les vrais documents du lecteur. Ses prérequis Ancient/aperçu sont synthétiques et isolés. Le mode Next utilise la route locale existante `/visual-qa-v90`, ouverte uniquement par deux flags du processus serveur ; aucune query ou sauvegarde ne peut ouvrir cette route en production.

```sh
node dlc/prey-2022/tools/prepare-runtime.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/mausoleum.test.mjs tests/prey-mausoleum.test.mjs tests/mausoleum-dlc-packaging-20261203.test.mjs
# Sur un serveur Next déjà compilé et démarré avec les deux flags locaux :
MAUSOLEUM_DLC_QA_URL=http://127.0.0.1:4174/visual-qa-v90 CHROMIUM_EXECUTABLE=/chemin/chromium node scripts/qa-mausoleum-dlc-20261203.mjs
```

Flags du serveur local : `YAUTJA_LOCAL_VISUAL_QA_V90=1` et `YAUTJA_LOCAL_MAUSOLEUM_DLC_QA_20261203=1`. Sans eux, et toujours sur Vercel, la route reste fermée. Les rapports et captures de cette recette vont dans `outputs/qa-mausoleum-dlc-20261203/` ou le dossier `MAUSOLEUM_DLC_QA_OUTPUT`. Les fichiers générés, leurs tailles et SHA256, le BUILD_ID et les scripts Next servis sont contrôlés séparément. Voir [le protocole complet](../../docs/qa/mausoleum-dlc-integration-20261203.md).

Ces commandes décrivent la vérification à effectuer ; elles ne constituent pas une attestation PASS du composite courant. La validation des 37 chapitres joués intégralement, d’un exécutable Windows et de la fidélité artistique plan par plan reste distincte. Les visuels adaptent le film à la caméra 2D et ne sont pas certifiés 1:1 par cette intégration technique.

## Sources historiques de la V0.6

- `v0.6.0/` : **55 fichiers originaux inchangés**, dont `SHA256SUMS.txt`.
- `tools/rebuild.py` : reconstitue les deux doublons générés (`src/prey-content-v06.json` et `JOUER_PREY_DLC_V0_6_PORTABLE.html`) sans téléchargement ni dépendance tierce.
- `.generated/PREY_DLC_V0_6/` : **57 fichiers** après reconstruction, identiques octet par octet aux fichiers de l'archive d'origine. Ce dossier est ignoré par Git.
- `IMPORT_VERIFICATION.json` : périmètre, provenance et vérifications de cet import, distincts des rapports historiques.

Archive source : `Yautja_PREY_1719_DLC_v0.6.0.zip`, 158419 octets ; SHA-256 `2f07386d1b7ceb4954d1dc88d9a08140b6a9f14907dc5f7648162fb951b5349c`. Les métadonnées/compression du ZIP ne sont pas recréées : la garantie porte sur les **57 fichiers**. Aucun sprite bitmap ou son officiel supplémentaire n'est inventé dans cet import.

Les mentions `private-dlc` et `owner-local-only` des fichiers historiques désignent leur ancien mode de lancement : **ce dossier est maintenant suivi dans le dépôt GitHub public**. L'exclusion Vercel n'est pas une mesure de confidentialité du dépôt.

## Reconstruction depuis la racine du dépôt

Python 3.9+ est nécessaire ; aucune installation de paquet n'est requise. Sous Windows, remplacer `python3` par `py -3`.

```sh
python3 dlc/prey-2022/tools/rebuild.py --check
python3 dlc/prey-2022/tools/test_rebuild.py -v
python3 dlc/prey-2022/tools/rebuild.py
```

Le premier appel contrôle les 55 sources et reconstruit les deux sorties en mémoire. Le dernier écrit un **nouveau dossier** ; il refuse d'écraser un dossier existant. Pour un autre essai, choisir un emplacement neuf avec `--output /chemin/nouveau-dossier`.

## Limite importante du portable historique

Le contrôle de syntaxe effectué pendant l'import révèle une erreur réelle : le générateur historique utilise une chaîne de remplacement qui transforme `$$` en `$`. Le HTML portable contient alors deux déclarations `const $` et échoue avec `SyntaxError: Identifier '$' has already been declared`.

L'archive et ses empreintes sont conservées, **défaut compris**. Le précédent test `qa-portable-v06.mjs` vérifie l'incorporation des ressources, mais n'exécute pas ce JavaScript : son PASS historique n'est donc pas une preuve de jouabilité. Pour examiner le prototype, utiliser l'entrée **modulaire** (`JOUER_PREY_DLC_V0_6.html`), dont les scripts passent le contrôle de syntaxe. Ce constat se rapporte à l’archive originale. L’export jouable et la recette navigateur actuels sont décrits ci-dessus.

```sh
cd dlc/prey-2022/.generated/PREY_DLC_V0_6
node VERIFIER_PREY_V0_6.mjs .
node integration/prey-private-dev-server-v06.mjs
```

Le bridge historique écoute sur `http://127.0.0.1:4319`. Ouvrir explicitement `/JOUER_PREY_DLC_V0_6.html`, pas le portable. Le bridge ne lance ni build ni installation dans le jeu hôte.

## Vérifications du harnais historique

Depuis le dossier reconstruit :

```sh
node docs/qa-static-v06.mjs
node docs/qa-v06.mjs
node docs/qa-portable-v06.mjs
node docs/qa-integration-v06.mjs
node VERIFIER_PREY_V0_6.mjs .
```

Les 37 chargements et terminaisons du harnais utilisent une API QA capable de forcer les étapes. Les 25 scénarios ciblés ne sont ni 37 parties jouées normalement, ni un audit artistique 1:1. Ce harnais historique teste ses patchers sur un **dépôt factice**. La recette Chromium de la version intégrée figure en tête de page. Les rapports d'origine sont préservés ; consulter `IMPORT_VERIFICATION.json` pour leurs limites.

## Périmètre de l’import historique (#123)

La PR #123 avait ajouté trois exclusions ciblées pour TypeScript, ESLint et Vercel. Les composants archivés se rapportent à l’ancienne version de l’hôte. Le Mausolée actuel utilise l’adaptateur décrit ci-dessus.

Les patchers `APPLIQUER_*` et l'installateur sont fournis **pour conservation**, sans exécution sur le dépôt actuel. Leur contrat hôte date du commit V65 `73c0f6e8fe5e0a1301c6aa9becb5a67f0fb34aa9`. Le jeu actuel charge la version modulaire via son propre adaptateur et conserve sa sauvegarde de campagne hôte.

Aucune fusion ni commande de déploiement n'est incluse dans ces outils d'import.

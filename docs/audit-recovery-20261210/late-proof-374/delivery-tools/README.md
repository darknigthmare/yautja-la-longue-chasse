# Outils pour la prochaine livraison source-light

Ces outils sont préparés pour la source canonique qui intégrera la publication atomique du manifeste audio. Ils n'ont pas encore composé cette livraison, lancé son build ni effectué de requête HTTP.

## Composition locale

Commande à compléter seulement avec les identités revues :

    python3 compose-source-light-next-v1.py \
      --repo /vercel/sandbox/yautja \
      --source SHA_CANONIQUE_COMPLET \
      --delivery-parent SHA_PARENT_DISTRIBUTION_COMPLET \
      --delivery-ignore delivery.vercelignore \
      --output-dir DOSSIER_NEUF

Le programme refuse les SHA abrégés, les objets manquants, les changements non revus des images, de l'application, des dépendances/configurations, de l'ignore canonique et des dix autres scripts de build. Il exige un changement du producteur audio par rapport à la référence historique 5ad. Cette référence ne vaut pas preuve de build pour la nouvelle source.

Il utilise les octets exacts du producteur natif issu du nouveau commit, vérifie leur blob épinglé, puis crée et valide le manifeste avec ce programme inchangé. Les entrées natives sont comparées par chemins, modes et objets Git ; aucun octet de bitmap n'est demandé. Le réseau Git est désactivé dans les sous-processus. Un objet manquant est un blocage explicite à transmettre au coordinateur.

Après avoir reconstruit exactement l'arbre canonique pour vérifier son sérialiseur, il compose la distribution et écrit seulement des objets Git immuables locaux. Il ne touche à aucun index, ref ou checkout et ne crée aucun commit. Les arbres API sont ordonnés enfants avant parents, avec leur SHA attendu. Les corps API sont des fichiers de préparation : le programme ne les envoie jamais.

Sorties : manifeste natif, ignore exact, plans des deux blobs, arbres API, plan de commit avec parent de distribution explicite, delta détaillé et reçu local. La publication, le build et la promotion restent à décider après une revue indépendante.

Les nouveaux contenus de public/game sont volontairement refusés par cette version. Si les futurs correctifs modifient un fichier applicatif ou une ressource, il faut revoir la politique et le code, sans contourner ce garde.

## Vérification publique paramétrable

Le fichier HTTP_ATTESTATION_TEMPLATE_NOT_EXECUTABLE.json doit être rempli avec la nouvelle distribution réellement construite, son origine canonique, l'identité main réelle, le deploymentId observé et cinq preuves dont les fichiers et SHA-256 sont exacts. Un dossier préparatoire ou l'ancien READY 5ad ne peut remplacer ces faits.

    python3 verify-public-delivery-next-v1.py \
      --url https://yautja-la-longue-chasse.vercel.app \
      --delivery-sha SHA_DISTRIBUTION_COMPLET \
      --native-origin SHA_CANONIQUE_COMPLET \
      --main-sha SHA_MAIN_FUSIONNE_COMPLET \
      --deployment-id ID_OBSERVE \
      --delivery-attestation ATTESTATION_JSON_REVUE \
      --attestation-sha256 SHA256_ATTESTATION \
      --output NOUVEAU_RECU_HTTP_JSON

La cible publique demeure le même alias. Les sept échantillons natifs gardent les pins historiquement décodés et sont contrôlés dans une composition native sans delta. Quatre comparaisons d'images ne sont pas quatre nouveaux décodages. Le programme conserve exactement le GET borné, les neuf requêtes logiques et le bloc d'assertions HTTP du vérificateur déjà relu.

Les fichiers de preuve sont rehashés, mais le sens des reçus provider/GitHub exige la revue indépendante du coordinateur. Le deploymentId et le commit main sont des identités fournies au programme ; la réponse HTTP seule ne démontre ni l'assignation de l'alias ni l'ascendance Git.

## Vérifications réalisées à la préparation

- Syntaxe AST des deux scripts : réussie.
- Fonction GET et bloc HTTP complet : identité AST avec le vérificateur antérieur.
- Sept pins de fichiers : inchangés ; deux pins de commit historiques retirés et remplacés par une attestation explicite.
- Aucune composition exécutée, aucun build, aucun GET, aucun fetch et aucune publication pendant cette préparation.
- Aucun nouveau préflight PIT. Une réutilisation future reste conditionnée à la preuve séparée des 482 entrées.

Les reçus de préparation ne qualifient pas le programme en exécution sur la source future. Une revue indépendante et les vérifications effectives à son exécution restent nécessaires.

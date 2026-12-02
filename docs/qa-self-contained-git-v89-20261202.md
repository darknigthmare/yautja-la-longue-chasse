# V89 — autonomie du clone Git de construction

## Incident et périmètre

Le déploiement de main 6a64877722ad5f85cb2fe14e35a64e56e1acf8e8
(dpl_6GLgW1ADWpu8fHGeczY4oA4mfJPm) a compilé Next, TypeScript,
les pages et le CSS PIT, puis a refusé la publication avec
« Native origin refused: External Git object stores refused ».

Ce message de la garde V89 peut désigner worktrees, commondir, modules
ou objects/info/alternates ; il ne suffit pas à identifier le marqueur présent.
Le nouveau normaliseur accepte uniquement le dernier cas, dans un véritable
clone privé. Les gardes vercel-native-origin-v89.mjs et
compact-vercel-static-v87.mjs restent inchangées.

Le contrat existant exige un clone autonome, HEAD égal au commit publié,
les octets et la réécriture exacts (deployment-native-assets-v1.md:56–60).
Il n'interdit pas de matérialiser les objets empruntés pour atteindre cette
autonomie. Aucun HEAD, référence ou manifeste de provenance n'est reconstruit.

## Comportement proposé

ensure-self-contained-git-v89.mjs ne travaille en production que sous Linux,
dans le répertoire littéral /vercel/path0, avec le dépôt GitHub canonique et
le véritable SHA Vercel. Ailleurs, le CLI retourne skipped.
L'export de test est limité aux répertoires privés
work-local/v89/git-self-contained-fixture-*.

Avant toute écriture :

- Refus des variables GIT_*, worktrees, métadonnées communes, modules,
  grafts, références de remplacement, reftable, configuration incluse,
  clone partiel et réglages redirigeant les données Git.
- Inspection de toute .git : chemins littéraux, fichiers sans symlinks
  ni hardlinks, propriétaire courant et absence d'écriture par groupe/autres.
  Les objets sont inspectés séparément avec leurs limites de volume.
- Lecture de /proc/self/mountinfo : aucun montage sous .git, y compris un
  bind mount de même volume. st_dev seul ne constitue pas cette preuve.
- Empreintes des métadonnées hors objets, dont HEAD, références, reflogs,
  index, configuration, FETCH_HEAD, ORIG_HEAD et frontière shallow.
- Inventaire réel de HEAD/références/reflogs/index et calcul des tailles.
  Refus si la capacité du checkout ne couvre pas deux fois les octets logiques
  requis, plus 1 Gio de réserve.

La matérialisation exécute git repack -a -n, sans --local, -d ni prune.
-n empêche la mise à jour de info/refs par update-server-info.
Une seule thread, une fenêtre de delta nulle, une profondeur nulle, une fenêtre
mémoire configurée à 64 Mio et un cache delta de 32 Mio bornent le travail.
Les nouveaux packs ciblent 512 Mio ; un objet indivisible peut dépasser cette
cible. Le normaliseur limite également le graphe à 500 000 objets, chaque objet
à 512 Mio, les octets logiques requis à 48 Gio, les fichiers locaux à 600 000,
leur volume à 64 Gio et les sorties de chaque commande à 64 Mio.
Ce sont des limites explicites ; aucun plafond RSS mesuré n'est revendiqué.

Chaque objet requis doit ensuite apparaître dans un pack LOCAL validé
par git verify-pack. Un objet accessible seulement via le donneur ou en
loose-only n'est jamais utilisé pour certifier cette autonomie. L'inspection
des chemins/montages et les statistiques des packs sont revérifiées, avec
inode, volume, taille, mode, liens, propriétaire, groupe, mtime et ctime.
Une écriture suivie d'une restauration du mtime ne satisfait pas ce contrôle.
Ces statistiques font aussi partie des snapshots des fichiers et répertoires
protégés hors objets : une réécriture byte-identique de config est refusée.

La quarantaine est créée avec O_EXCL et O_NOFOLLOW, reçoit les octets et
le mode exacts de l'alternate puis est synchronisée et vérifiée. Elle ne
remplace aucun fichier existant, même apparu pendant le repack. Le fichier
actif alternates est retiré uniquement après cette preuve locale et ces
vérifications. Ses octets restent dans
objects/info/alternates.self-contained-v89.quarantine.

git fsck --full --no-dangling --no-progress s'exécute alors réellement sans
alternates. Les packs, métadonnées, SHA et arbre doivent rester conformes.
Une erreur après retrait restaure le pointeur par création exclusive ; un
nouveau pointeur concurrent n'est jamais écrasé. La quarantaine est conservée.
Aucune erreur ne devient un résultat de réussite.

Les commandes Git sont lancées sans shell, avec une limite de 120 secondes
chacune et une échéance globale de 300 secondes. Le dépassement tue le groupe
de processus Linux. Une erreur peut utiliser cinq secondes supplémentaires
uniquement pour restaurer le pointeur, puis le build reste en échec.
Un clone déjà autonome est laissé intact.

## Intégration à effectuer par le responsable du lot

Insérer l'appel node scripts/ensure-self-contained-git-v89.mjs dans le
pipeline de production avant la garde native-origin, avec le même arrêt
sur erreur que les autres étapes. Le placer avant Next évite une compilation
inutile lorsque le clone ne peut pas être normalisé. Conserver intégralement
les étapes audio, Next, PIT CSS, native-origin et static-output, puis ajouter
l'exception de ce nouveau script dans .vercelignore et adapter les assertions
d'ordre du pipeline.

Ce document et ce sous-lot ne modifient pas le pipeline, les gardes, les
références Git, les réglages Vercel ou un déploiement.

## Vérification préparée et limites

Commande ciblée à exécuter sur le candidat intégré :

    node --experimental-strip-types --test --test-concurrency=1 tests/ensure-self-contained-git-v89.test.mjs tests/vercel-native-origin-v89.test.mjs tests/vercel-static-compaction-v87.test.mjs tests/production-pipeline-v94.test.mjs

Les tests créent de vrais commits et clones --shared dans leurs propres
fixtures. Ils couvrent l'autonomie après déplacement du donneur, un fetch
shallow réel, un fichier réellement indexé, un vrai commit conservé uniquement
par reflog, l'idempotence, l'absence de packs locaux malgré un donneur intact,
la corruption avant/après quarantaine, un échec réel de repack, le manque
d'espace, les courses sur alternate/quarantaine, la restauration sans
écrasement, les liens, le parseur des montages, les métadonnées partagées,
les remplacements packed et les configurations/variables externes.
Une modification de pack avec mtime exactement restauré vérifie aussi le
refus fondé sur ctime avant retrait du pointeur.

État de ce sous-lot à sa livraison : syntaxe du corps des modules analysée
dans V8 ; aucun test Node ni build exécuté, faute d'environnement shell.
Les tests sont préparés pour la CI du responsable. Aucun nouvel état READY
ni contrôle HTTP du code publié n'est attesté. Une réussite de ces fixtures
ne prouve pas encore que le clone Vercel observé satisfait leurs préconditions,
dispose de l'espace requis ou termine le repack dans les limites.

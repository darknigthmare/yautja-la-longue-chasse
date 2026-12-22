# Biomask V6 — vérifications du 11 décembre 2026

La V6 ajoute le mouvement amorti de la coque après impact, la continuité de sa
rotation au ramassage, les morsures et frappes matérielles des PNJ et soutiens,
ainsi que la conservation de ce mouvement dans les sauvegardes et vues réseau.
La [spécification de jeu](../../docs/gameplay/biomask-lifecycle-v6.md) fixe le
périmètre et les limites physiques et artistiques.

## Résultats finaux

| Contrôle | Résultat actuel | Preuve |
| --- | --- | --- |
| Tests comportementaux et régressions | **372/372**, 24 fichiers, aucun échec ni test ignoré | [Reçu](final/tests.json), [journal](final/tests.log) |
| Vrai mode Free sous Chromium | **9/9**, 72 ressources natives servies depuis les blobs Git, aucune erreur JavaScript | [Rapport](browser/verification.json), [journal](browser/run.log) |
| TypeScript strict du cœur | **3 fichiers**, zéro diagnostic : état, mouvement et bridge des impacts | [Rapport](typecheck/core-final.json), [journal](typecheck/core-final.log) |
| ESLint | **30 fichiers**, zéro erreur et zéro avertissement | [Commandes et résultats](final/lint-processes.json) |
| Relecture des sources | Toutes les empreintes des preuves retenues correspondent aux fichiers présents | [Relecture](final/source-readback.json) |

Le [reçu de synthèse](verification.json) est explicite sur ce qui a été exécuté.
Les 372 tests sont comptés une seule fois dans la dernière commande complète ;
les exécutions intermédiaires ne s'ajoutent pas à ce total. Cette commande inclut
les sept nouvelles suites V6, les anciens contrats du cycle et des tirs, les
transports réseau, la reprise campagne et le scénario V142 réparé.

## Parcours navigateur réussi

Le navigateur exécute le vrai mode Free et conserve un PNJ armé créé par sa
population native. Le harnais fixe sa position, son délai de tir et sa graine de
dispersion. Il ne fabrique ni contact ni dommage de masque. Les autres arrivées
de population sont différées pour isoler ce scénario.

Les neuf contrôles couvrent la dépose, la stabilité de la collision pendant les
rotations de caméra, le tir réel, le refus de ramassage en mouvement, la pause,
l'arrêt avec angle conservé, l'écriture du profil et sa relecture exacte, la
récupération avec G et la sauvegarde du même objet porté à la sortie.

Le masque garde ici 86 % d'intégrité après son impact. Les cas à zéro, les murs,
les appuis invalides, les frappes interrompant la main, la reprise exacte en plein
mouvement et l'absence de dégâts supplémentaires au rebond sont vérifiés dans
les suites moteur et les vrais hôtes.

Captures : [dépose](browser/01-native-mask-ground.png),
[mouvement en pause](browser/02-paused-moving-shell.png),
[arrêt avec rotation](browser/03-settled-rolled-shell.png),
[même pièce récupérée](browser/04-recovered-same-shell.png).

## Limites de vérification conservées

Le grand graphe TypeScript et les deux grands hôtes ESLint ont épuisé le budget
mémoire ou subi une interruption du processus. **HuntCanvas et IslesMode ne sont
pas comptés comme typés ou lintés avec succès.** Ils sont compilés par esbuild
dans le vrai parcours navigateur ; la vérification sémantique complète et le
build Next ne sont pas assimilés à cette compilation.

La relance complète de Chromium a aussi été interrompue. Le parcours courant
réussi vérifie les vraies écritures et relectures durables puis la sortie ; il
ne revendique pas une reprise complète dans un nouveau processus. Les reprises
JSON en mouvement passent dans les moteurs, et les arrivées tardives et reconnexions
passent avec de vrais clients WebSocket.

Le scénario navigateur complet reste disponible avec
`ISLES_BIOMASK_MOTION_V6_RESTART=1`. Les tentatives précédentes sont conservées dans
`browser-initial`, `browser-retry`, `browser-compact` et `browser-restart` ; la
tentative compacte a atteint 7/8 contrôles avant interruption, avant la dernière
correction des sons simultanés. Elle n'est pas ajoutée au résultat actuel.

## Détails des sous-ensembles

- [Mouvement pur](motion/verification.json) : intégration déterministe, bornes,
  terrain, pause et reprise, sans annoncer l'intégration des hôtes à lui seul.
- [Présentation](presentation/README.md) : matrices natives, continuité de la
  récupération à gauche et à droite, vraie closure Three sur alpha synthétique,
  90 combinaisons de pose/caméra et cache sans lecture de pixels par image.
- [Producteurs matériels](attacks/README.md) : morsures et frappes des cinq
  simulations, priorité corporelle, délais et absence de récompense fictive.
- [Réseau](network/verification.json) : 13 nouveaux scénarios et les neuf anciens,
  formes fermées, budgets bornés et copies sans autorité d'inventaire.
- [Reprise V142](gate/README.md) : reproduction de l'erreur avant correction,
  ajout des vrais helpers au contexte VM, sept scénarios conservés et réussis.

Les anciennes attentes de récupération immédiate ont été adaptées au nouveau
contrat : attendre le repos, puis redemander le geste s'il a été interrompu.
Les assertions d'identité, de dommage, de couvert, de priorité corporelle et
d'absence de collision après transfert sont conservées. Les journaux d'échec
initiaux restent disponibles ; aucun n'a été remplacé par un résultat réussi.

La révision utilise les sprites présents et les sons synthétiques existants.
Elle n'atteste pas une fidélité artistique image et son 1:1 de tout le catalogue.

# Raid d’action natif dans la guerre de clans — 2 décembre 2026

Le raid de forge est une adaptation originale jouée dans le moteur `HuntCanvas` existant :
caméra, déplacement continu, saut, escalade, lames, armes, camouflage, scan, récupération,
duel, purge, trophée et extraction conservent leurs systèmes natifs.

Le théâtre réutilise explicitement le template technique `volcano-bad-blood`.
Il n’identifie pas Cinder-12 à un territoire de Korthas, ne reconstitue pas une œuvre
cinématographique et ne transforme pas un dossier W3-N/W5 en mission accomplie.
Les six secteurs W3-KR05 servent de destinations à cet exercice de session.
Les personnages et événements d’une campagne ne sont pas ressuscités par ce template.

## Propriétaires des données

- `SaveGame` est une source en lecture seule : apparence, équipement réellement acquis,
  améliorations, accessibilité et commandes sont copiés à l’entrée. Le couteau conserve son usure et son renfort ; les matériaux, spécimens et travaux du dépôt de campagne ne sont pas clonés dans la partie.
- Une formation V6 d’une seule personne apte est réservée par le mécanisme existant.
  Son entretien RAV est débité une seule fois ; aucun équipier invisible n’est récompensé.
- Le mandat, son avatar gelé, sa séquence et son enveloppe de reprise sont dans
  `active.hero` de la même archive V115. Il n’existe pas de second stockage de partie active
  et le sidecar de chasse de la campagne n’est pas écrit.
- Les commandes sont produites depuis la version courante sous le verrou Web Locks V115.
  Le callback ne confirme qu’après la clôture du registre IDB et du miroir local.
- Le résultat ne touche que les équipes, blessures, renseignement et relais de cette
  session. Il ne modifie ni honneur, rang, trophées, équipement, matériel ou progression
  de la campagne d’origine, conformément à la décision « Modes multijoueur dédiés ».
- Le reçu de résultat est unique ; une mort native conserve le véritable participant
  comme blessé dans la session. Le moteur ne ressuscite pas le combattant par un reload.

## Reprise et couches de commande

Les checkpoints sont liés au mandat, au template, au participant, au chasseur importé
et à une séquence monotone. Le contrat borné vérifie l’enveloppe ; le moteur natif
vérifie aussi le contenu complet de son snapshot avant de reprendre.

Un panneau de commandement met en pause la même instance native, arrête ses entrées,
conserve sa position/HP et transmet un checkpoint. Fermer le panneau ne relance pas
automatiquement la simulation : le chasseur reprend depuis la pause native.
Quitter le conseil requiert une suspension durable ou un repli. La garde de sortie protège aussi
les changements de règles et de théâtre qui remplaceraient l'instance des opérations, y compris
une lecture de fichier encore en attente. Aucun nouveau coût n'est débité pour la reprise.
Les callbacks terminaux et checkpoints d’un mandat établi peuvent clôturer leur propre
transaction lorsqu’une vue vient de devenir inactive. La file déjà émise continue après le
démontage interne du terrain : la séquence avance après chaque reçu et une mort ou fin déjà
observée bloque la sortie jusqu'à sa réponse durable. Les refus d'archive restent bloquants.
Ces callbacks ne peuvent lancer ni reprendre une nouvelle mission depuis une vue cachée.

## Vérification et limites

`tests/clan-war-hero-action-v116.test.mjs` vérifie les transactions et la conservation des
sources, les anciennes archives, les refus et les règlements. Les callbacks de résultat
y sont synthétiques : ils ne constituent pas une preuve d’extraction dans le navigateur.

`tests/browser/clan-war-hero-v116.fixture.tsx` monte les vrais composants, Web Locks et
registre IDB avec un personnage de campagne synthétique explicitement identifié.
Le script navigateur produit sa propre attestation de portée. Le [bilan de qualification](qa/clan-war-sprites-integration-20261202.md)
lie les résultats au commit exécuté, au vrai parcours GameClient et au classeur de suivi.
L'entrée et la reprise natives restent distinctes d'une mission achevée.

Ce lot ne livre pas un serveur de guerre multijoueur, toutes les scènes W3/W5 ni une
certification artistique ou canonique 1:1. L’exercice local est un socle pour la partie
dédiée, et ses transactions ne sont pas une preuve réseau entre appareils.

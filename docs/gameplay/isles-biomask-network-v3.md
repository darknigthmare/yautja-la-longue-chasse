# The Isles — réplication du biomask V3

## Portée

Le cycle physique du biomask est désormais transmis par les deux transports
existants de The Isles : le salon WebSocket local et le client Realtime. Un
observateur reçoit la pièce exacte du chasseur, son état, ses dégâts, le geste
confirmé, la coupure de ses capteurs et son éventuelle position au sol.

La simulation du propriétaire reste la seule à modifier sa pièce. Le flux
réseau décrit une présentation ; il ne contient ni commande de réparation, ni
commande de récupération, ni inventaire, ni progression de campagne. Il ne
répare pas les données locales et n'inscrit rien dans le registre d'un autre
joueur.

Cette tranche réutilise les silhouettes, masques, ajustements, pigments et
marques de dommages du compositeur natif. Elle n'ajoute pas d'art de
substitution et ne constitue pas une validation cinématographique 1:1. Les
gestes et dégâts distants sont visibles ; aucun nouveau flux de bruitage du
biomask distant n'est introduit ici.

## Contrat additif

`app/game/isles/islesBiomaskNetworkV3.ts` définit un message séparé `biomask`.
Le format V269 de `presentation` reste identique : ses anciens parseurs
refusent les champs inconnus, donc y ajouter le masque aurait supprimé toute
la présentation chez un ancien client.

```ts
interface IslesBiomaskSnapshotV3 {
  world: string;
  paused: boolean;
  item: IslesBiomaskEntryV1 | null;
}

interface IslesBiomaskPacketV3 {
  v: 1;
  session: string;
  revision: number;
  seq: number;
  t: number;
  baseline?: boolean;
  ageMs?: number;
  snapshot: IslesBiomaskSnapshotV3;
}
```

`item` reprend la structure physique existante, sans copie concurrente de son
modèle : `{mask, world, elevation}`. Le masque contient son `maskId` exact,
`condition`, `location`, `ground` et l'opération V1. `world` à la racine est le
terrain actuel du joueur ; `item.world` appartient au contact de l'objet.
Ainsi, changer de terrain ne transporte pas un objet abandonné.

| Champ | Sens et garde |
| --- | --- |
| `session`, `revision` | Correspondance obligatoire avec l'apparence déjà admise du pair. |
| `seq` | Entier positif strictement croissant dans le flux reçu. |
| `t` | Horloge monotone du client en secondes, indépendante du temps de simulation et de la pause. |
| `maskId` | Identité exacte résolue depuis l'apparence admise, y compris les variantes utilisateur. Aucun chemin d'image distant. |
| `paused` | Pause du propriétaire, sans pause imposée au reste du salon. |
| `item: null` | Absence physique explicitement annoncée. L'absence de flux reste le comportement d'un ancien client. |
| `baseline`, `ageMs` | État conservé pour l'arrivée d'un observateur, avec son âge et sans rejouer le geste. |

Les objets sont à champs fermés. Les champs `owner`, `action`, `source`, les
accès par getter, les URL et les valeurs non finies sont refusés. Le
normaliseur physique V1 valide également les phases et les combinaisons
impossibles. L'objet reçu est copié : une lecture de présentation ne donne
pas accès à la mémoire de l'état retenu.

Les limites sont explicites : paquet de 2 048 octets, huit échantillons par
pair, coordonnées de contact bornées à ±10 000 000 pixels, élévation à
±10 000 mètres, identifiants bornés. Le flux client est limité à un envoi par
75 ms. Le relais utilise son budget existant et conserve le dernier état
accepté lorsqu'il regroupe les envois. Il ne fait pas croître une file de
gestes à rejouer.

## Temps, fluidité et pause

La présentation retarde de 150 ms les échantillons confirmés. Elle peut
interpoler seulement le temps écoulé de deux opérations compatibles, reçues
à au plus 250 ms d'intervalle. L'identité, les dégâts, la destination, le
contact, le terrain, la disposition et les autres attributs doivent rester
identiques. Une pause source, une régression du temps de geste ou une
discontinuité supprime cette interpolation.

Les repères sémantiques restent discrets : déconnexion, détachement, lâcher,
pose sur le visage, reconnexion, démarrage et prise au sol. Deux échantillons
de part et d'autre d'un repère ne fabriquent pas son passage. Au-delà du
dernier état reçu, le masque reste exactement sur cet état ; aucune
extrapolation ne termine un geste, ne déplace un objet ou ne rallume un
capteur. Une longue coupure ne permet pas de mélanger deux gestes qui se
ressembleraient.

L'hôte publie aussi son état gelé pendant sa pause. Les autres joueurs
continuent leur propre simulation et leur publication. Le mapper distant
prend la pause du propriétaire pour sa phase physique, au lieu de figer les
autres masques parce que l'observateur a ouvert son menu. Les règles
existantes de silence et de flash du menu local sont conservées.

Les anciens numéros de séquence, temps régressifs, sessions fermées et
révisions d'apparence périmées sont rejetés. Une horloge déjà admise pour la
pose borne aussi les paquets envoyés depuis le futur. Le départ d'un pair
retire ses pistes ; une reconnexion reçoit une nouvelle session. Un
observateur tardif reçoit l'état physique conservé, y compris un masque
cassé au sol, sans provoquer une nouvelle action locale.

## Propriété et limites de confiance

Dans le relais WebSocket, l'identité de l'émetteur vient de son siège associé
à la connexion. Le message client n'accepte pas un identifiant de victime.
Le relais peut donc diffuser uniquement l'état du masque de ce siège après
validation de son apparence et de sa session.

Le transport Realtime conserve le modèle coopératif existant : présence,
session et révision filtrent le flux, mais ce n'est pas un serveur de combat
autoritaire ni une authentification cryptographique de chaque valeur
cosmétique. Un client modifié ne doit pas être considéré comme une source
fiable de gameplay. Cette tranche garantit surtout qu'un paquet de
présentation, même reçu, ne devient jamais une commande de récupération,
de réparation ou de progression locale. Aucun nouveau privilège de
transaction n'est ajouté au protocole.

## Rendu natif et budget

`createIslesRemoteHuntersV269().entities(input)` retourne le chasseur et, si
nécessaire, un second objet de scène :

```text
remote:<peer>           → chasseur natif
remote-biomask:<peer>   → copie privée de sa pièce au contact fixe
```

L'objet n'est émis que sur le terrain de son contact. Il a une signature de
métal peu chaud, sans signal électronique ni technologie active. Le corps
reçoit `drawGroundBiomaskV1: false` pour que le même objet ne soit pas peint
une deuxième fois dans la silhouette. Les optiques sont autorisées par
`biomaskOnlineV1`, pas simplement par la présence d'une coque sur la tête.

La conversion de coordonnées utilise l'adaptateur commun
`islesBiomaskEntryCanvasStateV1` et ses 160 pixels par mètre. Elle conserve
le point du contact quand le propriétaire marche, tourne ou s'éloigne.

Le renderer de scène admet sept chasseurs distants et deux compagnons dans
son pool natif, en plus du peintre local déjà présent. Un masque au sol ne
demande pas un autre chargement complet : il réutilise le peintre de son
propriétaire et conserve seulement une toile et une texture privées.
Huit copies au sol au maximum sont admises, avec priorité à la pièce
locale. Une pièce distante peut rester visible loin de son propriétaire
tant que celui-ci appartient toujours au salon et que le terrain correspond.

`renderBiomaskObjectV3(frame, target)` est une entrée pure du compositeur
natif. Elle refuse la toile du corps et celle des optiques comme cible,
dessine la pièce dans la toile privée, et ne touche ni les pixels du corps,
ni les horloges de visage, de voix ou de flash. Seuls un changement réel du
masque, de son apparence ou de la palette de l'observateur imposent une
nouvelle peinture. Les ressources privées sont libérées au départ du pair,
à un remplacement d'apparence ou à la disparition de l'objet.

## Validation reproductible

Les tests ciblés sont dans `tests/isles-biomask-network-v3.test.mjs`.
Ils utilisent les commandes et transitions V1 réelles, un serveur
WebSocket en boucle locale avec les clients de production, et deux clients
Realtime de production reliés par un relais Phoenix déterministe en
mémoire. Ils couvrent les bornes, le retard, les repères, la pause, les
anciens paquets, la compatibilité des anciens parseurs, l'arrivée tardive,
la reconnexion et l'absence de commande étrangère dans la boîte de gameplay.

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/isles-biomask-network-v3.test.mjs

ISLES_BIOMASK_PEER_OUTPUT=production/biomask-lifecycle-v3/network-browser/cycle \
  node scripts/qa-isles-biomask-peer-v3.mjs

ISLES_BIOMASK_PROBE_ONLY=1 \
  ISLES_BIOMASK_PEER_OUTPUT=production/biomask-lifecycle-v3/network-browser/native-copy \
  node scripts/qa-isles-biomask-peer-v3.mjs
```

La recette par défaut utilise un `IslesModeV1` réel dans Chromium comme
observateur et un propriétaire exécutant le `NetClientV1` de production sous
Node. Les commandes et pas de 1/60 s de ce propriétaire utilisent directement
`islesBiomaskV1`, son export de registre et sa restauration ; aucune image
ni évolution de masque n'est substituée. Sa trace de position, ses contacts
de sol et ses impacts sont des entrées QA déclarées, pas du déplacement joué
ou un tir ennemi. Le navigateur utilise réellement O, la pause, la sortie
et la reprise ; la tentative de récupération étrangère passe par la porte
de commande locale de production, au contact explicitement placé.

Le mode optionnel `ISLES_BIOMASK_TWO_UI=1` monte deux hôtes graphiques réels
dans deux pages à espaces JavaScript et sauvegardes distincts. Ces essais
ont exercé l'identité et la déconnexion/pause, mais les rendus simultanés
ont subi `Target crashed` dans cet environnement. Le rapport partiel est
conservé séparément ; aucune séquence complète à deux interfaces n'est
certifiée. Le montage navigateur/Node évite cette charge tout en conservant
deux clients de transport réels. La preuve de combat et celle du parcours
local font l'objet de recettes distinctes.

Les ressources visuelles sont les octets exacts des blobs Git sélectionnés,
avec empreintes, sans image de remplacement. Le rapport enregistre les
empreintes des sources réellement exécutées et refuse une modification
pendant la capture. Le témoin Feral conserve sa vision naturelle ; sa
capture du masque Jungle au sol est comparée au peintre original du
propriétaire dans cette même palette. La sonde produit aussi la variante
rouge 1987, sans forcer cette vision au Feral. Elle compare également le corps,
un flash optique actif et le rendu ultérieur du visage à un peintre témoin
intact ; sa réception vocale synthétique est une donnée de test, pas une
preuve de lecture d'un enregistrement audio.

Les résultats sont écrits sous
`production/biomask-lifecycle-v3/network-browser/verification.json` et les
observations du relais peuvent être exportées avec la variable
`ISLES_BIOMASK_NETWORK_PROOF`. Ces preuves portent sur les modules et le
salon local exécutés. Elles ne certifient pas un déploiement Supabase
externe, les performances d'un appareil cible ou la fidélité artistique.

### Résultat archivé du 10 décembre 2026

La synthèse conserve neuf contrôles fonctionnels navigateur/Node et une
sonde native indépendante. Les sept captures du cycle sont dans `cycle/`.
Le rapport brut du cycle conserve son code d'échec : une assertion
supplémentaire comparait le rendu optique suivant à un témoin qui n'avait
pas subi les mêmes lectures de pixels Canvas. Les neuf contrôles du cycle
avaient déjà passé, y compris les départs, retours, objets au sol et dégâts.

La sonde isolée dans `native-copy/` rend les lectures de pixels symétriques.
Elle retrouve les mêmes pixels du corps et des optiques avant/après les
copies, une intensité optique de 0,28 inchangée et un rendu suivant identique
au témoin : zéro pixel différent et delta maximal nul. Le hash de sa pièce
originale en vision naturelle correspond exactement à celui du masque
distant au sol dans le cycle. Les sources produit sont identiques entre
les deux recettes ; seuls le runner et sa fixture de contrôle ont changé.
L'écart précédent n'a donc pas entraîné de modification supposée du moteur.

Le répertoire `two-ui-partial/` conserve le dernier essai à deux hôtes
graphiques et la capture dont l'empreinte a pu être vérifiée. Le journal de
conservation indique une capture de monde perdue lors d'une saturation du
disque, et elle n'est pas présentée comme preuve conservée. Les premiers
essais ont également rencontré des arrêts du compilateur ou de Chromium.
La synthèse `PASS_WITH_LIMITATIONS` qualifie les observations combinées ;
elle ne transforme pas les rapports bruts échoués en exécutions réussies.

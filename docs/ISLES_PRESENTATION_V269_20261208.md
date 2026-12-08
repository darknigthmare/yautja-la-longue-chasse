# The Isles — présentation modulaire des pairs, V269

Cette passe relie l'apparence native équipée et les gestes visibles d'un chasseur distant aux deux transports existants. La position, le combat et les récompenses conservent leurs propriétaires antérieurs. Aucun objet de sauvegarde, inventaire, upgrade, statistique d'arme ou preuve de possession ne devient une donnée de présentation réseau.

## Contrat commun

`app/game/isles/islesHunterPresentationV269.ts` fournit :

- `buildIslesHunterAppearanceV269(snapshot)` : projection du snapshot équipé local vers le contenu visuel ; résultat copié et normalisé, ou `null` si les champs structurants sont invalides.
- `parseIslesAppearancePacketV269` et `parseIslesPresentationPacketV269` : frontières de réception communes aux deux transports.
- `createIslesPresentationStoreV269` : cache lié à la présence, aux sessions, aux révisions et aux séquences.
- Les types `IslesHunterAppearanceV269`, `IslesHunterPresentationFrameV269` et `IslesHunterPresentationViewV269`.

Les deux clients exposent `sendAppearance(profile)`, `sendPresentation(frame)` et `presentation(id, nowMs?)`. Ils conservent toutes leurs méthodes antérieures. Le profil peut être fourni pendant la connexion : il est envoyé à l'ouverture. Une même apparence ne renvoie pas une révision à chaque trame.

### Apparence, séparée des positions

L'enveloppe est `{v:1, session, revision, profile}`. Le profil comprend `appearance`, les deux slots d'armes, les deux slots de gadgets, l'armure, l'identifiant de brassard et l'usure visuelle par pièce. Morphologie, masque, peau, dreads, couleurs par pièce, lumières, matériaux intégrés, marques, variantes natives enregistrées et références d'arsenal produit sont normalisés par les catalogues du projet.

Les catalogues fournissent les chemins d'images localement. Un pair ne transmet ni `src`, ni URL, ni chemin de ressource. Les champs inconnus sont retirés lors de la projection locale ; une réception doit déjà correspondre à cette forme normalisée, sinon elle est refusée. Les champs de références documentaires `officialSelectionsV181` et `phgBodyReferenceIdV177` ne sont pas nécessaires au rendu natif de cette frontière et ne sont pas transmis.

Les assemblages conservent les sous-pièces visuelles, leurs couleurs, le tri-laser et les ornements. Les contenus de sac et les identifiants d'inventaire de ceinture sont exclus ; le sac transmis reste fermé. Cette projection ne certifie pas qu'un pair possède un objet : le pair reste une source de présentation, jamais une autorité de déblocage ou de combat.

### Présentation courante et événements

L'enveloppe courante est `{v:1, session, revision, seq, t, frame}`. `t` est une horloge monotone en secondes, indépendante de l'heure du monde. Une réannonce à un nouveau membre ajoute `baseline:true` et `ageMs`.

| Champ | Domaine |
| --- | --- |
| `pose` | `idle`, `run`, `jump`, `fall`, `climb`, `extract` |
| `phase` | Nombre fini entre −1 000 000 et 1 000 000 |
| `speed`, `verticalVelocity` | Respectivement 0…100 et −100…100 ; valeurs de présentation |
| `maskWorn`, `aiming` | Booléens |
| `weaponSlot` | 0 ou 1 |
| `aimAngle` | −2π…2π |
| `bladeExtension`, `cloakAmount` | 0…1 |
| `cloakProfile` | Un des quatre profils déjà enregistrés dans `biomaskStealthEffectsV267` |
| `leap` | Optionnel ; `phase:aim/flight/land`, `charge:0…1`, `elapsedSeconds:0…10` |
| `mud` | Optionnel, 0…1 ; boue observée par le rendu spectral |
| `weaponChargeSeconds`, `weaponHeat`, `plasmaHeat` | Optionnels, 0…10 puis 0…1 ; apparence thermique du canon |
| `maskFlash` | Optionnel, compteur entier `seq` strictement croissant lors d'un nouvel éclair |
| `faceCue` | Optionnel, compteur et cue `click`, `growl`, `roar`, `pain` ou `breath` |

Le client envoie au plus une présentation toutes les 75 ms ; le Mode utilise son rythme de 100 ms. Une modification de profil est espacée de 500 ms côté émission. Le cache de réception limite aussi les nouvelles révisions d'apparence à une toutes les 250 ms et les nouvelles présentations à une toutes les 25 ms. La marge de réception permet une variation normale du réseau.

Les `seq` et `revision` sont des entiers 1…2 147 483 647. Chaque connexion crée un nouvel identifiant de session. Les positions des nouveaux clients Realtime portent aussi cette session facultative et un `t` monotone. Les messages V1 sans session gardent leur ancien comportement : leur `t` peut être l'heure ajustable de simulation. Une correction de l'horloge du monde ne les fige donc pas.

## Cycle de vie et temps

Le cache ne réserve aucune entrée avant la présence du pair. Un nouveau `session` pour un identifiant existant réinitialise profil, pose, séquences, horloge et positions interpolées. Un départ, une fermeture du client ou la disparition du pair d'un snapshot supprime ces données. Un ancien paquet ne peut pas repeupler un acteur parti.

Les premières trames et les réannonces `baseline` établissent les seuils des événements sans rejouer les éclairs ni les cues du visage. Les séquences d'événements restent ensuite indépendantes de la séquence des trames : répéter le même cue pendant plusieurs trames ne redémarre pas son animation. Changer de révision d'apparence ne remet pas les seuils à zéro dans la même session.

Le récepteur calcule une correspondance entre l'horloge monotone de l'émetteur et la sienne à partir des réceptions ; il utilise le plus petit décalage observé et ne produit jamais une date locale future. C'est une correspondance visuelle, pas une mesure de latence aller simple ni une synchronisation physique des horloges. Les événements arrivés avec plus de deux secondes d'âge estimé sont supprimés. Les champs `maskFlashAt` et `faceCue.at` retournés par `presentation()` sont en **secondes de l'horloge monotone locale** ; l'adaptateur de scène les convertit vers sa propre horloge d'animation.

`fresh` devient faux après 750 ms sans présentation fraîche. Le consommateur replie alors les gestes qui ne doivent pas rester bloqués en mouvement. L'apparence équipée reste disponible. Une réannonce conserve l'âge de la dernière pose pour qu'une pose ancienne ne paraisse pas neuve au joueur qui rejoint.

## Deux transports, mêmes règles de présentation

### Realtime existant

`islesRealtimeV1.ts` ajoute les événements `appearance` et `presentation`, la session dans la présence et les méthodes publiques décrites plus haut. Les anciens clients ignorent ces événements et continuent de recevoir position, clock, kill, event, mission, trophy et say.

À l'arrivée d'un membre, chaque client V269 réannonce son profil et sa dernière pose en baseline. Le client accepte les données uniquement pour les membres visibles de sa salle, avec une session correspondante pour la présentation V269. La file d'événements applicatifs est limitée à 256 entrées et les positions à vingt échantillons par membre. La limite existante de six chasseurs reste inchangée.

Aucune configuration Supabase, base de données ou règle distante n'est modifiée. Le broadcast public préexistant ne fournit pas une attestation cryptographique de possession ou d'identité ; la vérification de présence et de session ne remplace pas un service autoritaire. Cette limite est compatible avec le rôle strictement visuel de ces messages.

### Salle WebSocket locale existante

`islesRoomV1.ts` et `scripts/serve-isles-room-v1.mjs` ajoutent les mêmes enveloppes. Le serveur fixe l'identifiant de l'émetteur à partir du socket et de sa place ; aucun `id` envoyé dans une requête cosmétique n'est accepté. Il garde au plus un profil et une présentation par place. À une arrivée, il envoie d'abord le snapshot des membres, puis les profils et les poses en baseline. Un départ supprime ces caches.

La version de protocole reste `1`, et le `hello` accepte une session optionnelle. Un client ancien continue d'entrer, de se déplacer et de frapper. Les snapshots conservent huit places, les validations de déplacement et l'attribution unique des kills. Les profils ne sont pas ajoutés aux snapshots de position à haute fréquence.

Le client local vérifie désormais toutes les formes de messages serveur avant de les introduire dans l'interpolation. Il refuse les snapshots hors ordre, les doublons d'identifiant et les joueurs au-delà de huit. L'interpolation reste limitée à trente snapshots. Les filtres d'adresse loopback, de chemin `/isles` et d'origines explicites restent en place.

## Bornes

| Ressource | Limite |
| --- | --- |
| Profil normalisé | 12 288 octets UTF-8 |
| Arbre d'un profil | 1 024 nœuds, profondeur 8, tableaux de 32 éléments au plus |
| Frame de présentation | 2 048 octets UTF-8 |
| Trame de transport | 16 384 octets ; la salle WS ferme une trame trop grande avec 1009 |
| Sessions | 8…64 caractères ASCII d'identifiant |
| Peers de présentation | Au plus 8 ; Realtime limite sa liste à 6 |
| Débit WS local | 60 messages par seconde et par connexion, règle existante |
| Tampon socket local | 64 Kio, règle existante |
| Historique des effets | Un dernier éclair et un dernier cue par pair, âge maximal 2 secondes |

## Vérification

Commande ciblée :

```sh
node --test --test-concurrency=1 tests/isles-presentation-v269.test.mjs tests/isles-realtime-v1.test.mjs tests/isles-net-v1.test.mjs tests/isles-room-v1.test.mjs
```

La nouvelle suite exerce les modules de production : projection native, parseurs, cache, vrais clients Realtime derrière un transport de test local, puis vrai service WebSocket loopback avec les vrais clients navigateur exécutés sous Node. Elle couvre URL/source malveillante, champs inconnus, inventaire exclu, tailles excessives, session inconnue, ordre des révisions et trames, baselines, vieillissement, saturation bornée, client ancien, arrivée tardive, départ et reconnexion. La fermeture d'une vraie connexion sur message trop grand est vérifiée avec le code 1009.

Ces tests ne contactent aucune salle de l'utilisateur ni aucun service Supabase distant. Les preuves navigateur et le rendu des silhouettes relèvent du parcours multiclient V269 de `IslesModeV1` et `IslesSceneV1`, traité séparément. La fidélité artistique et la validation humaine des sprites ne sont pas déduites d'un succès de protocole. Aucun nouveau son distant n'est lancé par ce contrat : le cue facial reste visuel et les canaux vocaux locaux conservent leur propriétaire.

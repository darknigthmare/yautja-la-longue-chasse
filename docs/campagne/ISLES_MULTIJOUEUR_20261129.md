# The Isles · chasser à plusieurs dans l'archipel

**Décision du 29 novembre 2026.** Il s'agit de chasser à 2 à 6 dans l'archipel entier. Le transport est Supabase Realtime, sur le projet Supabase déjà utilisé par les sauvegardes du compte. La clé publique figure déjà dans le jeu (`app/game/data/cloudAccountConfigV71.json`). Aucune table n'est ajoutée et aucune nouvelle dépendance n'est installée : le jeu parle le protocole Realtime directement, par WebSocket.

Le code est dans `app/game/isles/islesRealtimeV1.ts`, et le branchement dans le mode « monde » de `app/game/IslesModeV1.tsx`.

## 1. La salle

- **Code et entrée.** Une salle a un code de 6 caractères, des lettres et des chiffres sans ambiguïté (pas de O, 0, I ni 1). Un chasseur crée la salle et ses compagnons tapent le même code.
- **Canal.** Le code donne le canal Realtime `isles:<code>`.
- **Monde partagé.** Le code donne aussi la graine du monde. L'archipel est déterministe : tous les chasseurs d'une salle voient le même monde, au mètre près, sans rien échanger de ses tuiles.
- **Six chasseurs au plus.** La présence de Realtime compte les chasseurs. Un septième voit « Salle pleine » et repart sans gêner la partie.
- **Le doyen.** C'est le chasseur entré le premier. Il donne l'heure du monde : toutes les 5 s, il diffuse son horloge et les autres s'y alignent. S'il part, le suivant prend sa place.

## 2. Ce qui circule

| Message | Envoyé | Contenu | Effet chez les autres |
| --- | --- | --- | --- |
| `state` | 10 fois par seconde | position, orientation, camouflage, vie, véhicule ou lieu où il est | le chasseur apparaît, interpolé 150 ms en arrière |
| `kill` | à chaque mise à mort | identifiant de la personne ou de l'animal, sorte | le corps est marqué mort chez eux aussi |
| `clock` | toutes les 5 s, par le doyen | heure du monde | les horloges s'alignent : jour, nuit, météo et transports identiques |
| `event` | quand le doyen force un événement | identifiant de l'événement | il commence chez tous |
| `mission` | quand une mission commence, avance, réussit ou échoue | identifiant de la mission, numéro de l'étape, état (`started`, `step`, `done`, `failed`) | la salle suit la même mission, à la même étape |
| `trophy` | à chaque mise à mort | cible, tueur, honneur, faute ou non, compagnons à portée et leur distance | chacun reçoit sa part d'honneur |
| `say` | quand un chasseur parle, une fois par seconde au plus | l'identifiant d'une phrase de la liste | la phrase s'affiche avec son auteur |

Chaque message est vérifié à l'arrivée : type, bornes des nombres et longueur des textes. Un message invalide est ignoré.

## 2 bis. Chasser ensemble

- **La mission de la salle.** Le doyen mène la mission. Il la lance, et son message fait foi, même pour revenir en arrière ou déclarer un échec. Un compagnon peut seulement faire avancer la mission suivie : si son étape est plus loin, toute la salle la rejoint. Un compagnon ne lance pas d'autre mission et ne la fait pas échouer. Quand la mission réussit, tous ceux qui la suivaient reçoivent sa récompense, une seule fois. Le doyen redit la mission en cours quand un chasseur entre.
- **L'honneur partagé.** Celui qui tue garde l'essentiel : 75 % de l'honneur. Les compagnons à 40 m ou moins, dans le même lieu, se partagent le reste à parts égales. Seul, le tueur garde tout. Le total reste l'honneur de la mise à mort. Une faute (un civil) ne donne d'honneur à personne, et sa pénalité reste au fautif. Le trophée revient au tueur.
- **Les compagnons sur la carte.** En surface, un compagnon est marqué là où il se trouve, même camouflé. Sous terre ou dans un intérieur, il est marqué à l'entrée du lieu.
- **Les phrases rapides.** Dans une salle, les touches <kbd>1</kbd> à <kbd>8</kbd> disent une phrase d'une liste fermée : « Ici », « Proie en vue », « Attends », « Repli », « Suis-moi », « À l'aide », « Prêt », « Bien chassé ». Jamais de texte libre : personne ne peut modérer la salle. Une phrase par seconde au plus et par chasseur. On voit les 5 dernières pendant 20 s.
- **Les anciens clients.** Un client qui ne connaît pas un message l'ignore : on peut jouer avec un compagnon qui n'a pas la mise à jour, sans missions partagées, parts d'honneur ni phrases.

Les réglages sont dans `app/game/data/islesRoomV1.json`. Les valeurs (75 %, 40 m, 20 s) sont des valeurs de départ, à valider en jeu.

## 2 ter. Humains contre yautja en ligne (lot O, GD6)

- **Autorité.** Chaque joueur reste maître de sa position (`state` à 10 Hz). Le doyen (`hunters[0]`) fait seul autorité sur la manche : départ, vie, statut, honneur, coups, fuites, redditions, couteaux, fin et résultat. Il applique les fonctions pures de `islesRoomModesV1.ts` et diffuse `asymSnap` deux fois par seconde (`seq` croissant).
- **Coups vérifiés par le doyen.** Distance entre les dernières positions connues ≤ portée de l'arme + vitesse max × 0,3 s ; dégâts plafonnés par arme ; 4 coups par seconde et par joueur au plus ; arme du rôle seulement.
- **Victoire.** Les yautja gagnent avec 2 trophées pris sur des humains armés avant la fin du temps. Les humains gagnent s'ils tiennent jusqu'au bout, s'ils s'extraient ou si tous les yautja tombent. Tuer tout le monde ne rapporte rien de plus.
- **Reddition et couteau caché.** Un humain qui se rend est désarmé : l'achever est une faute (disgrâce du yautja), l'épargner rapporte de l'honneur. À la reddition, le doyen tire à partir d'une graine qu'il garde pour lui si l'humain garde un couteau (35 %). Il ne le dit qu'à cet humain (`asymSecret`). En dégainant, l'humain redevient armé ; un yautja tué au couteau rapporte un bonus.
- **Départ du doyen.** Le suivant reprend la manche si le dernier instantané a moins de 3 s, sinon la manche est annulée, sans résultat ni honneur. Les couteaux cachés pas encore dégainés sont alors perdus. Un joueur déconnecté passe `left`.
- **Messages.** `asymStart`, `asymSnap`, `asymHit`, `asymEscape`, `asymReveal`, `asymSurrender`, `asymKnife`, `asymSecret`, `asymResult`, puis `asymLobby`. Chaque message porte `match` (entier de 1 à 100000) et a des bornes vérifiées. Un client plus ancien les ignore.
- **Côté humain.** F fusil, L lampe, X thermique (ARGOS seulement), Y chien s'il suit, Z se rendre, J couteau caché, G sortie. Pas de camouflage, de saut ni de plasma. Les autres voient l'avatar ARGOS « unité tactique ».
- **Enfants.** Jamais un rôle ni une cible.

Valeurs dans `app/game/data/islesRoomModesV1.json` (`asymmetric.match`, `asymmetric.tools`), à valider en jeu.

## 3. Ce qui reste à chacun

- **Le monde vivant autour de soi.** Chaque chasseur simule les gens et les animaux qui l'entourent. Ces simulations sont déterministes par cellule : deux chasseurs proches voient les mêmes personnes au départ. Leurs gestes peuvent ensuite diverger, et seules les morts sont partagées.
- **Le profil.** Honneur, trophées, fautes, missions et codex restent propres à chaque chasseur et à son appareil.
- **Pas de tir ami.** Les lames et le plasma ne touchent pas les autres chasseurs.

## 4. Limites assumées

- Pas d'autorité de serveur : un client modifié pourrait annoncer de fausses morts. La salle est faite pour jouer entre amis.
- La qualité dépend du quota Realtime du projet Supabase.
- La part des compagnons dépend de ce que déclare le tueur. Un client modifié peut favoriser un ami, mais pas dépasser l'honneur de la mise à mort.
- Les intérieurs et les souterrains sont partagés comme le reste : on y voit un compagnon s'il est dans le même lieu.
- Manche asymétrique : sans serveur, un doyen modifié peut tricher (coups, couteaux, résultat). `asymSecret` passe par le canal commun : un client modifié peut le lire. Ce mode est fait pour jouer entre amis.

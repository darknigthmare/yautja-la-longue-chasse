# The Isles · les cinq modes des notes

*13 décembre 2026. Suite de [l'archipel et ses zones](ISLES_ARCHIPEL_ZONES_20261128.md), section 19.1, et du [mode](MODE_THE_ISLES_20261121.md), section 13.2.*

Les notes citent cinq modes que la Bible avait laissés « à écrire » : **Infection Control**, **Infestation**, **Xeno invasion**, **BR Mode**, **Reserve Hunt**. Décision de l'utilisateur du 13 décembre : **les cinq restent distincts et les cinq sont jouables**. Cette fiche dit ce qui les sépare et fixe les règles de quatre d'entre eux. « Infestation » a sa propre fiche et ses propres modules (`islesInfestation*`) ; il est résumé ici pour la comparaison seulement.

**Lecture de la fiche.** « Notes » : ce que les notes écrivent. « Hypothèse » : ce que cette fiche ajoute là où les notes sont muettes ; chaque hypothèse peut être changée sans toucher au reste. Toutes les valeurs chiffrées sont dans `app/game/data/islesNoteModesV1.json`.

**Créatures.** Les créatures de ruche, de foyer et de horde sont des créations du projet : mêmes rôles que le genre (garde, ravisseur, reine), formes et noms propres au jeu. Leurs formes viennent du chantier « Infestation » ; les règles d'ici ne connaissent que des fiches chiffrées.

**Enfants.** Jamais cibles, jamais blessés, jamais hôtes, dans aucun mode. Les « hôtes » d'Infection Control sont un compte : la scène choisit qui est pris parmi les adultes et les animaux.

---

## 1. Les cinq modes côte à côte

| | Infection Control | Infestation | Xeno invasion | BR Mode | Reserve Hunt |
| --- | --- | --- | --- | --- | --- |
| **Nom à l'écran** | Contrôle de l'infection | Infestation | Invasion | Bataille royale | Chasse de la Réserve |
| **Notes** | trouver l'infestation, combattre la reine | carte envahie | des humains cherchent les foyers pour les éradiquer | survivants, équipes de Yautja, hordes ; le vaisseau dépose selon le chemin | titre seul |
| **But** | abattre la reine d'une ruche cachée | qu'il ne reste rien de vivant de l'infestation | prendre plus de foyers que les humains n'en brûlent | être la dernière équipe debout | rapporter la pièce maîtresse d'un lot et le quota |
| **Camps** | clan contre une ruche | clan, créatures, humains (trois camps) | clan, escouades de purge, créatures (course à trois) | équipes de Yautja entre elles, survivants, hordes | clan contre un lot de proies |
| **Point de départ** | une ruche déjà installée | rien : un engin sème des œufs | des foyers déjà installés, qui ne grandissent pas | île intacte, tout le monde à bord | île fermée, proies larguées |
| **Ce qui presse** | le couvain grossit à chaque hôte ramené | la résine gagne l'île | les escouades débarquent par vagues | l'anneau se resserre | les proies gagnent les sorties |
| **Victoire** | reine morte | plus aucune créature, reine, larve, parasite ni œuf ; engin reparti | majorité des foyers pris en trophée | dernière équipe en vie | trophée de la pièce maîtresse et quota atteint |
| **Défaite** | essaimage, délai passé, chasseurs tombés | chasseur mort, île submergée | majorité brûlée, égalité, chasseurs tombés | équipe éliminée | pièce maîtresse échappée, quota hors d'atteinte, temps, chasseurs tombés |
| **Durée** | 15 à 25 min | sans limite, sur plusieurs séances | 20 min | environ 15 min | 30 min |
| **Solo** | oui | oui | oui | oui, contre des équipes menées par le jeu | oui |
| **Salle** | 2 à 4, en groupe | coop et rivalité | 2 à 4, en groupe | jusqu'à 8, en équipes | 2 à 8, classement |
| **Combat entre chasseurs** | non | non | non | **oui** | non |
| **Module** | `islesModeInfectionControlV1` | `islesInfestation*` | `islesModeXenoInvasionV1` | `islesModeBattleRoyaleV1` | `islesModeReserveHuntV1` |

### Ce qui sépare les trois modes à créatures

- **Infection Control** est un **contrat court contre une seule ruche**. La ruche existe au départ, elle est cachée, elle a une reine. On la cherche, on la nettoie, on tue la reine. Pas d'œufs semés, pas d'héritage de l'hôte, pas de ruches rivales.
- **Infestation** est une **extermination longue** qui part de zéro : un engin du clan sème des œufs, les créatures naissent des hôtes et en gardent les traits, la ruche s'étend en résine, des ruches rivales apparaissent. On gagne quand il ne reste rien.
- **Xeno invasion** est une **course contre les humains**. Les foyers sont un terrain disputé : ils ne pondent pas et ne grandissent pas. L'ennemi qui presse n'est pas la créature mais l'escouade qui vient brûler le trophée.

> **Écart à signaler.** Les notes décrivent « Infestation » comme une carte « envahie par des hordes d'humains et quelques chasseurs », et la section 19.1 en faisait un mode de survie par vagues. La décision du 13 décembre (chantier 3) en fait le mode des œufs et de la ruche. Cette fiche suit la décision. Les « hordes » des notes se retrouvent dans le BR Mode.

---

## 2. Infection Control — « Contrôle de l'infection »

**Notes :** « trouver l'infestation de xénomorphes et combattre la reine ». La section 19.1 y voit un contrat de groupe contre une ruche.

**But.** Trouver la ruche cachée dans l'île et abattre sa reine avant l'essaimage.

**Camps.** Le groupe de chasse (1 à 4) contre la ruche : gardes, ravisseurs, reine.

**Boucle, en trois temps.**
1. **Pistage.** Cinq abris de l'île sont suspects (égout, grotte, cave, tunnel, épave) ; la ruche est dans l'un d'eux. Fouiller un abri demande de s'y tenir 4 secondes, action tenue. Un abri vide laisse un indice : *traces fraîches* (ruche à moins de 250 m), *traces anciennes* (moins de 600 m) ou *aucune trace*, avec la direction.
2. **Nettoyage.** La ruche trouvée, il faut détruire ses nids (4), chacun gardé par 3 gardes. La chambre de la reine est au fond de l'abri, à 60 m de l'entrée.
3. **Reine.** Elle sort au troisième nid détruit, ou dès qu'un chasseur entre dans sa chambre. Les gardes encore en vie se replient sur elle. Sous la moitié de sa santé, elle entre en fureur (dégâts × 1,5).

**Ce qui presse.** Toutes les 150 secondes (la première fois à 2 minutes), deux ravisseurs quittent la ruche vers un lieu habité, prennent un hôte et le ramènent. Chaque hôte ramené grossit le couvain ; **à 6, la ruche essaime**. Abattre un ravisseur chargé délivre l'hôte (+60 d'honneur).

**Fin de partie.** Victoire : reine morte. Défaites : essaimage, délai du contrat passé (25 min), tous les chasseurs hors de combat.

**Honneur.** Prises de chacun, hôtes délivrés, 12 par minute restante, +120 si tous les nids sont détruits, −40 par chute.

**Hypothèses.** Les trois temps, les indices, le couvain et l'essaimage (les notes ne donnent que « trouver » et « combattre la reine ») ; la durée, reprise du Contrat de groupe (15 à 25 min).

---

## 3. Xeno invasion — « Invasion »

**Notes :** « des humains apparaissent et cherchent les foyers d'infestation pour les éradiquer ». La section 19.1 y voit une course entre humains et Yautja vers les foyers.

**But.** Prendre le trophée de plus de foyers que les humains n'en brûlent.

**Camps.** Le clan (1 à 4) ; les **escouades de purge**, quatre soldats armés ; les créatures de foyer, qui attaquent les deux autres.

**Boucle.** Cinq foyers tiennent les abris de l'île, quatre créatures chacun. Une escouade débarque à 30 secondes, puis toutes les 80 secondes, trois escouades au plus à la fois, par les ports et les pistes. Chaque escouade marche sur le foyer libre le plus proche, tue ses défenseurs et le brûle en 18 secondes. Le chasseur, lui, doit **tuer le cœur du foyer puis tenir l'action 5 secondes** pour prendre le trophée. Un cœur tué mais non pris peut encore être brûlé : trophée perdu.

**Code.** Les soldats sont armés : les abattre est permis et rapporte de l'honneur. Ralentir une escouade est donc une tactique, pas une faute.

**Fin de partie.** La partie s'arrête dès que l'issue ne peut plus changer. Victoire : le clan a plus de foyers que les humains. Défaite : les humains en ont autant ou plus, ou tous les chasseurs sont tombés. Au bout de 20 minutes, le clan gagne s'il mène.

**Honneur.** 120 par foyer pris, prises de chacun, 8 par minute restante, −30 par foyer brûlé, −40 par chute.

**Hypothèses.** Le nombre de foyers, la mise à feu, le trophée du cœur, l'égalité donnée aux humains. Les notes ne disent pas qui gagne : la course est la lecture de la section 19.1.

---

## 4. BR Mode — « Bataille royale »

**Notes :** « bataille royale avec des survivants, des équipes de Yautja et des hordes ; le vaisseau dépose selon le chemin d'apparition ».

**But.** Être la dernière équipe de Yautja debout.

**Camps.** Six équipes de deux chasseurs (les places vides sont tenues par le jeu) ; des **survivants** armés, par camps de trois ; des **hordes** de créatures, hostiles à tous.

**Boucle.**
1. **Largage.** Le vaisseau traverse l'île sur une ligne tirée au sort. Chaque équipe choisit où sauter le long de ce chemin (ou saute sur ordre). À bord, on n'est ni cible ni tireur.
2. **Chasse.** Un anneau se resserre en quatre paliers ; hors de l'anneau, on brûle, de plus en plus fort. À chaque palier, deux hordes entrent sur l'île. Le dernier palier ferme l'anneau : la partie finit toujours.

**Règles propres.** Une seule vie. Pas de tir sur son équipe. Un rival abattu vaut 150 d'honneur. C'est le seul mode où des chasseurs s'affrontent ; le [mode](MODE_THE_ISLES_20261121.md), section 13.1, le permet « dans les modes qui le prévoient ».

**Fin de partie.** Victoire : son équipe est la dernière. Défaite : son équipe est éliminée (en solo la partie s'arrête là ; en salle elle va au bout et donne un rang à chaque équipe).

**Honneur.** Prises, 60 par rang gagné, +500 à l'équipe victorieuse.

**Hypothèses.** L'anneau et ses paliers (les notes disent « bataille royale » sans décrire la zone) ; la nature des hordes (créatures ; la fiche est une donnée et peut désigner autre chose) ; les effectifs ; les survivants sont des humains armés, donc des proies permises.

**Culture.** L'affrontement entre chasseurs n'est pas une coutume décrite dans le chapitre culturel : c'est une épreuve propre à ce clan. Elle reste à nommer et à relire avec la [fiche de relecture](culture-yautja/RELECTURE_DES_CREATIONS.md) avant d'écrire ses dialogues.

---

## 5. Reserve Hunt — « Chasse de la Réserve »

**Notes :** titre seul. La section 19.1 dit « à préciser ; proche du Grand gibier ».

**Hypothèse d'ensemble.** Le jeu a déjà une Réserve (`app/game/systems/reserveHuntV1.ts`) : des proies gardées en stase, un lot choisi, une avance laissée aux proies, un règlement de clan qui exige une proie capable de se défendre. Ce mode pose cette Réserve sur une île fermée des Îles. Tout ce qui suit est donc une hypothèse, bâtie sur l'existant.

**But.** Rapporter la **pièce maîtresse** du lot et assez de trophées pour le **quota** (60 % de la valeur du lot).

**Camps.** Le clan (1 à 8) contre un lot de proies : braconniers, mercenaires, sangliers de lave, rôdeurs des récifs, veneur déchu. Trois lots de départ.

**Boucle.**
1. **Lâcher.** Le lot est largué à plus de 120 m des chasseurs et reçoit une avance de 0, 15, 30 ou 60 secondes, au choix (les mêmes valeurs que la Réserve). Pendant l'avance, aucun coup ne porte.
2. **Chasse.** Chaque proie a sa conduite : elle **fuit** (et gagne une sortie de l'île après 4 minutes), elle **s'embusque** (et rompt sous 30 % de santé), ou elle **traque** le chasseur. Une proie tuée doit être **prise en trophée** (action tenue 4 secondes) : l'honneur vient du trophée, pas du coup. Une **mise à mort propre**, portée à moins de 4 m, vaut 1,5 fois plus.

**Code.** Un lot dont une proie ne peut pas se défendre est refusé avant le départ.

**Fin de partie.** Victoire : trophée de la pièce maîtresse pris et quota atteint. Défaites : la pièce maîtresse quitte l'île, le quota n'est plus atteignable, 30 minutes passées, chasseurs tombés.

**En salle.** Les trophées sont comptés par chasseur : le classement de fin dit qui a rapporté le plus. C'est le lien avec le Grand gibier (« le premier qui le tue proprement gagne »).

**Honneur.** Trophées, 6 par minute restante, −25 par proie échappée, −40 par chute.

---

## 6. Réglages communs

| Difficulté | Vies | Santé ennemie | Dégâts ennemis |
| --- | --- | --- | --- |
| Initié | illimitées | × 0,8 | × 0,7 |
| Chasseur | 3 | × 1 | × 1 |
| Ancien | 1 | × 1,25 | × 1,35 |

Le BR Mode ignore les vies de la difficulté : une seule vie, toujours. À plusieurs, la santé ennemie monte de 50 % par chasseur au-delà du premier (sauf en BR Mode). Un chasseur tombé qui a encore une vie revient après 12 secondes.

Chaque mode a aussi ses réglages : durée, nombre de foyers, lot et avance, nombre et taille des équipes.

## 7. Ce qui reste à trancher

1. **Île de chaque mode.** Les règles marchent sur n'importe quelle île qui fournit ses abris, ses débarquements, ses sorties et ses points de largage. Proposition : Ironhook pour Infection Control (la ruche échappée d'un laboratoire, [mode](MODE_THE_ISLES_20261121.md), mission 6), une île au choix pour les autres.
2. **Place dans le temps.** La section 19.1 rappelle que les modes à créatures touchent au « présent fixe ». Proposition : ce sont des modes à part, hors campagne, comme la Chasse inversée.
3. **Camp humain joué** dans Xeno invasion et **camp des proies joué** dans Reserve Hunt : possibles en salle, non écrits.
4. **Nom de l'épreuve** du BR Mode dans la langue du clan.
5. **Équilibrage.** Les valeurs sont un premier jet ; elles ont été jouées par un pilote automatique, pas par un joueur.

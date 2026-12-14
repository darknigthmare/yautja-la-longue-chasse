# Suite de la Bible des Îles · Chasseurs IA et Thar-Kesh · 13 décembre 2026

Module : `app/game/isles/islesBibleSuiteHuntersV1.ts` · tests : `tests/isles-bible-suite-hunters-v1.test.mjs`.
Annexes : I-IA-12 (Yautja IA), I-IA-13 (Bad Blood IA, Thar-Kesh), I-PNJ-16 ([production](ISLES_PRODUCTION_COMPLETE_20261121.md)).
Valeurs proposées, à valider en jeu. Les données par défaut sont dans `ISLES_SUITE_HUNTERS_RULES_V1` et peuvent être remplacées par un JSON de même forme.

## Rivaux (I-IA-12)

Deux à quatre chasseurs, tirés par la graine du monde parmi quatre individus originaux : Kel-Vahr (vétéran des marais, compte les sauriens pour l’atelier de son vaisseau), Ishaa’n (jeune chasseuse impatiente qui veut une prise que l’Ancien de son groupe n’a jamais tenue), Ruuk-Taal (chasseur âgé, chasse à l’affût, observe les jeunes) et Sa’dhren (solitaire de passage, refait ses réserves de cuir).

| Règle | Valeur | Raison |
| --- | --- | --- |
| Marque vue à | 45 m | le rival doit être près de la proie pour voir la marque : il ne sait rien d’une marque lointaine |
| Avertissement / prise | 60 s / 120 s après avoir vu la marque, × facteur du rival (0,75 Ishaa’n, 1 Kel-Vahr, 1,2 Sa’dhren, 1,5 Ruuk-Taal) | le geste est annoncé (claquements près de la proie) avant d’être fait ; le joueur a le temps de revenir |
| Le joueur garde sa proie à | 35 m | revenir suffit : le rival cède à voix haute s’il avait averti |
| Salut | 30 m, honneur lu sur le masque ≥ 150 / 400 / 250 / 600 selon le rival, une fois par 300 s | le salut dépend de ce que le rival voit : un joueur camouflé (vue × 0,35) n’est pas salué |
| Évitement | masque rayé (Bad Blood) ou honneur < 0 / 50 / 100 / 200 ; il s’écarte jusqu’à 90 m | le rival juge l’acte consigné sur le masque, pas une couleur d’interface |
| Proie propre | ses espèces, à 140 m ; repos 240 s après une prise ; change d’île toutes les 30 min | il aurait chassé même si le joueur n’était jamais venu |

**Pourquoi la prise n’est pas un vol.** La Bible fait d’un mérite volé une faute de Bad Blood. Ici, la marque laissée sans surveillance s’éteint : le rival l’a vue, l’a annoncée, puis prend la proie ouvertement et en garde le crédit. Ruuk-Taal fait l’autre geste crédible : il plante une lance brisée à côté et laisse la proie vivante. Le joueur ne subit aucune faute.

Les enfants (lycéen, enfant) ne sont jamais des proies ; les humains ne sont jamais chassés par les rivaux.

## Thar-Kesh, Bad Blood (I-IA-13)

- Apparaît quand l’avancement du joueur (îles ouvertes, fourni par l’hôte) atteint **6**. Route : Solana → Hollowpine → Red Mesa → Tallgrass → Highland → Saltmarsh, départ tiré par la graine ; **18 h de jeu** par île. Prévisible pour être appris, la graine change le point d’entrée.
- À chaque île, **2 victimes adultes** (pêcheur, garde de digue, sanglier abandonné entier, contrebandier rendu, chasseur de crocodiles désarmé). Chaque corps montre ce qui viole le code (proie désarmée ou rendue, crâne pris sans rite, bête laissée entière) et la direction de l’île suivante. Au plus **6 corps non trouvés** ; les plus anciens refroidissent.
- **3 indices** (+1 par combat rompu) révèlent son île et sa zone. Il attaque à **60 m** quand il est pisté, à **25 m** sinon (le joueur tombe sur lui).
- Combat final par le moteur des boss (`islesBossV1`) : 560 PV, 28 dégâts par coup ; phases L’affût (plasma, jusqu’à 60 %), Les lames (contact, jusqu’à 25 %), Acculé (lames et disque). Défaite : **600 d’honneur** et son **masque rayé** en trophée (précédent de la Bible : l’Enforcer vainqueur prend le masque rayé du Bad Blood). Si le joueur tombe ou fuit, Thar-Kesh rompt et passe à l’île suivante.

## Relecture culturelle (fiche courte)

Chaque rival a un nom, un motif, ses seuils et un geste lisible (bras levé, poing sur la poitrine, main ouverte, canon abaissé). Il agit sur ce qu’il perçoit : distance, camouflage, marques du masque, marque sur la proie. Thar-Kesh est le banni déjà nommé par la Bible (I-PNJ-16, veille du fjord en Patagonie) ; ses victimes sont des adultes.

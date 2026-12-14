# The Isles — Suite de la Bible : îles restantes et siège d’Ironhook (13 décembre 2026)

Décisions de l’utilisateur, section G. Code : `app/game/isles/islesBibleSuiteSiegeV1.ts`, `app/game/isles/islesBibleSuiteIslandsV1.ts` ; tests : `tests/isles-bible-suite-islands-v1.test.mjs`. Rien n’est encore branché sur la boucle du jeu (phase 2).

## 1. Le siège d’Ironhook (I-AN-30) en cinq étapes

Source : `ISLES_FICHES_MISSIONS_20261122.md`, I-AN-30 et section 3.1.

| Étape | Zone | But | Chiffres choisis | Pourquoi |
| --- | --- | --- | --- | --- |
| 1. La digue | I.1, 260 m à l’ouest (à recaler sur la vraie digue) | couper 4 projecteurs (G 3 s) et prendre 6 gardes | alerte 0 tant qu’on n’est pas vu ; vu : alerte 3 | l’entrée furtive récompense l’éclaireur ; être vu n’échoue pas, il coûte la prime « digue sans alerte » (+600) |
| 2. La base | I.1 | tenir 120 s et abattre 8 soldats (+3 par chasseur en plus) | alerte 3 directe ; vagues toutes les 30 s (3 seul, 5 en salle) | c’est le pic d’intensité, court ; après la digue silencieuse, le contraste fait le rythme |
| 3. Le chantier naval | I.2 | couler 3 vedettes (160, 160, 200 PV) | départs à 90, 120, 150 s | trois chronos décalés pour que l’équipe se partage les grues ; une vedette qui fuit ajoute une vague à la piste |
| 4. La piste | I.4 | abattre l’hélicoptère (300 PV) | rotor à 60 s, décollage à 150 s | s’il décolle, l’étape passe quand même : on perd la prime (+800) ; la Bible ne fait pas échouer le raid |
| 5. Le labo ARGOS | I.3 | reprendre 6 armes de Yautja tombés (G 2 s) et vaincre le major Petrov | alerte 4 ; 1 vague seul, 2 en salle | « tout récupérer » est la condition de la Bible ; le Dr Haddad est présent, non-combattant |

- **Haddad** : présent à l’étape 5, il parle (3 répliques), ne se bat pas. Le blesser coûte 2 000 d’honneur et une faute.
- **Rôles suggérés** : 1 joueur libre ; 2 : sabotage + assaut ; 3 : + éclaireur ; 4 : éclaireur, sabotage, assaut, tireur. Libres : chacun peut tout faire. Effets légers : sabotage tient G en 60 % du temps ; assaut ×1,25 sur les vedettes ; tireur ×1,5 sur l’hélicoptère ; éclaireur marque 8 s.
- **Récompense** : 8 000 d’honneur + primes (digue sans alerte 600, toutes les vedettes 500, hélicoptère abattu 800) ; l’**arme ancienne** (« La lame ancienne d’Ironhook ») si les 6 reliques sont reprises ; drapeaux `siege-ironhook-done` et `caporal-awake`.
- **Le Caporal** (I-PNJ-29, « après le siège ») : seul, de nuit, sur la piste (I.4), alerte ≤ 1 ; son trophée vaut 2 500.
- **Renseignements des îlots** : `intel-mouettes` (2 gardes de moins sur la digue), `intel-cendres` (agents du labo retardés de 30 s, vitrines deux fois plus rapides).
- **Échec** : si toute l’équipe tombe, l’étape en cours reprend depuis son début.

## 2. Missions des îles

Les PNJ humains ne parlent jamais au chasseur : il les entend (radio), les lit (notes, registre) ou les observe. Seule Sœur-de-Pierre lui parle, à l’autel.

| Id | Île | Donneur | Récompense |
| --- | --- | --- | --- |
| SU-SOL-01 Les pilleurs de la citerne | Solana 11.4 | Dre Mokoena (notes) | 900, repaire `solana-citerne` |
| SU-SOL-02 La livraison des calanques | Solana 11.5 | Commissaire Barnes (radio) | 1 200, réputation +1 |
| SU-HIG-01 Les faux feux | Highland 7.2/7.4 | Old Tom (registre) | 800, carte de Highland |
| SU-HIG-02 L’échange du cimetière | Highland 7.3 | Sœur-de-Pierre | 1 000, repaire `highland-crypte`, fragment |
| SU-HIG-03 Le grand cerf de la lande | Highland 7.1 | Sœur-de-Pierre | 700, épreuve `highland-lande` |
| SU-NAV-01 L’ombre sur la statue | îlot du Navigateur | Barnes (radio) | 400, carte de Calder |
| SU-BRI-01 Les évadés de la balise | Les Brisants | Directrice Reyes (radio) | 600 ; l’évadé désarmé est interdit |
| SU-MOU-01 Le rendez-vous des Mouettes | Rocher aux Mouettes | Major Petrov (radio) | 700, `intel-mouettes` |
| SU-CEN-01 Les prélèvements des Cendres | Les Cendres | Dr Haddad (radio) | 900, `intel-cendres` |
| SU-PEM-01 Le cône éteint | Petite Ember | Sœur-de-Pierre | 600, repaire `petite-ember-cratere`, carte d’Ember |
| SU-NIH-01 La traversée | Nihon 15.1→15.5 | Sœur-de-Pierre | 500, carte de Nihon |
| SU-NIH-02 Le dernier cordon | Nihon 15.7 | Dr Haddad (radio) | 1 200, `nihon-cordon-down` |
| SU-NIH-03 La marée de Kurojō | Nihon 15.2→15.5 | Sœur-de-Pierre | 1 500, repaire `nihon-poudriere` |

Les cinq îlots retenus sont ceux de la section 18 des zones, hors Ironhook (le siège) et Blackrock (I-AN-28).

## 3. Nihon

- **Ouverture** : en dernier, quand le siège est gagné et que les sept autres terres de la suite sont ouvertes.
- **Étape du cordon** : SU-NIH-02 « Le dernier cordon » (**confirmé** par la décision du 13 décembre 2026, 2e série). ARGOS garde un dernier relais au phare du sud ; tant qu’il émet, l’île est surveillée. Consigné dans `ISLES_HUMAINS_20261128.md` (7.17).
- **Lune-Fendue** : ours à collier (espèce de `islesBibleWorldLifeV1`), 900 PV, futaie de cèdres (15.4), **de nuit seulement**, après SU-NIH-02 ; trophée « Le crâne de Lune-Fendue », 3 000.
- **Repaire** : la poudrière de Kurojō (15.5), `nihon-poudriere`.
- **Prime** : « Le Passeur des Marées », chef de la confrérie, entrepôt de Minato (15.1), de nuit, après SU-NIH-01 ; 320 (sous le plafond de 400 du Banni).

## 4. À valider

1. Position de la digue (décalage provisoire). L'étape du cordon = SU-NIH-02 est confirmée.
2. Le sergent Malek (SU-MOU-01) est gardé et ajouté à la Bible : I-PNJ-18 (`ISLES_PRODUCTION_COMPLETE_20261121.md` § 6, `ISLES_HUMAINS_20261128.md` 7.17).
3. Repaires `petite-ember-cratere` (Petite Ember, PE.1, abri sous roche `PE.1-abri`) et `nihon-poudriere` (Nihon, 15.5, `15.5-poudriere`) ajoutés à `islesHunterTravelV1.json`. Un intérieur a été ajouté pour le premier dans `islesBibleSuiteInteriorsV1.ts`.

### Îlots : identifiants

Les missions gardent leurs clés (`navigateur`, `brisants`, `mouettes`, `cendres`, `petite-ember`). `ISLES_SUITE_ISLANDS_RULES_V1.islets` les relie aux îlots de `islesArchipelagoV1.json` et aux zones de la Bible (`islesBibleWorldV1.json`) :

| Clé de la suite | Îlot (archipel) | Zone de la Bible |
| --- | --- | --- |
| navigateur | navigator | NV.1 |
| brisants | breakwater | BR.1 |
| mouettes | gull-rock | GR.1 |
| cendres | cinder-rocks | CE.1 |
| petite-ember | little-ember | PE.1 |

Les îles ouvertes, les zones des événements et les lieux peuvent être donnés sous n'importe lequel de ces noms. `islesSuiteZoneIdV1` donne la zone à passer à `zoneAt`, et `islesSuiteIslandIdV1` / `islesSuiteIslandKeyV1` font la conversion dans les deux sens. Le lieu de la statue est désormais `NV.1-statue` ; `navigateur-statue` reste accepté.
4. Répliques de Sœur-de-Pierre à relire avec la fiche de relecture culturelle.

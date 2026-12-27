# SPEE : code des mondes, rangs, tribunal, mandats et voie bannie (27/12/2026)

Story SPEE-JUSTICE. Systèmes P13, P27, A28, P29 et P30 de la version 2D, repris de `huntPlanetCodeV1.ts`, `honorProgressionV166.ts`, `honorTribunalV147.ts`, `justice.ts`, `enforcerPursuitV5.ts` et `badBloodPredationV2.ts`.

Tout se lit sur le registre de chasse existant. Rien ici ne donne ni ne retire d'honneur : il ne vient que des trophées.

## Code des mondes

Chaque monde a un code fixe parmi cinq : proie affrontée de face, approche sans être vu, aucun plasma, lames seules, dominant seul. Deux trophées de suite qui le respectent le tiennent pour de bon. Une prise contraire remet le compte à zéro et ne coûte rien d'autre. Le masque annonce le code au premier pas dehors.

## Rangs

| Rang | Honneur | Épreuve |
| --- | --- | --- |
| Young Blood | 0 | aucune |
| Blooded | 190 | un dominant pris de face, à la lame |
| Elite | 625 | le code de cinq mondes tenu |
| Elder | 1 000 | dix paroles tenues envers les anciens |

Aucun rang ne se saute.

## Audience

Quatre actes appellent l'ancien : femelle pleine, mère, bête sans défense, tuerie en chaîne. À bord, le bouton du registre devient « L'ancien vous attend ». Le chasseur lit ce que le masque a gardé **avant** de répondre.

- **Reconnaître** : un trophée propre à rapporter pour une tuerie, deux pour les autres actes.
- **Demander la lecture du masque** : une chaîne ouverte par au moins deux bêtes affrontées de face est excusée. Sinon la réparation s'allonge d'une prise.
- Récidive : une prise de plus. Plafond : quatre.

Pendant la réparation, le rang est gelé tel quel et les anciens ne confient plus d'appel. L'appel déjà accepté reste valable. Une prise propre est prise de face ou sans être vu.

## Mandats

Dès le rang Blooded et avec un nom propre, les anciens proposent deux fugitifs. Un mandat traverse deux mondes :

1. la **capsule** du fugitif, captée en vol bas, lue à pied, donne le monde où il se cache ;
2. le **fugitif** vient comme un banni ordinaire. Vaincu sous serment, il est lié et rendu vivant. Sans serment, le mandat se clôt sans lui et rapporte moins ;
3. le **compte rendu** se fait à bord. Il donne de la matière, jamais d'honneur.

## Voie bannie

- On quitte le clan de soi-même, ou à la troisième faute jugée.
- Les bannis laissent alors passer le chasseur ; les anciens ne lui confient plus ni appel ni mandat.
- Un **justicier** suit sa piste, une fois par pose. Il suit aussi un chasseur qui laisse une faute sans réponse pendant trois autres prises.
- Le justicier ne se fait pas exploser et ne trahit pas un serment. Vaincu, il reprend son arme et part vivant. Vainqueur, il ramène le chasseur à sa navette. Un voile tenu à plus de 14 m pendant 12 s le sème (2 s en 2D, où la carte est bien plus petite).
- **Retour** : quatre trophées propres et un justicier affronté, gagné ou perdu. Le rang acquis est rendu et le compte des fautes repart.

## Interprétations

Seuils d'honneur (ramenés au plafond de 1 000 de SPEE), les épreuves, les cinq codes et leur répartition, les phrases de l'ancien, le barème, les noms des justiciers, les motifs des mandats, la forme de la capsule réemployée et toutes les durées. La 2D bannissait après la perte de 120 puis 380 d'honneur ; SPEE n'en retire jamais.

## Contrôles

- `tests/spee-exo-honor.test.mjs` (neuf tests) et `tests/spee-exo-mandates.test.mjs` (six tests).
- `node scripts/qa-spee-exo-hunt.mjs tribunal` : audience, refus, réparation, appels fermés, bureau et téléphone ; code annoncé à la pose.
- `node scripts/qa-spee-exo-hunt.mjs mandat` : capsule, fugitif lié, justicier vaincu, départ du clan. Vie et dégâts des adversaires réduits pour le robot.
- Captures relues : `production/qa/evidence/spee-justice-20261227/`.
- Équilibrage jamais éprouvé en partie longue.

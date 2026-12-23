# SPEE · Planètes vivantes : mœurs des bêtes et catastrophes (23/12/2026)

Story : `SPEE-VIVANT-V23`. Demande de l'utilisateur du 23/12 : « des planètes vivantes ».

Rien n'est mis en scène devant le chasseur. Les bêtes suivent l'heure du vrai soleil de leur
système, et chaque catastrophe a une date et un lieu calculés : deux passages au même moment
trouvent la même chose.

## Mœurs des bêtes

| Mœurs | Ce qui se passe |
|---|---|
| Familles et troupeaux | Les bêtes restent près de leur aîné. L'alarme de l'une gagne ses voisines. |
| Jeunes | Ils suivent un adulte, tournent autour de lui et jouent. |
| Meutes | Les prédateurs d'une même famille choisissent une seule proie, l'encerclent et partagent la prise. |
| Jour et nuit | La nuit, le troupeau repu dort et une sentinelle veille. Le jour, les prédateurs repus restent à la tanière. |
| Eau | Les troupeaux vont boire au point d'eau le plus proche. |
| Reproduction et retour | Naissances comme avant. Une région vidée est repeuplée hors de vue, à partir de ses voisines. |
| Peur | Les bêtes fuient une catastrophe avant que les instruments la signalent. |

Le panneau du monde dit ce qui se passe autour : « Meute en chasse », « Troupeau à l'eau »,
« Troupeau endormi »…

Correction au passage : dans l'ancienne simulation, les prédateurs disparaissaient partout au
bout de 40 minutes environ. Ils se maintiennent maintenant, de jour comme de nuit.

## Catastrophes : 24 sortes, 11 mécaniques

Une date toutes les 18 minutes environ. Chaque monde parcourt toutes celles de son milieu avant
d'en répéter une. Villes et hameaux sont épargnés.

| Mécanique | Catastrophes | Comment en sortir |
|---|---|---|
| Colonne | Tornade, trombe d'eau, tourbillon de feu, derviche de verre, volute de spores | Partir en travers de sa route |
| Front | Tsunami, coulée de boue, avalanche, nuée ardente, dune marcheuse, marée de spores | Monter, ou sortir du couloir |
| Montée | Crue, montée d'acide | Quitter la cuvette |
| Séisme | Tremblement de terre, séisme de glace | Ne pas courir, éviter les failles |
| Volcan | Éruption : cône, bombes, coulée de lave, panache | S'éloigner, surveiller le ciel |
| Jets | Champ de geysers, jets cryovolcaniques | La vapeur annonce chaque jet |
| Foudre | Orage de foudre | Quitter les lueurs au sol |
| Pluie | Pluie acide, pluie de diamants | S'abriter |
| Éclosion | Cristaux qui jaillissent du sol | Quitter les fentes. Les grands se récoltent ensuite (1 à 3 cristal) |
| Gravité | Marée de gravité | Sans danger : bonds quatre fois plus portés |
| Impulsion | Impulsion magnétique | Voile et visions coupés à chaque onde, charge qui fuit |

- **Annonce** : 4 minutes avant dans le panneau, 45 secondes avant par une alerte.
- **Journal** : une catastrophe traversée de près s'inscrit une fois au carnet.
- **Honneur** : aucun. Survivre n'est pas une prise.
- Registre strict `spee.exo.wrath` ; illisible, il est conservé et jamais remplacé.

Réglages : `app/game/spee/data/exoWrath.json`. Règles : `exoWrath.ts` ; session :
`exoWrathSession.ts` ; rendu : `ExoWrathView.ts` ; sons : `exoWrathSounds.ts` ; mœurs :
`biosphere.ts`. Durées, dégâts et portées sont des **choix de jeu**. La franchise ne fournit pas
de modèle pour ces phénomènes : ce lot est une création du projet.

## Vérifié

- `tests/spee-exo-wrath.test.mjs` (14 essais), `tests/spee-exo-habits.test.mjs` (6 essais) ; types
  et lint ; suite SPEE complète.
- Recette navigateur : `node scripts/qa-spee-exo-hunt.mjs catastrophes catastrophetactile`
  (`SPEE_QA_EVENT=tsunami,seisme` pour en choisir).
- Captures relues : `production/qa/evidence/spee-vivant-20261223/`.

## Limites

- Tornade : modèle vérifié sur banc isolé ; en jungle, la végétation et le relief la masquent en partie.
- Équilibrage calculé, pas joué longuement. Sons synthétisés, non écoutés. Aucune mesure sur une
  vraie carte graphique.
- Le relief et les arbres ne sont pas détruits. La navette n'est pas endommagée.
- Une bête déjà engagée contre le chasseur, les montures, les chiens et la grande migration ne
  réagissent pas aux catastrophes.
- Une seule catastrophe de chaque mécanique est dessinée à la fois : la plus proche.

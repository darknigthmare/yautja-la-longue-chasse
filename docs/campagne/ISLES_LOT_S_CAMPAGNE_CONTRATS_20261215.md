# The Isles — lot S : la campagne jusqu'au dénouement, les contrats du clan et les primes (15 décembre 2026)

Story : ISLES-LOT-S. Décisions de référence : GD1 (trois boucles), GD7 (durée selon la cible), GD9 (campagne en chapitres
sur le fil rouge ARGOS, Hale, Bad Blood) de `ISLES_DECISIONS_DESIGN_20261215.md`.

## 1. Chapitres CH-10 à CH-15 (`app/game/data/islesFilDeChasseV1.json`)

Le siège d'Ironhook (CH-09) ne clôt plus la campagne. Six chapitres la mènent au dénouement :

| Chapitre | Fil | Ce qui le clôt |
| --- | --- | --- |
| CH-10 Les têtes nommées | Hale | trois primes prises (`primesMin: 3`) |
| CH-11 Le Banni des collines | Bad Blood | la prime du Banni, à Solana (`primes: ["le-banni"]`) |
| CH-12 Le cordon brisé | ARGOS | cordon à l'étape 5, ou drapeau `cordonDown` (fin « Le laisser à ARGOS ») |
| CH-13 Les mains de Hale | Hale | primes du Guetteur de la lande (Highland) et de Corwin Ashby (Halcyon Cay) |
| CH-14 Le sang de Grayhaven | Bad Blood | Vash'Tar jugé (`vashtarJudged`, `vashtarKept` ou `vashtarErased`) et prime de l'Effaceur d'ARGOS |
| CH-15 La Longue Chasse | ARGOS | Hale clos (`haleArcEnded`), Vash'Tar jugé, siège tenu (I-SG-01 ou `siegeDone`) et dix primes |

Nouvelles parties de condition, lues par `islesFilChapitreV1` : `flagsAll` (tous ces drapeaux), `primes` (ces primes prises ;
une nouvelle tête `id~n` compte pour la sienne), `primesMin` (au moins N primes, têtes revenues comprises). Les primes viennent de
`bountiesClaimed` du profil (champ existant) : aucun champ de sauvegarde ajouté. La progression affichée lit d'abord les primes.
Une ancienne sauvegarde garde son chapitre : un chapitre plus loin fini vaut toujours pour les précédents.

## 2. Contrats du clan (`app/game/data/islesStoryV2.json`, `contracts`)

- 26 modèles propres à une île (`islands`, `target`), deux par île hors Verdant, et deux de plus à l'autel de Verdant
  (`anaconda-nuit`, `jaguar-aube`). Un modèle dont la cible n'est pas parmi les proies dignes de l'île n'est pas tiré.
- Cibles : bêtes dignes (honneur ≥ 5, hors eau profonde) ou Oomans armés et dignes (`armed`, honneur > 0). Jamais un civil
  désarmé ni un enfant : le tirage ne connaît que ces deux réserves, et un enfant ne paie jamais.
- Récompenses 100 à 200, dans les bornes des contrats existants : plus pour la lame, l'invisible et les grandes bêtes
  (ours polaire 200, mutant de Grayhaven 180), moins pour un contrebandier de nuit (100). Rang de réputation 1 à 7.

## 3. Primes (`app/game/data/islesStoryV2.json`, `bounties`)

Six primes du clan (`clan: true`, hors des douze de la Bible) pour que chacune des quatorze îles ait la sienne :
Le Charognard du mur et L'Effaceur (Grayhaven), Le Peseur (Steelwater), Le Passeur des collecteurs (Eastbank, collecteurs et
aéroport seulement, jamais le zoo ni les parcs), Le Guetteur de la lande (Highland), Corwin Ashby (Halcyon Cay). Même majoration
que les autres (santé × 1,8, dégâts × 1,27 du type) ; récompense 300, L'Effaceur d'ARGOS 350 (plafond des primes : 400).

## 4. Branchement en jeu (`app/game/IslesModeV1.tsx`)

Les règles du jour `islesStoryHuntRulesV2` et `islesStoryVerdantContractsV2` étaient testées mais jamais lues par le mode : les
primes et contrats ajoutés par les lots précédents dans `islesStoryV2.json` n'apparaissaient pas en jeu. La boucle de chasse
recalcule désormais les règles quand la réputation, le jour, la nuit ou les drapeaux changent (cache par clé). Les types de
personnes des primes sont créés une fois à partir de toutes les primes. Crochet QA : `qaHuntKill`.

## 5. Vérifications

- Tests : `tests/isles-lot-s-campagne-contrats.test.mjs` (données, passage de chapitre jusqu'au dénouement, contrat pris et rendu
  et prime prise une fois sur chaque île) ; `isles-fil-de-chasse-v1`, `isles-story-v2`, `isles-archipelago-hunt-v1` mis à jour.
- Recette : `production/qa/evidence/isles-lot-s-20261215/` (README : vérifié, partiel, non observable).

## 6. Interprétations à valider

- « Dénouement » : CH-15 exige les trois fils clos et dix primes ; il se clôt par la scène originale I-SC-14 (section 7).
- Le cordon (CH-12) peut être brisé par le sabotage ou par la fin « Le laisser à ARGOS », qui pose déjà `cordonDown`.
- Décisions du propriétaire (15 décembre 2026) : les primes restent des Oomans armés, les bêtes passent par les contrats et les
  légendaires ; une prime tuée à la lame peut aussi remplir un contrat « à la lame » ouvert, et les deux récompenses se cumulent.

## 7. Scène finale I-SC-14 « Le trait de clôture » (`app/game/data/islesStoryScenesFinV1.json`)

- Scène originale, hors de la Bible : elle vit dans son propre fichier pour que les treize scènes de `islesStoryScenesV2.json`
  restent intactes ; `islesBibleRuntimeV1.ts` l'ajoute à la suite des treize.
- Déclencheur : quand CH-15 est clos, le mode lève une fois le drapeau `longueChasseClose` (`denouement` de
  `islesFilDeChasseV1.json`, fonction `islesFilDenouementDuV1`). La scène s'ouvre où que soit le chasseur et l'attend à l'autel.
- Contenu : Sœur-de-Pierre, gardienne de l'autel de Verdant, dit ce qu'elle a pu percevoir elle-même : les barques passées au nord
  sans escorte (ARGOS), la fin de Hale et le jugement de Vash'Tar, rendus devant elle à l'autel. Le chasseur pose la main sur
  l'autel (G) ; elle trace au charbon d'os le « trait de clôture » sous toutes ses marques. C'est une coutume originale de la
  gardienne : elle le trace une seule fois pour un même chasseur, et c'est elle qui témoigne, pas lui. Résultat : le drapeau
  `longueChasseDite` et l'entrée de codex « La Longue Chasse » ; les contrats et les primes continuent.
- Correctif lié : la touche G à moins de 20 m de l'autel envoie maintenant `interact` avec le tag `autel` aux scènes. Aucun
  code ne le produisait, donc I-SC-11 « L'arme rendue » restait aussi bloquée sur son attente.

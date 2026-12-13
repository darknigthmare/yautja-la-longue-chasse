# The Isles — Grayhaven : activités des ruines et jugement visible

13 décembre 2026 · suite de la Bible, décision E

Code : `app/game/isles/islesBibleSuiteGrayhavenV1.ts` (règles dans `ISLES_SUITE_GRAYHAVEN_RULES_V1`) ; tests : `tests/isles-bible-suite-grayhaven-v1.test.mjs`.
Source : [fiches de Grayhaven](ISLES_GRAYHAVEN_FICHES_20261122.md), sections 2, 6 et 7.3. Tous les chiffres ci-dessous sont *(proposés)* et se règlent dans les données.

## 1. Calendrier de jeu et fête du port

- **Année de jeu : 73 jours du monde.** Chaque jour de jeu couvre 5 jours du calendrier (365 / 73). Le jour 0 du monde est le 1er janvier 2026.
  Une année réelle de 365 jours du monde rendrait la fête presque introuvable ; avec 73 jours, le joueur rencontre la fête au fil d'une partie normale.
  `yearDays: 365` restitue un calendrier fidèle.
- **Date de la fête :** la nuit du **14 août**, soit le jour 45 de l'année de jeu, de **20 h à 4 h**.
- **Une fois par année de jeu.** Le joueur assiste à la fête s'il reste 20 s près de la place sans être vu des Restés : il gagne 200 points d'honneur et, la première fois, l'entrée de codex « La fête du port ».
  S'il est vu, le compteur repart à zéro et Agnès réagit. La fête a lieu même si le joueur est absent.
- **Combat interdit** sur l'île pendant la nuit (Bible). Une attaque **rompt la fête** de l'année : −200 points d'honneur, les lanternes s'éteignent et les Restés descendent aux abris. La fête suivante a lieu l'année d'après.
- **Lanternes :** une par année depuis 2003 (23 en 2026, plafond de 40), plus **celle de Vash'Tar** si le drapeau `harbourFeastLantern` est posé. Elles restent accrochées toute l'année et ne s'allument que la nuit de la fête.

## 2. Aider les Restés (répétable)

| Aide | Lieu | Geste | Recharge |
| --- | --- | --- | --- |
| L'eau d'Agnès | 1N.5, devant sa maison | maintenir G 3 s | 24 h du monde |
| La station de Benedict | 1N.4, station de dépôt | maintenir G 4 s | 24 h |
| Le potager des Pike | 1N.4, toit des Pike | 2 ou 3 charognards armés, tirés au sort par la graine, à abattre | 24 h |

- La Bible demande d'aider **sans être vu**. Une aide faite sans être vu donne 80 points d'honneur la première fois, puis 30, ainsi qu'un **objet de 2003**. La réserve compte 12 objets, partagée avec le marché.
- Vu par un Resté : l'aide est faite, mais elle ne rapporte que 10 points d'honneur, aucun objet, et sa recharge passe à 48 h. Le Resté réagit par une réplique de peur.
- Blesser un Resté : l'aide échoue et est signalée comme faute grave, que la phase 2 applique avec la règle déjà en place. Recharge de 168 h.
- Pendant la fête, aucune aide n'est proposée : les Restés sont sur la place.

## 3. Le marché noir de Mara (répétable)

Le marché ouvre après I-GH-06 si Mara a été épargnée (`maraSpared`) et jamais achevée. Il se tient au grand magasin.
Prix en trophées : `max(1, ⌈base × palier d'honneur × 0,75 si Mara a été honorée × 0,9 si elle a vu la lanterne⌉)`.

- Paliers d'honneur : moins de 0 → ×1,5 ; de 0 à 1499 → ×1 ; de 1500 à 4999 → ×0,85 ; 5000 et plus → ×0,7.
- **Ce que Mara peut percevoir :** les trophées qu'on lui tend (l'honneur du joueur), la façon dont elle a été laissée sur le toit (épargnée ou honorée) et la lanterne de plus. Elle a vu cette lanterne si elle était épargnée l'année où elle a brûlé. Elle **ne connaît pas** la sentence de Verdant.
- Offres : un objet de 2003 (base 2, toutes les 24 h) ; 4 composants (base 1, toutes les 24 h) ; le plan du mur (base 3, vendu une seule fois, dévoile la zone 1N.2).

## 4. Les trois camps de charognards (une fois chacun)

| Camp | Zone | Armés | Véhicules | Récompense |
| --- | --- | --- | --- | --- |
| Le camp du pont effondré | 1N.2 | 4 | 1 camionnette bardée de tôles | 250 points d'honneur, 5 composants |
| Le camp de l'hôpital (gens de Mara) | 1N.4 | 5 | 1 camion blindé bricolé | 300 points d'honneur, 6 composants, 1 fragment |
| Le camp de la lisière | 1N.1 | 3 | 2 engins blindés de plaques d'égout | 250 points d'honneur, 7 composants |

- Les camps ne contiennent que des adultes du type `charognard`. Aucun lycéen ni enfant n'y est placé (`islesSuiteGrayhavenValidateV1` le vérifie).
- Si Mara est épargnée avant que le camp de l'hôpital soit vidé, ses gens s'en vont. Le joueur trouve une bâche : « Partis. Ordre de Mara. » La saison « Les cendres » suit déjà cette logique : les charognards épargnés ne sont plus des proies.

## 5. Jugement visible

| Lecture | Effacer son nom | Garder son nom avec la faute |
| --- | --- | --- |
| Autel de Verdant | pierre nue, masque brisé (`la-pierre-nue`) | marque de Vash'Tar (`vashtarAltarMark`), masque sur l'autel, gravure `le-nom-et-la-faute` |
| Lanterne de Vash'Tar | aucune | accrochée, allumée la nuit de la fête (`harbourFeastLantern`) |

Les drapeaux priment sur la sentence. Une ancienne sauvegarde qui porte les drapeaux sans sentence montre donc quand même la marque.

### Ce que chacun peut savoir (fiche de relecture)

- **Sœur-de-Pierre**, à l'autel, était présente à la sentence. Ses réactions passent d'abord par un geste : le pouce sur la date gravée, ou la poussière balayée de la pierre nue.
- **Les Restés** ne voient jamais l'autel. Ils voient les lanternes, le seau plein, les néons et les tôles abandonnées. Ils parlent du résultat de l'aide, jamais de celui qui l'a apportée. Aucune de leurs répliques ne nomme la sentence.
- La lanterne de plus est rattachée à **Agnès** et au **dessin d'enfant de 2003** (trace 20, dans sa maison) : « Et celle-là pour celui du dessin. Il était sur la place, lui aussi. » Le geste appartient à Agnès et à son souvenir.
- **Mara** ne parle de la lanterne que si elle l'a vue (`feastLanternSeen`).

### Question ouverte

La Bible relie la lanterne de plus à la sentence « garder ». Pourtant, rien de ce que les Restés peuvent percevoir n'explique qu'ils l'allument seulement dans ce cas. Pistes pour la phase 2 :

- (a) le joueur rapporte à Agnès le dessin de la trace 20 après la sentence ;
- (b) on assume la coïncidence, sans la commenter.

La version actuelle applique (b) : le texte d'Agnès ne prétend rien savoir de la sentence.

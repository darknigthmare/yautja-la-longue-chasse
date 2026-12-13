# The Isles — Suite de la Bible, section F : accueil, difficulté, accessibilité (2026-12-13)

Source : [ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md](ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md) §1, §2, §5, §6.
Code : `app/game/isles/islesBibleSuiteOnboardingV1.ts`, `app/game/isles/islesBibleSuiteSettingsV1.ts`.
Tests : `tests/isles-bible-suite-onboarding-v1.test.mjs`, `tests/isles-bible-suite-settings-v1.test.mjs`.

## 1. Chasse guidée de Verdant

**Qui guide.** Sœur-de-Pierre garde l'autel du terrain commun. Elle intervient parce qu'un nouveau venu doit
prendre devant elle une première proie propre avant qu'elle lui confie un contrat de l'autel. Son intervention
s'achève quand le chasseur accepte ce contrat ; ensuite elle « regarde de loin » (conseils). Elle parle par
glyphes sur le masque (canal `glyphes`) ; les sous-titres en sont la traduction. Elle ne félicite pas : elle
désigne, puis se tait. Si un non-combattant est blessé pendant la chasse guidée, elle se détourne (une fois).

**13 étapes** (Bible, minutes 2 à 20) : autel → vue (rotation + zoom) → marche (15 m) → camouflage →
marquer le sanglier → le prendre → marquer le braconnier armé → le prendre → trophée → canopée (couche
« hauteur ») → ouvrir le repaire derrière les chutes → exposer le trophée → accepter le premier contrat.

Choix et raisons :
- **Conditions cumulatives** : une étape déjà faite (camouflage activé en avance) se ferme tout de suite ; le
  joueur n'est jamais bloqué pour avoir anticipé.
- **Relance unique** par étape après 45 à 120 s selon la difficulté de l'étape ; jamais de blocage du jeu.
- **Hors de Verdant**, le guide se tait mais compte les actions ; il reprend au retour.
- **Passer** : une étape ou toute la chasse, depuis la pause ; **recommencer** depuis les réglages.
- Une sauvegarde ancienne (réputation > 1 ou mission faite) démarre avec la chasse guidée « terminée ».
- La couche « dessous » est un conseil, pas une étape : Verdant ne garantit pas encore un accès souterrain
  sur le chemin du repaire.

## 2. Conseils contextuels

13 conseils, chacun **montré une fois** (mémoire `tipsShown`), **40 s minimum** entre deux conseils, priorité
au plus important. Pendant la chasse guidée, seuls les conseils de sécurité passent : « non-combattant en vue »
(cercle barré : jamais une proie) et « santé basse ». Désactivables (`onboarding.tips`), réinitialisables.

## 3. Difficulté

| Valeur | Normal | Réalisme | Hardcore | Origine |
| --- | --- | --- | --- | --- |
| Vue des humains | × 1 | × 1,25 | × 1,25 | Bible |
| Montée de l'alerte | × 1 | × 1,25 | × 1,5 | Bible |
| Perte de l'alerte | 30 s | 60 s | 90 s | Bible |
| Trophées non exposés perdus à la mort | non | non | oui + 1 niveau de réputation | Bible |
| Contamination de Grayhaven | × 0,75 | × 1 | × 1,5 | **choix** (lente/moyenne/rapide) |
| Marques automatiques | oui | non | non | Bible |
| Temps de scan | × 1 | × 1,5 | × 1,5 | **choix** (« scan plus long ») |
| Marque « incertain » | oui | oui | non | Bible |
| Contrat de l'autel (honneur) | 50–120 | 80–160 | 120–200 | **choix** dans « 50 à 200 » |

Règles : Normal ↔ Réalisme à tout moment ; Hardcore se choisit seulement à la création et ne se quitte pas.
En ligne : chasse libre = difficulté de l'**hôte** ; modes compétitifs et Chasse inversée = **Normal fixe**
(choix, constante `ISLES_FIXED_ONLINE_DIFFICULTY_V1`).

## 4. Accessibilité

- Sous-titres (activés par défaut) ; taille du texte petit 0,85 / normal 1 / grand 1,25 / très grand 1,5.
- Durée d'une ligne : 15 caractères par seconde, 3 s minimum.
- Modes daltoniens : standard, protanopie, deutéranopie, tritanopie, monochrome. La vision thermique a une
  rampe de 5 teintes dont la luminosité monte toujours (lisible sans la couleur). Les marques ont **toujours**
  une forme propre (losange proie, triangle armé, cercle barré non-combattant, éclair alerte, chevron allié,
  étoile objectif, anneau pointillé incertain) et un contour noir ou blanc selon la luminance.
  Ces couleurs sont fonctionnelles : la direction artistique peut les ajuster en gardant formes et écarts.
- Moins d'effets : secousses, flashs, flou de 0 à 1 ; préréglage « moins d'effets » = 0 / 0,25 / 0.
- Fenêtres longues en solo : × 1,5 ; jamais en ligne.
- Touches : 33 actions réassignables au clavier (2 touches chacune) et à la manette (1 bouton, 0 à 15).
  Échap met toujours en pause ; flèches, Tab et touches système réservées. Un conflit se résout par
  **échange** ; deux actions de contextes exclusifs (chasse libre / Chasse inversée) peuvent partager une touche.

## 5. Entraînement à la Chasse inversée

Proposé avant la première partie de chaque camp, **facultatif** (décision de l'utilisateur, la Bible §2 disait
« obligatoire »). Passé, il n'est plus proposé automatiquement mais reste rejouable depuis le menu. Côté Yautja :
Sœur-de-Pierre, 6 étapes (marquer, isoler, trophée, voix proche, radio, reddition). Côté humain : aide
d'interface, 5 étapes (pièce, capacité de rôle, relever, extraction, se rendre). Verdant, Yautja IA à × 0,6.

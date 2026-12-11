# V285 — mandibules sur les quatre clics réellement émis

## Défaut reproduit et comportement corrigé

La voix synthétique de production émet quatre accents aux temps **0 / 0,16 /
0,37 / 0,67 seconde**. L'ancienne courbe faciale suivait une oscillation régulière
pendant tout le reçu. Elle ouvrait presque totalement son articulation de clic à
**0,540 s**, au milieu d'un intervalle sans accent, et ne montrait qu'une ouverture
de **0,0033** au premier accent à **0,018 s**.

Le planning commun `yautjaVocalTimingV285.ts` alimente maintenant les délais et
durées du synthétiseur ainsi que les quatre accents du visage. Les données sonores
restent exactement identiques : notes, bruits, fréquences, gains, filtres, variantes
et temps de source. L'ouverture de la mâchoire, la compression de gorge et les
quatre mandibules asymétriques suivent l'âge du **reçu synthétique réellement
accepté**. Elles retombent exactement à zéro entre les accents, sauf effort physique
distinct explicitement demandé à l'acteur.

L'entrée d'un clic synthétique dure 15 ms au lieu des 100 ms génériques qui
absorbaient sa première attaque. Le mélange commence toujours à la dernière pose
affichée. Il ne modifie ni le reçu, ni son horloge, ni la pose du corps. Les gestes
des yeux et du haut du visage restent des couches indépendantes. Masque opaque,
demi-masque, mouvement réduit, pause, arrêt, mort et reprise conservent leurs
propriétaires précédents. `sampleHuntFace` transmet uniquement le champ `source`
déjà présent dans le reçu ; aucun raccord supplémentaire de scène n'est requis.

| Âge du reçu | Ancienne ouverture | Ouverture corrigée | Signal synthétique |
| --- | ---: | ---: | --- |
| 0,018 s | 0,0033 | 0,3786 | Premier accent |
| 0,320 s | 0,0874 | 0 | Intervalle entre accents |
| 0,540 s | 0,3687 | 0 | Intervalle entre accents |
| 0,688 s | 0,1214 | 0,3800 | Quatrième accent |

Les valeurs exactes et empreintes des modules figurent dans
`click-sync-before.json` et `click-sync-after.json`. Le premier tableau utilise un
reçu immuable contrôlé ; la vérification Web Audio réelle est distincte ci-dessous.

## Vérification

- **Régression avant correction : 3/9 cas réussis, 6 échecs.** Même fichier de test,
  mêmes assertions et même empreinte avant/après ; voir `tests-before.log`.
- **Après correction : 53/53 cas réussis, aucun saut.** Neuf nouveaux cas et les
  suites existantes de mélange, cycle de vie, retour d'horloge et audio ; voir
  `tests-after.log` et la commande complète dans `verification.json`.
- **ESLint ciblé : code de sortie 0** sur les quatre modules, le test, la fixture
  et la recette ; voir `lint-final.log`.
- **Navigateur final : 3/3 contrôles réussis**, zéro erreur de page, quatre PNG
  originaux servis depuis leurs blobs Git et sources inchangées pendant la
  recette. Voir `browser/verification.json`.

La recette navigateur reste volontairement petite : elle charge le rendu facial
de production, le vrai canal `YautjaVocalAudio`, les quatre têtes V62 et aucun
framework de scène. Elle vérifie les pixels modifiés sur les quatre familles,
rend réellement la synthèse dans `OfflineAudioContext`, puis clique le bouton
d'émission avec un `AudioContext` actif et conserve la trace des trames reçues.
Le premier onset hors ligne est réellement échantillonné et dessiné avant
l'avancée du contexte audio. Les temps de suspension quantifiés par le navigateur
sont enregistrés à côté des temps demandés.

Dans la trace audio réelle, les quatre attaques donnent une ouverture comprise
entre **0,367 et 0,380**. Les trois intervalles vérifiés à **0,145 / 0,320 /
0,540 s** ont à la fois une articulation nulle et un RMS sonore exactement nul.
La petite queue du filtre dans la fenêtre centrée sur **0,130 s** reste mesurée
séparément : **RMS 1,5836 × 10⁻⁶**, sous la limite explicite **10⁻⁵**. Le WAV PCM16
conserve deux échantillons d'amplitude 1 dans cette fenêtre. Cette queue n'est
pas présentée comme un silence mathématique et le son n'a pas été retouché.

Fichiers directement relisibles :

- `browser/native-four-family-click-sync.png` : avant/après sur les quatre
  surfaces natives agrandies, à l'attaque puis dans l'intervalle de silence.
- `browser/native-click-review.png` : page de recette après l'émission réelle.
- `browser/four-original-synthetic-clicks.wav` : rendu de la synthèse existante.
- `browser/offline-audio-and-face-trace.json` : horloge audio réelle, articulation
  et mesures acoustiques.
- `browser/live-received-click-trace.json` : trames effectivement affichées après
  le clic de souris, avec retour au repos.

Les essais `browser-attempt01` et `browser-attempt02` sont conservés avec leurs
recettes exécutées, empreintes et rapports en échec. Le premier avait omis le
rendu de l'onset avant d'exiger une attaque pleine à sa première trame. Le second
exigeait un zéro flottant dans une fenêtre comprenant encore la queue de filtre.
La preuve finale distingue ces deux phénomènes ; aucun résultat historique n'est
réécrit et aucun test applicatif existant n'est affaibli.

## Relecture et limites

Guides consultés : `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, références épinglées
`custom-engines` et `game-feel`, documentation locale Next `use-client`, chapitre
`docs/campagne/culture-yautja/README.md`, fiche `RELECTURE_DES_CREATIONS.md` et
`GESTES_ET_VOIX.md`.

La scène visée est l'émission de clics d'un chasseur individuel déjà propriétaire
du reçu. La correction n'ajoute ni sens linguistique, ni indice de perception,
ni décision culturelle : elle relie l'articulation visible à un son que ce corps
émet réellement. Les durées et amplitudes sont des conventions originales de
*La Longue Chasse*. La distinction du son organique, du regard, de l'effort et de
la coque du masque suit la direction locale des gestes et des voix.

L'inspection de la planche conserve silhouettes, teintes et surfaces des quatre
familles ; aucun îlot facial détaché ni nouveau repère n'est introduit. Cette
inspection technique ne remplace pas la validation artistique humaine. Les
statuts de production, notamment l'absence de certification **1:1**, restent
inchangés.

Les enregistrements réels sans repères temporels conservent leur ancienne courbe
générique ; on ne leur attribue pas arbitrairement les quatre accents synthétiques.
Les têtes utilisateur ne reçoivent aucun repère anatomique inventé. Aucun PNG,
sprite, masque, palette ou identifiant d'équipement n'est modifié. La recette ne
prouve ni le parcours complet des scènes de chasse, ni les performances du jeu,
ni un typage global du projet.

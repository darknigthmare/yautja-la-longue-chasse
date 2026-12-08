# V270 — Capture sonore du biomasque

## Raccord livré

Le contrat Congo `T-CT-07A` utilise déjà `radios-a`, `radios-b` et `imitation`.
Le nouveau retour visuel est branché sur ces événements réels :

1. `EarthFieldPanel.send` transmet `field-act` au propriétaire de la campagne.
2. `GameClient.commandEarthV171` valide l’ordre avec `commitEarthOkavangoV171`,
   puis vérifie `persistSocialProgress` avant de renvoyer `true`.
3. Seulement après cette réussite, `congoCapturedFrequencyV270` autorise le retour
   de capture de la fréquence A ou B.
4. `EarthCongoVoiceBank.capture` lance le média de jeu correspondant dans le même
   geste utilisateur. A possède une phrase ; B enchaîne ses deux phrases.
5. Le HUD confirme « Empreinte mémorisée » uniquement lorsque `view.completed`
   contient réellement la fréquence concernée, après la phase de présentation.

La progression existante reste immédiate et sauvegardée par son propriétaire.
L’animation est un retour de cette action : interrompre **l’écoute** ne retire pas
une voix déjà enregistrée. Un retour `false`, y compris un échec d’écriture, ne
lance ni le média, ni la bande, ni un message de réussite. Le chargement d’une
partie contenant déjà les voix ne déclenche pas rétroactivement de capture.

L’audit de la suite V270 confirme que cette banque Congo est le seul parcours
d’enregistrement vocal implémenté. Les leurres sonores de Hunt et d’Isles sont
des gadgets de diversion : ils ne capturent pas de phrase et ne déclenchent donc
pas cet affichage d’enregistrement.

## Présentation et audio

- Bande SVG rouge, glyphes géométriques, repères fins, trace et curseur de capture.
- États acquisition, capture, analyse, mémorisé ; relecture distincte, pause,
  interruption et média indisponible.
- L’enveloppe est calculée sur le PCM décodé du MP3 existant. La fenêtre de trace
  suit `HTMLAudioElement.currentTime`, y compris après un changement de position.
  Les événements du média synchronisent aussi la trace et le temps en pause,
  lorsque la boucle d’animation est arrêtée. Un changement de fichier remet
  l’horloge de présentation à zéro.
  Aucune amplitude aléatoire n’est présentée comme une mesure.
- Aucun accès au microphone : seules les voix de jeu de
  `public/game/interface/v212/terre-voix/` sont lues/décodées.
- Un fichier absent ou non décodable conserve une trace vide. La transcription
  et la progression confirmée restent utilisables. Une erreur de décodeur garde
  priorité sur l’événement `pause` que le navigateur peut émettre ensuite.
  Si le premier extrait B est indisponible, la file tente le second extrait réel
  et nomme l’extrait manquant. La sélection et la transcription suivent toujours
  la phrase effectivement lue dans cette file.
- Le volume est celui déjà fourni par les réglages de voix ; le mode muet garde
  le retour visuel. La lecture audio reste assurée par l’élément média existant,
  sans reroutage Web Audio susceptible de le rendre silencieux.
- Pause du jeu et onglet caché arrêtent le média. La reprise de l’écoute est
  explicite. L’horloge d’analyse ne progresse pas pendant la suspension.
  Capture et relecture possèdent aussi une commande manuelle de pause ; reprendre
  conserve la position d’écoute. En mouvement normal, la pause conserve la fenêtre
  de trace courante, sans afficher prématurément le reste de la phrase.
- `prefers-reduced-motion` affiche une enveloppe fixe, sans balayage. Pendant la
  capture, seuls les échantillons déjà atteints sont révélés ; l’enveloppe complète
  apparaît à l’analyse. Le statut accessible et le chronomètre restent disponibles.
- Le changement de média annule l’ancien chargement. Le démontage annule la
  boucle visuelle, arrête/décharge le média et ferme le contexte de décodage.

La phase d’analyse dure 720 ms : **réglage de jeu**, pas mesure d’un plan du film.
Le signal dessiné est une enveloppe d’amplitude, pas un spectrogramme scientifique.

## Fichiers

| Fichier | Responsabilité |
| --- | --- |
| `app/game/EarthFieldPanel.tsx` | Déclenchement après réussite native de l’ordre et de son enregistrement. |
| `app/game/EarthCongoVoiceBank.tsx` | Sources, ordre des deux voix B, arrêt/reprise, capture et relecture. |
| `app/game/BiomaskAudioCaptureHudV270.tsx` | Affichage, décodage PCM, cycle visuel et préférences de mouvement. |
| `app/game/BiomaskAudioCaptureHudV270.module.css` | Présentation du masque, petits écrans et couleurs forcées. |
| `app/game/systems/biomaskAudioCaptureV270.ts` | Enveloppe, échantillonnage, phases et horloge testables. |
| `app/game/systems/earthCongoVoice.ts` | Filtrage fréquence/contrat/action/réussite, sans mutation parallèle. |

## Vérification de la révision initiale

Commandes ciblées :

```sh
node --experimental-strip-types --test tests/biomask-audio-capture-v270.test.mjs tests/earth-congo-voice.test.mjs
CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-biomask-audio-v270.mjs
```

Les tests Node vérifient le silence, les valeurs PCM, le changement de position,
les limites de l’horloge, l’absence de faux succès et les transitions du vrai
réducteur de terrain. Les deux tests historiques de la banque vocale passent
également : **7 tests passés** sur le lot ciblé.

La fixture navigateur monte la **banque de production** avec le **réducteur de
terrain de production** et les **MP3 réels**. Elle n’est pas un parcours complet de
la campagne. Les fins de lecture sont atteintes par le décodeur, certaines à une
vitesse de test de 3× ; aucun événement `ended` artificiel n’est injecté.

Huit contrôles ont réussi sous Chromium 158 : rejet de sauvegarde sans feedback,
capture A réelle, pause/reprise et `visibilitychange` simulé, relecture/changement
de position sans nouvelle capture, reprise de sauvegarde sans rejeu, deux voix B,
390 px/mouvements réduits/muet/interruption, et fichier média absent.
Aucune erreur JavaScript de page ni ressource nécessaire manquante n’a été
relevée lors de la dernière exécution. Le cas de média absent est une faute
injectée volontairement par le test. Le rapport final et les trois captures
sont conservés dans `production/hunt-feedback-v270/biomask/` ; le script produit
ses résultats temporaires dans `outputs/qa-biomask-audio-v270/`.

Le lint ciblé ne rapporte aucune erreur ; il conserve l’avertissement antérieur
sur la balise `img` des vignettes de voix. Le typecheck strict ciblé du HUD, de la
banque, des deux modules purs et de la fixture réussit (`tsc`, aucune émission,
résolution bundler, JSX React, déclarations CSS du dépôt). Le premier typecheck
global a été interrompu par l’environnement (`exit 137`) et n’est pas présenté
comme réussi.

## Vérification de la suite V270

La suite ajoute un test de la révélation temporelle en mouvement réduit et
étend le parcours navigateur pour les défauts constatés lors de l’audit.

```sh
node --experimental-strip-types --test tests/biomask-audio-capture-v270.test.mjs tests/earth-congo-voice.test.mjs
BIOMASK_QA_OUTPUT=production/hunt-feedback-v270/followthrough/biomask CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-biomask-audio-v270.mjs
```

**8 tests Node et 9 contrôles navigateur réussissent**, sans erreur de page ni
ressource nécessaire manquante hors pannes injectées. Le lint ciblé ne rapporte
aucune erreur ; l’avertissement antérieur sur la vignette `img` demeure.

Les contrôles supplémentaires suivent une pause manuelle de relecture, deux
changements de position pendant la pause, la transcription du deuxième extrait
B, les échantillons futurs encore masqués en mouvement réduit et une fréquence
B dont seul le premier fichier est volontairement absent. Le second fichier
est alors effectivement lu et décodé. Les garanties de sauvegarde sont toujours
vérifiées avec le réducteur de production.

Le rapport et les quatre captures de cette exécution sont conservés dans
`production/hunt-feedback-v270/followthrough/biomask/`, séparément des preuves
initiales. Le rapport enregistre les empreintes SHA-256 du bundle, des sources
compilées, du script de vérification et des médias servis. Les vues de la capture
mobile en pause et de la reprise du deuxième extrait B ont été inspectées :
trace partielle lisible, absence de débordement à 390 px, nom du fichier
indisponible et transcription du guetteur cohérents. Ces captures fixes ne
prouvent pas une fidélité temporelle au film.

## Références et limites artistiques

La pièce jointe de la demande est un WebP fixe de 199 × 108 pixels : couleurs
thermiques rouges/bleues et glyphes rouges à gauche. Elle ne contient pas les
frames nécessaires à une reproduction temporelle 1:1 de la bande sonore.
Les glyphes et la composition V270 sont une adaptation originale à l’interface
du jeu, encore soumise à une revue artistique comparative.

L’entretien direct de David Stone, cosuperviseur sonore du film de 1987, décrit
le traitement des voix par le masque, l’imitation par couches progressives,
le fond électronique et la pulsation organique :
https://designingsound.org/2010/08/06/predator-1987-exclusive-interview-with-david-stone/

Les pages utilisateur `https://movie-screencaps.com/predator-1987/page/35` et
`https://movie-screencaps.com/predator-1987/page/36` n’ont pas pu être ouvertes
par l’outil de consultation pendant cette session. Elles ne sont pas déclarées
visionnées. Cette implémentation ne réutilise aucun son extrait du film.

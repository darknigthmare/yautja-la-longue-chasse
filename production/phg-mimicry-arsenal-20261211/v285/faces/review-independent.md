# Relecture indépendante — voix et visage V285

11 décembre 2026. Relecture par l’agent du chantier pigments, qui n’a pas
modifié les modules voix/visage. Lecture du diff, des quatre modules complets,
du planificateur audio existant, des tests et des preuves enregistrées.
Aucun test supplémentaire, navigateur ou changement de code pendant cette
revue. Les sept empreintes du reçu principal et les treize du reçu navigateur
correspondent aux fichiers relus.

## Conclusion

**Aucune régression bloquante détectée dans le périmètre examiné.** Le planning
partagé reste limité aux clics synthétiques. Les sources enregistrées et les
prévisualisations silencieuses conservent leur courbe générique. La première
attaque devient visible sans supprimer la continuité avec la pose déjà
affichée. Une précision sur la portée des preuves est conservée ci-dessous.

## Contrats examinés

- **Source et audio.** Dans
  [`yautjaVocalAudio.ts`](../../../../app/game/systems/yautjaVocalAudio.ts),
  seuls les tableaux de délais/durées lisent le nouveau planning. Ils
  conservent les valeurs précédentes, vérifiées pour les trois variantes et
  les deux états de masque. La sélection des prises chargées, les priorités,
  les cooldowns, les offsets, le token et l’horloge du reçu ne changent pas.
  `source: recording` reste attribué après une lecture enregistrée acceptée.
- **Enregistrements.**
  [`huntFacePerformance.ts`](../../../../app/game/huntFacePerformance.ts)
  transmet le `source` du reçu effectivement retenu. La branche nouvelle du
  [`mixer`](../../../../app/game/facialMixerV269.ts) demande à la fois
  `cue === click` et `source === synth`. Un enregistrement, un événement muet
  ou un autre cue ne reçoit donc pas les quatre repères synthétiques.
- **Horloges et durée.** Le reçu conserve son âge audio, y compris avec un
  offset ou un retour d’horloge de scène. Les âges non finis, négatifs,
  décroissants ou arrivés à la durée du reçu sont rejetés avant le sampling.
  Le planning ne prolonge ni ne rééchelonne le reçu. Ses durées fixes de
  100/125 ms restent dans les bornes du scheduler audio existant ; son attaque
  utilise la même formule `min(18 ms, 15 % de la durée)`.
- **Entrée et interruption.** L’entrée synthétique passe à 15 ms, depuis la
  couche vocale déjà affichée, avec un âge de mélange tiré du reçu. Une
  première trame tardive peut ainsi rester neutre ; les trames suivantes
  rejoignent l’accent en cours sans le recommencer. Arrêt, préemption ou fin
  gardent la sortie de 160 ms en temps de scène et l’invalidation définitive
  de l’ancien reçu. La détente après expiration est une transition visuelle,
  pas une prolongation de la voix.
- **Pause et couches.** La pause rend la même pose mémorisée ; une voix arrêtée
  pendant la pause se détend après reprise. Mort, gestes consommés, regards,
  clignements et effort physique gardent leurs propriétaires existants.
  Les mouvements réduits retirent les oscillations automatiques et gardent
  les clics explicites. Le masque opaque neutralise toujours la partie basse
  du visage après mélange.

## Ce que les preuves établissent

Les **53 résultats enregistrés** dans [tests-after.log](tests-after.log) ont
été relus et comptés : neuf nouveaux cas et les suites existantes de mélange,
cycle de vie, retour d’horloge et audio. Ils couvrent les cas limites ci-dessus
avec des reçus contrôlés ou un double Web Audio. Cette revue ne les présente
pas comme une nouvelle exécution indépendante.

Les [trois contrôles navigateur](browser/verification.json) ont des portées
différentes :

1. **Rendu natif des quatre familles :** comparaison de pixels à deux âges
   contrôlés, 18 ms et 540 ms. Elle atteste le raccord au raster existant,
   sans prouver à elle seule une séquence audio complète.
2. **OfflineAudioContext réel :** quatre attaques échantillonnées, les trois
   intervalles silencieux et la fin. Les temps réellement quantifiés sont
   conservés. Les ouvertures **0,367–0,380** concernent ce contrôle hors ligne.
   La faible queue de filtre à 130 ms est mesurée séparément ; le zéro exact
   est exigé à 145/320/540 ms.
3. **Bouton et contexte audio actif :** reçu synthétique réel, trames affichées,
   au moins un pic supérieur à 0,2, repos dans l’intervalle 500–640 ms et repos
   final. Ce contrôle n’exige pas un pic maximal pour chacun des quatre clics.
   La [trace sauvegardée](browser/live-received-click-trace.json) montre des
   maxima par accent de **0,296 / 0,378 / 0,347 / 0,361**. Sa première trame à
   20,3 ms reste neutre, puis atteint 0,296 à 31,9 ms : cela correspond à
   l’entrée continue d’une première trame tardive, et non à une attaque
   mesurée à 0,38 dans ce parcours live.

La phrase sur les quatre ouvertures 0,367–0,380 doit donc rester attribuée à
la **trace hors ligne**, sans l’étendre au parcours live. Les preuves ne
certifient ni tous les framerates, ni la sortie physique des haut-parleurs,
ni les scènes complètes de chasse, ni des enregistrements vocaux synchronisés
sur des repères anatomiques absents. Aucune validation artistique humaine,
précision PHG/film à 1:1 ou vérification globale de type n’en découle.

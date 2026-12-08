# V272 — bande sonore, attente du média et verrouillage de l’empreinte

## Écarts corrigés

La capture Congo conserve les ordres `radios-a`, `radios-b` et `imitation`, les
MP3 du projet, le réducteur de terrain et la confirmation de sauvegarde existants.
Cette passe améliore la bande du biomasque et son comportement lorsque la lecture
est suspendue ou manque de données.

### La trace garde les attaques brèves

La fenêtre mobile prélevait un seul point de l’enveloppe pour chaque colonne
affichée. Un pic bref situé entre deux points pouvait donc disparaître. Chaque
colonne agrège maintenant le maximum des intervalles PCM qu’elle recouvre.
Une attaque reste visible même lorsque le nombre de colonnes est réduit.

L’intervalle PCM contenant encore des échantillons futurs attend d’avoir été
entièrement atteint par l’horloge du média avant d’être révélé. Le silence garde
une amplitude nulle ; aucune amplitude aléatoire ni onde décorative n’est ajoutée.

### Glyphes, tête d’écriture et empreinte verrouillée

Les quatre glyphes se mettent en évidence successivement selon le temps réel du
média. Durant les 720 ms d’analyse déjà prévus, leur progression suit l’horloge
d’analyse. Leur animation n’utilise aucun minuteur CSS indépendant.

Dans la fenêtre mobile, la dernière donnée est écrite à droite : le curseur
reste à cette position. Un rail inférieur indique la progression dans la phrase
entière. Après la fin du média, le balayage parcourt l’empreinte fixe ; quatre
angles de verrouillage apparaissent une fois la mémoire réellement confirmée.

Une pause au milieu de l’analyse conserve maintenant cette même empreinte, le
rail et le glyphe courant. La phase accessible devient « Écoute en pause »,
sans basculer visuellement vers la fenêtre mobile ni sauter à la fin de l’analyse.
Les mouvements réduits conservent une enveloppe fixe et des glyphes statiques.

### Attente et changement de position

Les événements natifs `waiting`, `seeking`, `seeked`, `playing` et `stalled`
pilotent les libellés « Signal en attente » et « Repérage du signal ». Un
`stalled` réseau est ignoré lorsque le navigateur dispose encore de données
pour poursuivre la lecture. Une pénurie temporaire ne fait pas passer au fichier
suivant et ne déclare pas l’extrait indisponible.

Les commandes de pause et d’interruption restent disponibles pendant l’acquisition,
l’attente et la recherche. Si le joueur met l’écoute en pause pendant une attente,
le retour des données n’impose aucune reprise automatique. La recherche d’une
position ne dessine pas de nouveaux échantillons avant la fin effective de ce
déplacement. Les événements arrivant d’une ancienne source ne terminent pas la
session actuellement sélectionnée.

Les couleurs forcées du système s’appliquent aux glyphes, aux barres actives et
au rail. La revue de la capture mobile a révélé une priorité CSS qui maintenait
les barres actives rouges ; la règle et le contrôle de contraste ont été corrigés.

## Vérification

Commandes exécutées sur les sources V272 :

```sh
node --experimental-strip-types --test tests/biomask-audio-followthrough-v272.test.mjs tests/biomask-audio-capture-v270.test.mjs tests/earth-congo-voice.test.mjs
BIOMASK_QA_OUTPUT=production/hunt-feedback-v272/biomask CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-biomask-audio-v272.mjs
BIOMASK_QA_OUTPUT=production/hunt-feedback-v272/biomask/regression CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-biomask-audio-v270.mjs
```

- **14 tests Node réussis**, dont six nouveaux contrôles : couverture des pics
  avec 24, 72 et 256 colonnes, absence de pic futur, limites de la fenêtre,
  phases attente/recherche et reconstruction temporelle des glyphes.
- **4 nouveaux scénarios Chromium réussis** : capture et gel des glyphes,
  pause pendant l’analyse, véritable sous-alimentation du média, mobile de
  390 px avec mouvements réduits et couleurs forcées.
- **9 scénarios navigateur antérieurs exécutés à nouveau** : refus de sauvegarde,
  captures A/B, pause/visibilité, relecture/recherche, rechargement, muet,
  mouvements réduits et médias manquants.
- Aucune erreur JavaScript de page ni ressource nécessaire absente dans les
  passes finales, hors les absences volontairement injectées dans les régressions.
- Lint ciblé sans erreur ; l’avertissement historique sur la vignette `img`
  de la banque vocale reste présent.

Le nouveau serveur de vérification retient la fin du **MP3 réel**, sans modifier
ses octets, puis la libère. Il observe un événement `waiting` après le début de
la lecture, avec `readyState = 2`, une position strictement comprise entre zéro
et la durée, et `paused = false`. Aucun événement média synthétique n’est
injecté. Les valeurs observées sont consignées dans `realUnderrun` du rapport.
Une première tentative retenant une portion trop importante du petit fichier
empêchait même l’acquisition des métadonnées ; elle ne constitue pas la preuve
de sous-alimentation retenue. La passe finale fournit suffisamment de données
pour commencer réellement la lecture, puis atteindre le manque de données.

Les rapports empreintent le bundle, les sources et les ressources servies.
Les captures ont été inspectées : glyphes distincts, rail lisible, empreinte
figée en pause, verrouillage final et contraste mobile. Les preuves historiques
V270/V271 restent intactes.

## Fichiers et limites

Les changements de production se limitent à
`BiomaskAudioCaptureHudV270.tsx`, son module CSS, `EarthCongoVoiceBank.tsx` et
`systems/biomaskAudioCaptureV270.ts`. Le raccord existant de `EarthFieldPanel`
et le propriétaire de sauvegarde ne changent pas.

Les preuves sont dans
[`production/hunt-feedback-v272/biomask`](../production/hunt-feedback-v272/biomask/).
Le runner utilise la banque de production, le réducteur de production et les
fichiers du jeu dans une fixture isolée. Il ne valide pas une campagne complète.
L’habillage reste une adaptation originale au HUD du jeu ; la pièce jointe fixe
ne permet pas de certifier une animation identique plan par plan au film.

Références techniques consultées :
[événement `waiting`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/waiting_event)
et [états du média](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/readyState).
Les références épinglées externes `game-feel` et `custom-engines` du guide projet
sont restées inaccessibles ; les contrats locaux ont servi de base.

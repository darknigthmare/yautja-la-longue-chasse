# SPEE V4.4 — Langues et communication extraterrestres

Statut : spécification, non implémentée. Sources vérifiées le 17 décembre 2026 : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. package.json : audio:manifest, audio:watch, audio:qa ; tests sound-lifecycle, audio-files, audio-manifest. Non exécutés. Excel non inspecté directement.

## Provenance et continuités
Chaque lexème, glyphe, vocalisation ou geste possède une source (œuvre, édition, scène/page, capture, droits, confiance). Distinguer langue parlée, écriture, code technique, signal biologique et imitation. Ne pas traiter les alphabets de fans comme officiels. Les représentations romanesques Hish et Yautja restent contextualisées. Une langue non attestée peut recevoir un système original optionnel, jamais déclaré canon. Ne pas inventer de traduction certaine des glyphes non déchiffrés.

| Groupe | Canal attesté ou piste | Extension proposée |
|---|---|---|
| Yautja | Clics, grondements, imitation vocale, symboles d'interface | Lexique sourcé, gestes de clan, dialogues |
| Humains | Langues naturelles, radio | Traduction locale, sous-titres |
| Ingénieurs | Parole dans Prometheus, inscriptions | Déchiffrement par corpus, archives |
| Amengi | Lore Alpha Predator, langue à vérifier | Signaux et lexique original optionnel |
| Arcturiens | Mentions et univers étendu, corpus à vérifier | Communication diplomatique sans prétention canonique |
| River Ghosts | Comportement observable, langue non établie | Signaux contextuels optionnels |
| Drukathi | Romans, corpus à vérifier | Archives et inscriptions non traduites |
| Xénomorphes | Vocalisations et coordination observable | Signaux biologiques, pas de dialogue humain présumé |
| Autres espèces | Audit par œuvre | Profil de canal spécifique |

## Architecture candidate
LanguageProfile { id, speciesId, continuityId, channels, lexiconRevision, provenance }; Lexeme { id, languageId, meaningCandidates, glyphAssetId?, audioAssetId?, confidence, sourceIds }; SignalEvent { id, emitterId, channel, intentId?, worldPose, gameTick, payloadRef }; TranslationResult { signalId, candidates, confidence, evidenceIds }; KnowledgeState { profileId, learnedLexemeIds, evidenceIds, revision }; MimicClip { id, sourceSignalId, permittedAssetId, duration, learnedAt }; conserver les IDs natifs après audit. Le texte de traduction n'est jamais la vérité interne du PNJ. Les commandes de gameplay sont des intentions structurées, pas du texte libre exécuté.

## Gameplay
1. Détection acoustique ou radio, portée selon milieu, obstacles, bruit et équipement.
2. Enregistrement de fragments autorisés via biomask, catalogue local borné et persistant.
3. Identification partielle par contexte, comparaison de glyphes, archives et interlocuteurs.
4. Traduction avec états inconnu / hypothèse / corroboré ; afficher les alternatives sans fausse certitude.
5. Dialogue par intentions (saluer, négocier, demander passage, avertir, refuser), gestes et interprète ; aucune hostilité automatique due à une langue inconnue.
6. Mimicry : lecture d'un clip enregistré dans le monde fictif, réactions selon mémoire et contexte du PNJ, sans omniscience. Pas de clonage de voix réelle sans autorisation. Cooldown et coût à calibrer sur le jeu natif.
7. Masque retiré ou endommagé : traduction assistée indisponible selon état, connaissances acquises conservées ; récupération sans duplication.
8. Communications holographiques : même identité de message en 2D/FPS/TPS, transmission radio distincte du son dans le vide ; délais et pertes simulés selon scénario.

## Production et accessibilité
Inventaire des sons natifs avant génération. Captures de référence multi-angle pour glyphes, atlas vectoriel/texture dédié, taille lisible, contraste et sous-titres réglables. Audio original ou autorisé, variantes de clics, souffle, douleur, alerte et dialogue par morphologie ; pas de réutilisation arbitraire de sons d'espèces différentes. Sous-titres indiquant source, direction, canal et degré de compréhension ; mode sans audio, localisation FR/EN séparée du lexique fictif. Préchargement borné, voix prioritaires, annulation lors des transitions ; budget expérimental 32 voix desktop /16 mobile issu V2.7, à mesurer.

## Prototype
The Isles : entendre une phrase fictive autorisée, enregistrer, réécouter, observer réaction, retirer le masque, changer de perspective, sauvegarder et reprendre. Ensuite archive Yautja Prime puis inscription Engineer à provenance établie. Ne pas inventer de corpus complet pour débloquer le prototype.

## Critères d'acceptation (non exécutés)
- LNG-01 : provenance par assertion et asset.
- LNG-02 : continuités isolées et alias sans doublon.
- LNG-03 : glyphes inconnus restent inconnus.
- LNG-04 : acquisition de connaissances idempotente.
- LNG-05 : même état dans toutes les perspectives.
- LNG-06 : masque endommagé ou retiré respecte les capacités.
- LNG-07 : acoustique et radio distinctes, vide sans son direct.
- LNG-08 : mimicry conserve source et droits.
- LNG-09 : réactions PNJ contextualisées.
- LNG-10 : dialogues sans exécution de texte arbitraire.
- LNG-11 : sous-titres et accessibilité sans audio.
- LNG-12 : sauvegarde et migration sans perte.
- LNG-13 : budgets audio mesurés et tests natifs sans régression.
- LNG-14 : captures ingame et comparaison aux références.

## Suite
V4.5 archéologie : réutiliser les corpus, glyphes, artefacts et identifiants de lieux ; ne pas inventer les bâtisseurs des ruines inconnues. Audit des fichiers de langue, lexiques et Excel encore ouvert.

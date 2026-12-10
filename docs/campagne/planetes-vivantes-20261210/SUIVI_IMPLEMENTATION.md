# Suivi — planètes vivantes

Date de travail : **10 décembre 2026**. Base inspectée : `47e43fe35612d761af98f25980b3b424db43290c`.

Les statuts ci-dessous portent sur les fichiers de ce lot. La fusion et le déploiement ne sont pas déduits d’un test local. La branche de récupération conserve séparément les sources sauvées pendant l’interruption de l’environnement.

## Fonctionnalités raccordées

| Domaine | Code et comportement | Preuve / limite |
| --- | --- | --- |
| Catalogue | 92 corps, 18 systèmes, 7 secteurs ; 44 identités historiques conservées | Validateur de catalogue, export calculé et 8 tests |
| Routes | 24 liaisons dont neuf nouvelles ; les six systèmes ajoutés possèdent des retours | Voyage réel via réducteurs vers les 18 systèmes et retour ; acquisition native du vaisseau dans la fixture |
| Horloge | Temps monotone de jeu actif, propriétaire de campagne, pauses et refus du rattrapage hors ligne | Tests de cadence, interruptions, checkpoint occupé et échec d’écriture |
| Orbites | Projection absolue, mouvements lents, parent des lunes, jour local et saison | Déterminisme après JSON, parents inversés, cycles rejetés, conditions polaires finies |
| Navigation | Carte, cible suivie par identité, anneaux, radar, scans, amarrage et chasses spatiales au même instant | Comparaison des 92 corps à plusieurs temps ; ancienne position refusée |
| Stations | Les relevés mémorisent leur temps ; migration des relevés historiques | Trois observations à des temps distincts, rechargement et approche réelle ; six ports historiques préservés |
| Reconnaissance | 40 profils, 12 terrains, 80 choix de voie ; insertion, abri, deux scans, balise et extraction | 80 définitions validées et 80 parcours natifs terminés avec extraction et checkpoint/reprise ; conditions de départ fixes, détails dans `native-scene-validation-v1.json` |
| Conditions au départ | Jour/crépuscule/nuit, palette locale, vent borné et phase du danger ; état figé pendant la sortie | Conditions conservées dans le départ et le checkpoint ; pas de météo scientifique revendiquée |
| Reprise native | Snapshot de HuntCanvas lié au corps, à la voie et au run ; runtime des observations conservé | Position, santé, énergie, munitions, charges, temps et objectifs testés ; `dreadDriveV1` visuel est réinitialisé conformément au codec existant |
| Journal | Sites observés, camp, voies, visites, extractions et temps local cumulés | Retours reçus une seule fois ; objectifs étrangers, retours incohérents et replay rejetés |
| Persistance | Candidature exacte retenue, confirmation de lecture, protection contre écrasement et retour en arrière | Tests sur le vrai `writeSaveWithStatus`, y compris échec après écriture et autre session |
| Interface | Dossier de planète, briefing, scène, pause, reprise et rapport dans GameClient | Assemblage des modules réussi ; 30 contrôles navigateur avec les composants et le stockage réels, sous une clé QA distincte ; parcours global non certifié |
| Art | 24 nouvelles planètes représentées, une lune et une géante dédiées ; anciens portraits conservés | 26 cadres inspectés à 160/44/32 px ; 78 instances ; fallback testé ; validation artistique humaine non attribuée |
| Accessoires | Balise, abri, caisse et scanner placés avec rectangles source et pivots | PNG réel 2172 × 724, 320 placements dans 80 scènes contrôlés |
| Découverte | Nouvelle entrée dans les ajouts récents de `/dev` | Accès annoncé en campagne, avec les conditions normales d’acquisition et de voyage |

## Validation exécutée sur ce lot

**168 tests automatisés distincts ont réussi** : 85 tests de catalogue, temps, navigation, accès, données, art et persistance, puis 83 tests du moteur natif. Le groupe de 167 tests avait passé avant la dernière revue ; les 83 tests natifs ont été réexécutés après les corrections finales de checkpoint, avec un cas supplémentaire de verrouillage clavier/manette. Le rapport natif et l’export du catalogue correspondent aux empreintes finales du moteur et de son test.

Les **30 contrôles du banc navigateur** couvrent notamment les deux refus d’écriture (premier checkpoint et pause), le même candidat après réessai, la suspension, le rechargement complet et la reprise de la position et des relevés. Pendant le refus, 22 contrôles natifs sont désactivés ; Échap ne relance rien. Cinq images consécutives n’augmentent ni les tentatives d’écriture, ni le temps, ni les octets sauvegardés. Les images du banc ne certifient pas les 134 ressources historiques absentes de l’overlay local ; aucun asset `planetary-v1` n’y manque et aucune erreur JavaScript n’est apparue.

Le contrôle final d’assemblage de `GameClient` par esbuild a réussi. Il omet les CSS et résout explicitement deux modules historiques dont les noms ne diffèrent que par la casse ; il ne remplace ni le typage ni la construction de production. Les suites historiques `space-stations-recon-v3`, `space-traffic-patrol-v3` et `dev-travel-recent-additions-20261210` ont des attentes de catalogue actualisées mais ne sont pas incluses dans les 168 tests exécutés.

## Ce qui reste à qualifier avant intégration générale

- **Typage complet et construction de production** : le processus TypeScript global a été interrompu avec le code 137. Une tentative limitée aux modules planétaires a atteint sa borne mémoire. Aucun succès de typage n’est revendiqué. Le bundle esbuild est un contrôle d’assemblage des modules, sans remplacer Next/Vinext ni TypeScript.
- **Parcours global dans GameClient** : les tests du moteur, de la persistance, de l’accès et des composants ne suffisent pas à certifier tous les chemins de menus, imports, changement de campagne et appareils physiques. Les recettes restent documentées.
- **Revue artistique humaine** : les cadrages ont été inspectés et les erreurs de chargement testées ; les marqueurs `humanArtValidated` restent faux.
- **Auxiliaires** : les nouveaux corps sans portrait dédié utilisent un symbole de leur type ; ce sont des corps cartographiques, sans contenu de surface inventé.

## Suite de production définie dans la bible

| Extension | Prochaine preuve attendue |
| --- | --- |
| Régions supplémentaires et insertions alternatives | Deux sites géographiquement distincts du même monde, avec arrivée et sortie réellement jouées |
| Grottes et intérieurs | Descente, navigation par étage, retour apparié, charge et compagnon conservés |
| Faune et population propres | Roster par monde avec états perceptibles, horaires et interactions situées ; aucune duplication de figurants pour gonfler les comptes |
| Camp durable et logistique | Installation, consommation, réparation, dépôt et récupération de biens sous propriétaire unique |
| Montures, véhicules et compagnons | Trajets compatibles avec les volumes, stationnement réel et retour du même individu |
| Météo, saisons et marées approfondies | Effet local annoncé, refuge, durée bornée et solution de retrait jouée |
| Chasses longues et quêtes | Rencontres, branches, échecs et récompenses propres aux nouvelles missions |
| Économie et guerre | Transaction ou conséquence issue d’un résultat effectivement confirmé, sans récompense par simple déplacement d’icône |

Les palettes, les éclairages et les effets ne sont jamais comptés comme des mondes ou modèles supplémentaires. Les noms et les profils nouveaux sont des créations du projet ; aucune planète originale n’est présentée comme une reproduction canonique 1:1.

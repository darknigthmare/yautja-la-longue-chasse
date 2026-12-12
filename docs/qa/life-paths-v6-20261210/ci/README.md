# Régression CI V5 et qualification des corrections V6

## État observé

Les journaux GitHub du commit V5 `c44faab3ee3f71a1cf2cbdb71aad38fe7d730de2` ont été examinés : **40 jobs en échec dans 34 workflows**, dont le workflow [Life paths V5](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48529327250). Deux workflows restent en attente sur ce commit : armes modulaires et Badlands Prime. Ce constat décrit le commit V5 publié avant les corrections ; il ne constitue pas un résultat GitHub pour V6.

L’index [github-v5-failures.json](github-v5-failures.json) conserve les identifiants, les étapes échouées et les erreurs utiles de chaque job. Les catégories se recoupent : 30 jobs rencontrent l’erreur TypeScript commune, 6 rencontrent une dépendance absente dans un harnais extrait, et 5 détectent l’écart d’inventaire courant.

| Cause vérifiée | Correction | Contrôle associé |
| --- | --- | --- |
| `InsertionPlanPanel` lit `entry.availability` alors que l’entrée peut être absente. | Le libellé utilise la disponibilité déjà validée par la logique de soin. | Le contrôle TypeScript complet reste obligatoire dans le workflow ; les diagnostics locaux du jeu sont consignés dans la [qualification générale](../qualification.md). |
| Les harnais historiques extraient les vrais callbacks et ne lient pas leurs nouvelles dépendances V5. | Chargement des vrais modules de départ, d’épreuve personnelle, d’interception et de reprise après décès. Le contrôle de départ réel est lié au contexte d’extraction. | 135 tests historiques réussis, avec refus, persistance, reprise et règlements répétés. |
| L’assertion de rang d’apprenti vise une ancienne phrase. | Elle vérifie le rang personnel `Unblooded` et son épreuve encore à valider dans le véritable panneau. | Test de rendu conservé et réussi. |
| La reprise enfance V4 vérifie le décor pendant le chargement de ses images. | Attente du canvas du foyer et de ses cinq images réellement chargées avant les assertions de reprise. | Douze sorties navigateur et reprises réussies ; zéro erreur JavaScript et zéro ressource manquante. |
| L’inventaire courant conserve les empreintes des sources antérieures à la PR. | Rafraîchissement par le collecteur officiel, après gel des sources V6 ; déclaration explicite des nouvelles recettes et régressions. | Comparaison directe de la base, lecture par flux des blobs exacts et vérification de tous les anciens pins natifs. |

## Résultats locaux conservés

| Qualification | Résultat | Preuve |
| --- | --- | --- |
| Harnais historiques réellement exécutés | **135/135**, zéro exclusion, zéro échec | [Journal TAP](legacy-harnesses.log) |
| Lecteur Git optionnel et preuves V113 | **10/10**, zéro exclusion, zéro échec | [Journal TAP](sparse-reader.log) |
| Bornes historiques du fingerprint, exécutées lors de la relecture indépendante | **5/5**, notamment pins natifs, symlinks et limites des lectures | `node --test tests/runtime-fingerprint-bounds-v113.test.mjs` |
| Enfance V4 | **12/12 sorties**, les six foyers, reprise après fermeture complète du navigateur, variantes mobile et mouvement réduit | [Rapport](childhood-legacy/report.json) |
| Cycle natif de chasse V112 | **12/12 contrôles**, zéro erreur, zéro ressource de remplacement | [Rapport](hunt-lifecycle/report.json) |
| Déclaration du workflow V6 | YAML valide, **48 chemins** de scripts/tests présents, **133 images exactes** couvertes par le sparse-checkout | [Contrôle des entrées](workflow-inputs.json) |
| Fermeture des sources ajoutées | **34 déclarations**, **53 fichiers** dans leur graphe réel, zéro dépendance manquante | [Fermeture des sources](source-closure.json) |
| ESLint des corrections CI | **15 fichiers**, zéro diagnostic | Exécution locale terminée avec code 0 |
| TypeScript de la fixture navigateur de succession | **1 fichier ciblé**, graphe importé de **2 371 fichiers**, zéro diagnostic | [Journal sémantique](succession-fixture-types.log) |
| Inventaire officiel courant après gel | **Écriture puis vérification réussies**, **6 741 entrées**, **3 023 entrées natives/provenance antérieures identiques** | [Preuve finale](runtime-inventory-refresh.json) |

La suite historique comprend `apprentice-native-v3`, `hunt-opening-v78`, `gauntlet-mission-resume-v142`, `hunt-exploration-save-runtime`, `game-client-ship-flow`, `game-client-exploration-persistence`, `player-prosthetics-return-v1` et `conservation-persistence-ui-v112`. Les callbacks et les systèmes utilisés par ces tests restent ceux du jeu. Aucune assertion de sécurité transactionnelle n’a été supprimée.

La recette V112 monte `HuntCanvas`, ses boucles et ses gestionnaires clavier, pointeur et manette émulée. Elle vérifie aussi la pause, le démontage, l’extraction, la récolte, la conservation et le refus puis la reprise d’une écriture de sauvegarde. Elle utilise les callbacks extraits du vrai `GameClient`, les vrais octets de sauvegarde et le vrai panneau de conservation. Elle ne qualifie pas toute la campagne, le composant `GameClient` complet ou une manette physique. Ses images sont les octets Git originaux, enregistrés dans le rapport avec leurs identifiants de blobs et leurs empreintes.

La sélection de captures enfance contient sept PNG bruts représentatifs des six foyers et d’une sortie en cours. Les 31 captures intermédiaires restantes n’appartiennent pas à cette sélection versionnée ; tous les résultats des douze scénarios restent dans le rapport. [captures.json](childhood-legacy/captures.json) donne la taille et l’empreinte de chaque PNG conservé. Les captures natives et les aperçus V112 gardent leurs métadonnées distinctes dans son rapport.

## Inventaire courant et base historique

L’écart n’a pas été attribué à la base sans contrôle. La comparaison de **3 477 lignes de sources** de l’inventaire avec le commit de base `c8345f74a01ef491f1145fd20d71f72c0cf04766` donne zéro fichier modifié, zéro fichier manquant et zéro fichier applicatif supplémentaire. Au HEAD local V5 `5069cf3cd4231191987b3a8e9cf2762e39f55792`, 37 de ces sources diffèrent et 17 fichiers applicatifs ont été ajoutés. Les listes et empreintes exactes sont dans [inventory-baseline.json](inventory-baseline.json).

L’inventaire courant antérieur à V6 est conservé sans modification dans [runtime-inputs-before-v6.json](runtime-inputs-before-v6.json). Les publications historiques V111/V112/R7 et les déclarations de provenance artistique ne sont pas recalculées.

Le commit V5 local `5069cf3cd4231191987b3a8e9cf2762e39f55792` et le commit V5 publié `c44faab3ee3f71a1cf2cbdb71aad38fe7d730de2` possèdent le même arbre Git, `6382530b61497dc55199c39ea2f1ab842db3856b`. Les rapports locaux indiquent le HEAD local de leur exécution ; les empreintes des sources présentes consignent séparément les modifications V6.

Le checkout local omet 2 860 chemins de cet inventaire, représentant **2 595 314 691 octets**. Les 2 855 objets manquants ont été récupérés dans le cache Git par 46 lots déclarés, sans matérialiser une deuxième copie dans l’arbre de travail. [inventory-prefetch.json](inventory-prefetch.json) conserve le commit source, les volumes et chaque lot. Le lecteur ajouté au collecteur ne télécharge rien lui-même.

L’option `--git-fallback` du collecteur V113 est réservée au HEAD exact fourni. Un fichier présent est toujours lu sur disque. Un fichier absent n’est lu depuis Git que s’il est marqué `skip-worktree`, correspond au même blob régulier dans l’index et le HEAD déclaré, et ne traverse aucun répertoire symbolique. La lecture vérifie l’OID retourné, la taille, les limites du flux, le SHA-1 Git et le SHA-256 de son contenu. Le HEAD et le contenu de l’index doivent rester identiques pendant le contrôle. Une suppression ordinaire ou une version remplacée dans l’index échoue au lieu d’emprunter les anciens octets.

Une relecture indépendante limitée au lecteur, aux deux collecteurs et aux tests n’a relevé aucune régression concrète ni relâchement des gardes. Elle a aussi exécuté les cinq régressions existantes `runtime-fingerprint-bounds-v113` avec succès, sans relancer le snapshot complet ni modifier les sources.

Le collecteur conserve son énumération de tous les fichiers présents sous `app`, y compris les nouveaux fichiers non encore indexés. Les nouvelles recettes, fixtures et régressions sont ajoutées à `scripts/runtime-v113-inputs.json`, puis leurs imports relatifs sont suivis par le collecteur existant. Les empreintes des fichiers présents reflètent donc les sources V6 réelles, tandis que seuls les fichiers absents et inchangés sont lus depuis leurs blobs déclarés.

### Rafraîchissement final

Après le gel des sources V6, les deux commandes officielles ont terminé avec code 0 :

```bash
node scripts/snapshot-runtime-v113.mjs --write docs/qa/current-integration-20261208/runtime-inputs.json --git-fallback 5069cf3cd4231191987b3a8e9cf2762e39f55792
node scripts/snapshot-runtime-v113.mjs --check docs/qa/current-integration-20261208/runtime-inputs.json --git-fallback 5069cf3cd4231191987b3a8e9cf2762e39f55792
```

Le second passage a relu toutes les entrées et confirmé les mêmes octets. L’inventaire contient **6 741 entrées**, représentant **2 761 715 780 octets d’entrées**. Par rapport à sa copie antérieure : 55 entrées de code, tests ou recettes ajoutées, 52 empreintes de sources actualisées, aucune suppression. Les **3 023 entrées natives ou de provenance déjà déclarées sont identiques**, sans ajout, retrait ou modification dans cette catégorie.

Le fichier d’inventaire lui-même mesure **1 305 786 octets** et porte le SHA-256 `ad7ccb959070cc233c862408f736bb4f446cbf9418067ff76c8c73cc713e85ba`. Les résultats bruts sont conservés dans [inventory-write.log](inventory-write.log) et [inventory-check.log](inventory-check.log).

L’audit produit par l’option Git est déplacé dans [runtime-git-read.json](runtime-git-read.json), à côté des preuves V6. Il identifie les 2 860 chemins, leurs blobs et leurs empreintes ; aucun fichier annexe de machine n’est laissé dans le dossier d’inventaire courant. [runtime-inventory-refresh.json](runtime-inventory-refresh.json) relie l’ancien manifeste, le nouveau, l’audit et les résultats des deux commandes par leurs empreintes et conserve le détail des chemins modifiés.

Sur le checkout GitHub habituel, la commande de vérification reste celle du collecteur officiel sans l’option de lecture Git. Le manifeste ne certifie pas la qualité artistique ou la totalité du gameplay ; il lie les résultats à leurs entrées exactes.

## Workflow V6

Le workflow conserve les suites V3, V4 et V5, les recettes navigateur antérieures et le contrôle TypeScript global. Il ajoute les suites de succession, les frontières héritage/hardcore/Black God/slots/import, le lecteur d’inventaire, la recette des vingt rigs d’apprenti et celle du vrai menu de succession. Les 126 images du contrôle de rig et les sept images du menu sont incluses précisément dans le sparse-checkout, sans checkout global de `public`.

Les résultats de succession et du rig sont documentés dans leurs propres dossiers V6. Une exécution GitHub sur le futur commit V6 reste nécessaire pour conclure sur tous les workflows distants ; les résultats locaux ci-dessus ne les remplacent pas.

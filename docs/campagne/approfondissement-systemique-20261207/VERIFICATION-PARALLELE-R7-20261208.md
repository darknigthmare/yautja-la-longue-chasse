# Vérification documentaire R7 — opérations transversales

**8 décembre 2026 · Contrôles documentaires réussis.** Le [lot R7](LOT-PARALLELE-INTEGRATION-INT01-INT02-INT03-R7-20261208.md) ajoute trois opérations originales aux dix-neuf dossiers approfondis. Ce rapport porte sur leur cohérence documentaire, leurs références et leur raccord au suivi de production. Il ne valide pas leur exécution en jeu.

## 1. Révision et périmètre

Parent comparé : **364e21fa65ea3c738f3219e7df5773260cd69c5a**, livraison R6 de la [PR #288](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/288). Code local inspecté : **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. Main observée au démarrage : **cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c**. Les sources de branches voisines restent épinglées séparément dans le lot et les chapitres.

Le périmètre comprend **24 fichiers : 15 ajouts et 9 modifications**. Les ajouts réunissent trois chapitres, trois catalogues, trois fichiers de recettes, le lot commun, deux suivis, une couverture et deux rapports. Les modifications portent uniquement sur les index, la feuille de route, la matrice QA, les trois fiches de référence et le paragraphe de raccord dans la bible. Tous se trouvent sous `docs/campagne/`.

Les trois chapitres et le lot commun représentent **13 239 mots** par découpage sur les espaces. Cette mesure décrit la quantité rédigée ; elle ne mesure ni la complétude en jeu ni la qualité d’une animation.

## 2. Catalogues et structure des parcours

| Opération | Rôles d’acteurs | Espaces | Routes | Moments | Choix locaux | Issues | Remises entre systèmes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| INT-01 | 6 | 8 | 11 | 8 | 22 | 4 | 9 |
| INT-02 | 8 | 8 | 10 | 8 | 24 | 4 | 11 |
| INT-03 | 9 | 8 | 10 | 8 | 24 | 4 | 8 |
| **Total** | **23** | **24** | **31** | **24** | **70** | **12** | **28** |

Les rôles sont des entrées de conception, pas un nombre de nouveaux personnages. Les espaces distinguent **8 ancrages existants et 16 espaces proposés**. Chaque opération décrit six phases, huit moments et quatre issues ; les chapitres expliquent trois approches chacun. Les choix locaux du tableau ne sont pas neuf campagnes alternatives.

Les schémas JSON, identifiants, types, champs requis et statuts ont été contrôlés. Les routes pointent vers des espaces présents. Tous les espaces sont atteignables depuis leur départ et possèdent un chemin topologique vers un retour déclaré. Les moments renvoient à un espace et à des systèmes nommés ; les choix ont une action et une conséquence. Chaque remise nomme ses propriétaires, les preuves attendues et les cas de refus.

**La connexité ignore les conditions physiques non exécutées.** Elle ne prouve ni le passage d’un corps chargé, ni la disponibilité d’un consommable, ni les collisions, les gardes de sortie ou la jouabilité d’un détour. Ces preuves restent demandées dans les recettes et les tâches de production. Une qualification réussie d’une petite tranche ne validera pas par extension toute l’opération.

## 3. Sources, couverture et suivi

Les catalogues contiennent **56 références déclarées**, soit **56 couples fichier/symbole distincts dans 36 fichiers natifs**. Leur présence a été vérifiée dans le parent inspecté, y compris pour les sources omises du checkout partiel. Une limite est associée à chaque référence. La vérification de présence ne suffit pas à démontrer le comportement : les lectures des callers et les distinctions de propriétaires sont décrites dans les chapitres.

La [couverture d’intégration](COUVERTURE-INTEGRATION-19-SYSTEMES-R7-20261208.csv) comporte **19 lignes pour 19 systèmes**. Chacune renvoie à des moments ou remises existants dans les catalogues, avec l’approfondissement antérieur et le prochain raccord à qualifier. Aucun système n’est déclaré couvert sur la seule foi d’une étiquette d’opération.

Le [suivi R7](SUIVI-PRODUCTION-PARALLELE-R7-20261208.csv) contient **18 tâches**, six par opération ; leurs cinq champs sont identiques aux tableaux des chapitres. Le [suivi cumulé](SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv) conserve exactement les **228 lignes précédentes**, puis les ajoute, soit **246 tâches**. Les identifiants sont uniques et les **590 dépendances développées** pointent vers des tâches présentes, sans cycle. Les trois CSV ont un unique BOM UTF-8 et des fins de ligne LF.

Les recettes [INT-01](INT01-SCENARIOS-R7-20261208.json), [INT-02](INT02-SCENARIOS-R7-20261208.json) et [INT-03](INT03-SCENARIOS-R7-20261208.json) ajoutent **24 scénarios**, huit par opération. Les identifiants sont uniques, les statuts restent `not-executed` et le cumul exact atteint **290**, après les 266 recettes R1–R6. Toutes les tâches R7 restent `not-implemented`.

## 4. Points résolus par lecture et relecture croisée

- **Grotte :** les primitives régionales déjà consommées sont reconnues. L’annexe possède une cible propre et ne détourne pas le trophée solo. Les voies de descente et de retour chargé, la variante solo et les soins natifs restent distincts ; aucune blessure obligatoire n’est ajoutée pour imposer le secours.
- **Retour régional :** le caller historique ferme la scène avant le résultat de l’écriture de campagne. La nouvelle opération doit produire son résultat récupérable ; elle ne lui attribue pas par analogie la garantie de `completeMission`.
- **Convoi :** le véritable `boarding-attack` du combat piloté garde son propriétaire. Les protections V14 de l’offensive de route et la préparation V15 des contacts de route ont des portées explicites. Une attitude hostile ne change pas pour emprunter un autre raccord.
- **Poste :** matériel reçu, réparation, personnel, capacité et retour des personnes sont vérifiés séparément. Le service déjà rétabli reste acquis si le bilan global demeure partiel. Une garde peut reprendre après retour réel et aptitude confirmée, ou grâce à une relève recevable.
- **PIT :** l’exclusion actuelle de l’avatar personnel en contexte narratif est explicite. La première qualification de roster ne prétend pas faire combattre physiquement l’individu de campagne. Les protections natives V80/V107 sont conservées ; une nouvelle commande létale non qualifiée empêche sa variante.
- **Résultats et responsabilités :** les quatre bilans possèdent une règle de classement ; une défaite sportive antérieure ne retire pas les actes natifs acquis ensuite. Responsabilité et confirmation de relève restent deux décisions, sans récompense de campagne ajoutée aux duels.
- **Garde et reprise :** un original, un patient et une observation conservent leurs propriétaires. Une confirmation perdue ne duplique pas la réception. Le terminal durable se reconnaît sans reconstruire la scène ; une reprise physique exige toujours un monde compatible.

Les relectures ont circulé entre les trois dossiers. Les acquis voisins armes #268, abordage #270, soutiens #287 et Réserves #289 sont attribués à leurs révisions épinglées, avec les limites de leurs rapports. Leurs tests ne deviennent pas des exécutions R7.

## 5. Conservation et manifeste

Les **94 livrables spécifiques R1–R6** sont identiques octet pour octet à ceux du parent. Le texte de la bible est également identique après retrait du seul paragraphe **« Septième passe parallèle du 8 décembre 2026 »**. Les 68 missions, décisions L-01 à L-10, quêtes biomask, programmes personnels et sources de jeu ne sont pas modifiés par R7.

Les liens locaux nouveaux et modifiés sont résolus dans le dépôt, y compris les fichiers suivis hors checkout. Les références aux deux rapports sont incluses au contrôle final. `git diff --check`, fins de fichiers et espaces ajoutés ont été vérifiés. Les nombres définitifs de liens figurent dans le [résultat structuré](VERIFICATION-PARALLELE-R7-20261208.json).

Ce résultat contient **22 empreintes SHA-256 de contenu** avec chemins et tailles. Les deux rapports sont exclus de leur propre manifeste pour éviter une empreinte autoréférente ; ils restent inclus dans le contrôle de périmètre, de liens et de forme. La publication compare séparément l’arbre Git préparé et celui effectivement publié.

**Exécutions R7 : aucun test runtime, build, parcours navigateur, mesure de performance ou examen artistique. Aucun nouvel asset.** Le statut réussi de ce rapport signifie que les contrôles documentaires décrits ont passé. Les nouvelles boucles restent à implémenter et leurs recettes à exécuter.

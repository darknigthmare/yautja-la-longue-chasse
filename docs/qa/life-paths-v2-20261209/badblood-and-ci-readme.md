# Prédation et qualification du lot V2

## Résultats des tests

Le premier passage séquentiel des quatre suites V2 a validé 34 tests. Après ajout d’un contrôle des apparences modulaires, le mentorat a été rejoué intégralement et passe 11 tests ; le périmètre V2 final couvre donc **35 tests distincts** :

| Suite | Résultat | Preuve conservée |
| --- | --- | --- |
| Naissances et clans | 6/6 | `qualification-birth-clans-v2.log` |
| Mentorat | 11/11 | `mentorship-tests-final.log` (premier passage 10/10 également conservé) |
| Prédation Bad Blood | 12/12 | `qualification-bad-blood-predation-v2.log` |
| Activités et callbacks GameClient | 6/6 | `qualification-life-activities-v2.log` |

Les huit suites de régression couvrent **110 tests distincts** : carrière V1, ouverture de nurserie, campagne de nurserie, réconciliation des écritures sociales, emplacements de campagne, chronique close, justice et statut social.

Le premier passage a réussi 109 tests et exposé un accès non protégé à `prologue.checkpoint` dans la vue de carrière. Le test Adjutant fournit un registre de chronique sans checkpoint d’enfance. Après correction en `checkpoint?.opening`, **la seule suite carrière a été rejouée : 15/15**. Les 95 cas des sept autres suites étaient déjà verts et n’ont pas été répétés. Avec la qualification finale du mentorat, le périmètre couvre ainsi **145 tests distincts réussis après correction**, sans additionner deux fois les tests de carrière.

Le log `qualification-regressions-initial.log` conserve l’échec initial pour la traçabilité ; `qualification-life-paths-v1-final.log` prouve la correction. Les fichiers d’essais intermédiaires ne sont pas inclus dans ce dossier.

Une relecture ultérieure a aussi corrigé un résumé de cadet V1 masqué par son nouvel accord V2. Le dossier conserve maintenant son étape et sa confiance d’origine dans `priorCourse`, à côté du nouvel apprentissage. Une assertion a été ajoutée au scénario existant « each consenting cadet… », puis **ce seul scénario a été rejoué : 1/1 réussi**, avec les vraies sorties MS-01/MC-01 et deux rendus React SSR du dossier et de la mémoire. Sa preuve est `qualification-cadet-legacy-final.log`. Ce contrôle supplémentaire est inclus dans le périmètre des 145 tests distincts ; il n’est pas compté comme une nouvelle suite complète ni comme une recette navigateur.

Ce scénario vérifie simultanément la confiance de l’accord V2 à 50/100 et celle du parcours V1 à 60/100, la préservation des journaux, l’absence de leçon fabriquée et une mémoire sans bouton ni sélecteur. Les trois cas SSR de chronique close couvrent aussi les valeurs scellées et la protection des registres futurs ou étrangers. Ces vérifications portent sur des **archives statiques ciblées**, sans revendiquer une qualification globale du GameClient ou des routes de fin de vie.

## Parcours navigateur Bad Blood

`badblood-browser-report.json`, `badblood-desktop.png` et `badblood-mobile.png` proviennent du vrai `BadBloodPredationPanelV2`, avec le réducteur de production et un stockage local simulant l’accusé de réception. Les deux captures ont été relues visuellement.

Le parcours a exécuté 26 gestes clavier, une confirmation d’agression, un refus d’écriture, une reprise après rechargement, les gestes de garde et de frappe, le retour à la sortie, l’extraction puis le compte rendu. Une seconde approche à 390 × 844 a été abandonnée avec les commandes tactiles. Aucun débordement horizontal ni erreur de page n’a été observé.

Cette preuve concerne le panneau tactique. La vraie fonction d’écriture et les vrais callbacks GameClient sont vérifiés séparément dans les tests ; le navigateur n’a pas exercé tout le GameClient ni HuntCanvas.

## Images référencées par le jeu

`scripts/verify-life-paths-v2-assets.mjs` compile les vraies listes d’apprentis et de clans avec esbuild. Il contrôle leurs 20 portraits et 6 fonds : existence, confinement dans `public` y compris les liens symboliques, décodage intégral avec sharp, dimensions minimales et maximales, empreintes SHA-256 des fichiers et des pixels distinctes. Les limites de taille ne remplacent pas la relecture visuelle ou la vérification du lore.

Le contrôle final a réussi pour **20/20 portraits et 6/6 fonds**, sans erreur. Le résultat et les empreintes exactes sont consignés dans `qualification-assets.json`. Un fichier absent, tronqué, trop petit ou dupliqué fait échouer la commande ; aucune image de remplacement n’est substituée dans ce contrôle.

## Automatisation

Le workflow `.github/workflows/life-paths-v2.yml` reprend le checkout partiel et les actions épinglées des workflows existants. Il utilise Node 24, conformément au `package.json`, et `npm ci --ignore-scripts --no-audit --no-fund`. Les suites sont séquentielles ; les journaux et le rapport d’images sont conservés comme artefacts, même en cas d’échec.

Le YAML a été analysé, les trois références d’actions sont épinglées à des SHA complets et les quatre blocs shell ont été contrôlés par `bash -n`. Le vérificateur d’images passe ESLint. Aucun navigateur supplémentaire ni seconde analyse TypeScript globale n’a été ajouté à ce workflow. Sa publication et son exécution sur GitHub Actions sont distinctes de cette qualification locale.

Cette livraison ne revendique aucun résultat TypeScript sémantique global obtenu pour ce nouveau lot. Un succès provenant du commit de départ n’est pas transféré aux fichiers modifiés ; le contrôle global reste à observer dans sa CI existante.

Les filtres `push` et `pull_request` incluent aussi les trois raccords de lecture seule : `LifeMemoryV2.tsx`, `HardcoreChroniclePanelV155.tsx` et `BlackGodPanelV162.tsx`.

## Requalification après consolidation de la branche

Le lot a ensuite été reporté sur la base de consolidation `f671886e681279a35026c0d62173c032f999ae96` (commit de report `d0bb55998`). Une revue ciblée a confirmé le maintien conjoint du verrou de capture non confirmée et de l’exclusion des trois activités de vie, ainsi que des validateurs de capture et de vie dans le writer. Aucun fichier de production n’a été modifié pendant cette revue.

Le harnais du test d’activités a été raccordé aux nouveaux bindings réellement extraits de GameClient : référence et état de capture, détecteur de changement et tracker. Un nouveau cas joue une capture, provoque successivement une panne de quota et une perte d’accusé de réception, puis vérifie que les trois activités pourtant admissibles sont refusées sans consommer le reçu. La confirmation exacte libère ensuite une action valide et son repli.

Les deux suites concernées ont été exécutées **en séquentiel sur cette nouvelle base** :

| Suite | Résultat final | Preuve |
| --- | --- | --- |
| Activités V2 et callbacks réels | **7/7** | `consolidated-life-activities-v2.log` |
| Réconciliation sociale et captures | **21/21** | `consolidated-save-social-reconciliation.log` |

Cette requalification couvre ces **28 tests**. Les autres preuves de ce dossier conservent leur périmètre et leur base de qualification d’origine ; aucune nouvelle validation globale de GameClient, du navigateur ou de TypeScript n’est déduite de ce passage ciblé.

## Correctif du panneau suspendu

Après le retour de la CI TypeScript, `BadBloodPredationPanelV2` accepte la prop optionnelle `disabled`, avec la valeur `false` par défaut. Quand elle vaut `true`, les gardes d’envoi et de clavier refusent les commandes, les boutons sont nativement désactivés et le terrain annonce `aria-disabled` avec un `tabIndex` de `-1`. Le contenu reste lisible et la position enregistrée est conservée. Le layout ne change pas.

Le nouveau contrôle SSR ciblé passe **1/1** (`badblood-disabled-ssr.log`) pour le dossier, le terrain et le compte rendu. Il vérifie les contrôles désactivés, les attributs accessibles, l’absence de mutation et le fonctionnement par défaut lorsque la prop est omise. ESLint passe sur le panneau, le test et la recette modifiés.

La recette navigateur conserve ses anciennes assertions et ajoute cinq contrôles de pause/reprise, avec compteur d’appels au callback et comparaison de l’état et du stockage : entrée, terrain, confirmation d’agression, compte rendu et confirmation du repli. Son premier processus a été interrompu avec le code 137. Une unique relance, utilisant esbuild pour éviter de conserver le chargeur TypeScript complet, a ensuite rencontré `Target crashed` pendant le retour après le combat. **Cette nouvelle recette complète reste non qualifiée** ; aucune réussite globale n’est déduite de son exécution partielle. Le log `badblood-disabled-browser-incomplete.log` et la capture d’état suspendu `badblood-disabled-controls.png` sont conservés séparément de la recette précédente réussie. Aucun troisième passage ni test global local n’a été lancé ; le nouveau TypeScript global reste à observer en CI.

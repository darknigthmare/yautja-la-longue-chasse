# Plasmacaster V1 — recette du 11 décembre 2026

Le lot raccorde les mécanismes et couleurs du plasmacaster à l'établi, à l'aperçu du chasseur et au combat Canvas. La [bible du chantier](../../docs/plasmacasters-articulation-v1.md) décrit les sources, les choix et les limites par famille.

## Résultats observés

| Domaine | Résultat et portée |
| --- | --- |
| Tests ciblés | **109/109 réussis**, 0 échec, 0 ignoré ; une exécution séquentielle des 13 fichiers, après gel du code. [Journal complet](targeted-tests.log). |
| Navigateur | **8/8 scénarios réussis**, aucune exception JavaScript ni ressource manquante. Vrai composant de l'établi et vrai normaliseur de sauvegarde, campagne isolée. [Rapport](browser/browser-report.json). |
| Dimensions | Ordinateur 1400 × 1100 ; mobile 390 × 844, sans débordement horizontal. Les captures portent sur le composant, pas sur toute la fenêtre. |
| Sauvegarde | Modèle, fixation et pigments relus après rechargement ; une écriture refusée conserve le dernier équipement enregistré. Aucun déblocage d'inventaire par choix cosmétique. |
| Géométrie | Tests des 42 canons du catalogue, des 32 montages complets sur 1 152 poses, et de 128 cas de kits compacts dans les deux peintres de corps. Deux bouches précédemment absentes ont été relevées sur les PNG Jungle et Boar. |
| Analyse statique | `git diff --check` propre ; ESLint des nouveaux modules, du scénario navigateur et de son test de rendu : 0 erreur, 0 avertissement. |
| TypeScript | La dernière tentative de typage du périmètre (`tsconfig.plasmacaster-v1.json`) a été interrompue avec le code **137**, même seule ; le contrôle global précédent avait également été interrompu. Aucune réussite n'est revendiquée. |
| Build et campagne | Build global et parcours complet de campagne non exécutés. Les tests de fonctions de combat et le banc navigateur ne remplacent pas ces contrôles. |
| Art | Captures inspectées ; silhouettes et références restent **generated-unvalidated / not-certified-1-to-1**. Aucun sprite neuf, aucune nouvelle banque sonore, aucune certification artistique humaine. |

Les suites centrales comptent 87 tests ; les 22 autres protègent les rendus voisins (poignets, fourreau et optique). Les premiers essais en parallèle ont exposé une limite de ressources ; la recette finale ci-jointe s'exécute avec `--test-concurrency=1`.

## Parcours vérifiés dans l'établi

1. Ouverture de **Pièces → Canon** depuis le vrai éditeur.
2. Application d'une palette, conservation de la fixation de référence et rechargement.
3. Sélection de Scar et de l'épaule droite, sans modification de l'inventaire ni du loadout.
4. Plasma violet indépendant des réglages du laser.
5. Lecture, suspension et étapes manuelles du cycle.
6. Retour à la fixation propre au modèle.
7. Refus simulé d'écriture sans faux enregistrement.
8. Mobile et préférence de mouvement réduit, avec inspection manuelle toujours disponible.

Le modèle de référence est montré avec une palette personnalisée ; sa couleur violette ne prétend pas reproduire le film.

![Établi sur ordinateur, Scar avec palette personnalisée](browser/scar-tir-desktop.png)

[Capture mobile](browser/scar-mobile.png) · [Capture de l'épaule droite, avec occlusion par le corps](browser/scar-epaule-droite.png)

## Reproduire les contrôles

Le dépôt utilise ses dépendances verrouillées. Avec les ressources du dépôt disponibles :

```sh
npm run test:plasmacaster:v1
node --experimental-strip-types --test --test-concurrency=1 tests/produced-arsenal-wrist-side.test.mjs tests/golden-angel-scabbard-render-v252.test.mjs tests/isles-optics-clock-v272.test.mjs
CASTER_CHROMIUM_PATH=/chemin/vers/chromium npm run qa:plasmacaster:v1
npm run typecheck:plasmacaster:v1
```

Le rapport JSON conserve la commande unique réellement utilisée pour la recette de 109 tests ainsi que les empreintes des fichiers vérifiés. Le script navigateur accepte aussi un Chromium installé à l'emplacement attendu par Playwright. Pour un checkout partiel, `CASTER_ASSET_ROOTS` peut indiquer des dossiers `public` locaux : chaque image de secours doit alors avoir le même identifiant de blob Git que celle du commit de départ. Le rapport conserve son SHA-256. Aucune image d'une autre branche n'est acceptée sans cette comparaison.

## Limites fonctionnelles conservées

- Les monoblocs n'ont pas de repli articulé fictif : l'interface l'indique.
- Le recul mécanique dépend des articulations déclarées. Scar utilise un feedback d'émission sans glissière de recul inventée.
- Wolf reste une instance de canon sélectionnée ; son double canon autonome et sa conversion en pistolet ne sont pas inclus.
- Les dégagements de toutes les morphologies, toutes les vues et toutes les situations montées n'ont pas reçu une revue artistique complète.
- Les durées et vitesses de servo sont des réglages du jeu, pas des mesures canoniques tirées des films.

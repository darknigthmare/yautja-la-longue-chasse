# Vérification du dossier de vie — 9 décembre 2026

## Portée

Ce dossier conserve les observations du lot de naissance, carrières et retraite. Les rapports distinguent le moteur de règles, les transactions de sauvegarde, le rendu des composants et l’assemblage central. Aucun résultat n’est une validation artistique humaine ni une certification de toute la campagne en production.

Les sources initialement inspectées appartenaient à la consolidation #291 au commit `290284a2580baf1058cb027208977b5da9cd9639`. La référence de `main` était `cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c`. Les modifications du présent lot sont décrites dans [le bilan fonctionnel](../../gameplay/life-paths-v1-delivery.md).

Avant publication, le lot a intégré la consolidation `421688b0a9f614d7d25589a84ac86c98ffd0bbea` par la fusion `c67cf66ed`. Le moteur de carrière, le rendu de retraite, le callback de sauvegarde et la navigation des checkpoints ont été revérifiés sur cette fusion. `delivery-state.json` enregistre ce commit testé et les empreintes des fichiers source modifiés ; les captures antérieures conservent la portée de leur propre rapport.

## Pièces conservées

| Pièce | Ce qu’elle vérifie |
| --- | --- |
| `birth-browser-report.json`, `birth-desktop.png` | Vrai composant de nurserie, 19 ressources existantes, choix et déplacements, refus d’écriture, reprise et transition vers le prologue. |
| `career-browser-report.json`, `career-desktop.png`, `career-mobile.png` | Vrai panneau de carrière et vrai réducteur, qualification Enforcer après retour, collisions, refus, reprise et mobile. |
| `career-tests.log` | 15 tests comportementaux du moteur, dont 21 parcours tactiques. |
| `save-regressions-after-fix.log` | 55 tests sur les slots, la nurserie et les legs après correction de la projection des slots vides. Les 25 autres tests du callback et du statut de stockage avaient passé sans changement de leur code. |
| `gameclient-initial-ssr.json` | Assemblage du graphe GameClient et SSR initial, antérieurs à l’extraction de l’écran de retraite. Pas d’hydratation ni de parcours complet. |
| `targeted-typescript.log` | Zéro diagnostic sur les sept fichiers explicitement nommés dans le journal ; options et types réels du projet. |
| `after-consolidation-tests.log` | Relance après fusion : carrières, archive, vrai callback social et navigation des checkpoints. |

Les captures sont issues de contextes de vérification. La carrière utilise un contexte Blooded préparé ; la nurserie emploie le stockage de checkpoint de sa page de montage. Les écritures de vraie campagne sont vérifiées séparément par les tests de sauvegarde.

## Régressions trouvées et corrections

- Un emplacement vide du catalogue avait `latest: null`. La projection de retraite l’envoyait au helper de vie et provoquait un `read-failed` général. Le garde nullable a été ajouté ; création, migration, héritage et reprise passent de nouveau.
- Le panneau pouvait initialement être fermé au cours d’une opération, exposant un lancement direct de réserve qui contournait le contrôle de navigation. La fermeture active, l’entrée directe en réserve et la reprise à l’hydratation ont été corrigées. La pause et le retour au menu restent disponibles sans abandon.
- La retraite devait également vérifier la détention, la date du scellement et le chargement de checkpoints antérieurs. Ces cas ont maintenant leurs tests.
- La fédération exige une chefferie normalisée et une véritable conquête ; son mandat est réévalué. Les échecs ne rendent plus la ratification définitivement impossible.
- Les flèches du prélude ne doivent pas déclencher le vieux raccourci « toute touche confirme ». Le contrôle clavier distingue maintenant déplacement, choix et geste.
- La revue mobile a corrigé le dimensionnement du panneau de carrière et du récit d’enfance.

## Commandes de vérification reproductibles

Depuis la racine du dépôt avec les dépendances verrouillées installées :

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/birth-origins-v1.test.mjs tests/nursery-opening.test.mjs \
  tests/origins-creation-v151.test.mjs \
  tests/life-paths-v1.test.mjs tests/life-chronicle-closed-v1.test.mjs

node --experimental-strip-types --test --test-concurrency=1 \
  tests/save-social-reconciliation.test.mjs tests/save-storage-status.test.mjs \
  tests/campaign-slots.test.mjs tests/nursery-campaign.test.mjs \
  tests/heritage-v152.test.mjs

node --experimental-strip-types --test --test-concurrency=1 \
  tests/justice.test.mjs tests/honor-tribunal-v147.test.mjs \
  tests/hunter-social-standing-v1.test.mjs tests/black-god-v162.test.mjs

BIRTH_QA_BROWSER=/chemin/vers/chromium node scripts/qa-birth-origins-v1.mjs
```

Le script navigateur utilise les ressources déjà suivies par Git et un serveur local éphémère. Le journal de sortie conserve sa portée. L’état d’un pixel ou la réussite d’une compilation ne modifie aucun registre de fidélité artistique.

## Limites de validation

Le `tsc` global et une tentative sémantique centrale ciblant GameClient, save et l’archive de retraite ont été interrompus par l’environnement avec le code 137, sans diagnostic exploitable. Une commande ESLint groupée incluant GameClient a également été interrompue. Ces contrôles ne sont pas déclarés réussis. Les contrôles ciblés des nouveaux modules, les tests des transactions et le SSR du nouveau composant de retraite ont réussi séparément.

L’assemblage GameClient a résolu huit JSON suivis par Git absents du checkout réduit, uniquement en mémoire. Les CSS étaient remplacées par un proxy de noms et la collision historique `biomaskEditions.ts` / `BiomaskEditions.tsx` résolue explicitement. Les effets ne s’exécutent pas en SSR ; la session reste donc sur son écran de chargement initial.

La version web publiée n’est pas déclarée mise à jour par la présence de ces preuves. Le statut de fusion et de déploiement doit être vérifié sur la PR et sur l’hébergeur.

# Preuves V272 — gestes de terrain et capture sonore

Suite du contenu publié `da437b134abfc0c0a393d8d389785f9f7fb66f6d`.
Le [récapitulatif fonctionnel](../../docs/hunt-feedback-v272.md) explique les
changements, leur portée et l’intégration parallèle.

## Captures principales

- [Appui, séparation et levée](qa/fieldwork-contact-and-release.png).
- [Même geste vers la gauche](qa/fieldwork-contact-and-release-left.png).
- [Dépeçage avec mouvements réduits](qa/fieldwork-reduced-motion.png).
- [Capture du signal et glyphes](biomask/01-capture-glyphes.png).
- [Analyse suspendue](biomask/02-analyse-suspendue.png).
- [Empreinte verrouillée](biomask/03-empreinte-verrouillee.png).
- [Vue mobile et contraste forcé](biomask/04-mobile-contraste.png).

Les autres planches de `qa/` vérifient également la suspension, le médicomp,
les deux variantes personnalisées et les familles de fluides avec ce code.
Les captures V270/V271 restent historiques et ne sont pas écrasées.

## Rapports

- [Vérification consolidée](verification.json).
- [296 tests Node](checks/targeted-tests.txt) et [commande](checks/node-test-command.json).
- [TypeScript strict](checks/typescript-details.json).
- [ESLint](checks/eslint-summary.json).
- [20 contrôles du rendu de chasse](qa/verification.json).
- [4 nouveaux parcours du biomasque](biomask/report.json).
- [9 parcours historiques réexécutés](biomask/regression/report.json).

Le contrôle de cohérence relit les empreintes des sources et des médias contenus
dans les rapports, puis enregistre celles des fichiers livrés. Les scénarios
navigateur utilisent la simulation, les composants et les ressources réels dans
des fixtures contrôlées ; ils ne prouvent pas une traversée complète de campagne.

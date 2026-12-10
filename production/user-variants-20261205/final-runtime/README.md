# Vérification finale du raccord runtime des variantes

Contrôle terminé le **5 décembre 2026 à 08 h 37, Europe/Paris**, après le rebase sur LOT14 et la reconstruction finale du catalogue. Commit de base local : `a4a83d844a98c6611cb81d2aff19521fb95d43f8`. Les empreintes des fichiers vérifiés figurent dans les rapports JSON.

## Résultats

| Contrôle | Résultat | Preuve |
| --- | --- | --- |
| Suite unitaire ciblée, un passage de 12 fichiers | **114 tests réussis**, aucun échec, abandon ou test ignoré | [Rapport](unit-tests.json), [journal](unit-tests.log) |
| TypeScript 5.9.3 | **0 diagnostic** sur 8 entrées runtime/éditeur/fixture, 3 déclarations Next et leur graphe de **1 808 fichiers** | [Rapport](code-verification.json), [journal](typescript.log), [empreintes du graphe](typescript-sources.json) |
| ESLint | **Code de sortie 0** sur 14 fichiers concernés | [Journal](eslint.log) |
| Stabilité pendant les contrôles | Aucune source, donnée de catalogue ou suite vérifiée n'a changé pendant son passage | Rapports JSON ci-dessus |

Le message Babel concernant la taille de `HuntCanvas.tsx` est informatif ; ESLint n'a émis aucun diagnostic de règle.

## Contrats vérifiés

- Sélection d'un personnage complet, échange d'une pièce à son propre emplacement, retrait des équipements optionnels et conservation des 15 segments anatomiques obligatoires.
- Passage par le normaliseur et le véritable écrivain de sauvegarde, rechargement, conservation des équipements retirés et absence de déblocage de progression par un choix cosmétique.
- Même composition, ordre et transformations des pièces dans le DOM et le Canvas, sur six poses et les deux orientations ; chargement partiel rejeté et retour au personnage historique sans réécriture du choix sauvegardé.
- Véritable composant `HomeworldModularHunter`, puis véritables scènes Hub, Passage et Région : anatomie choisie, masque retiré, armure échangée, arme native et échelle fondée sur les pieds du personnage. Les branches historiques et jeunesse restent couvertes.
- Origine des tirs égale à la bouche réellement transformée de chacun des **15 canons plasma** concernés ; convergence de la visée après changement de direction, verrouillage dépendant du masque effectivement porté et axe source gauche du pistolet ref06.
- Préservation LOT14 : couleurs du caster dans les deux moteurs, exclusion des monoblocs natifs de cette recoloration, choix d'anatomie/studies et conservation des assemblages lors des transitions et sauvegardes.

## Retouche après rebase

`tests/produced-arsenal-aim.test.mjs` déclare le mock de coloration `casterZoneColorsV188` introduit par LOT14. Le test continue d'exécuter les vrais solveurs, matrices, peintres Canvas, visée et tirs. Les couleurs elles-mêmes sont vérifiées par la suite LOT14 dédiée. Aucune autre retouche du runtime n'a été nécessaire après rebase.

## Reproduction et portée

```sh
node --max-old-space-size=6144 production/user-variants-20261205/final-runtime/verify-code.mjs
```

La commande exacte de la suite unitaire et ses 12 chemins sont conservés dans `unit-tests.json`. TypeScript et ESLint s'exécutent dans des processus successifs afin de libérer le graphe du compilateur avant l'analyse syntaxique suivante.

Ces résultats portent sur le code et les contrats de comportement ciblés. Ils ne constituent pas une compilation complète du dépôt, une partie de chasse achevée ou une certification artistique de fidélité 1:1. La recette interactive du navigateur et l'examen visuel des images sont consignés séparément ; leurs nombres ne sont pas additionnés aux 114 tests de ce passage.

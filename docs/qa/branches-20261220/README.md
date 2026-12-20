# Revue des branches du 20 décembre 2026

[Comparer les 1 030 branches](branches.csv) · [Journal du relevé](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/50618991409/job/156192100968)

Point de départ [main 7cf80860](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/7cf808603b674328b0146d313f4cbb0ee981ba26). La comparaison porte sur [la première révision de la PR 415](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/a39e5b335a5e784570f9a9286760f396711b2256). Le relevé exclut la branche qui exécute la comparaison. Les corrections suivantes, les fusions et les branches créées ensuite ne modifient pas cette photographie.

| État | Branches | Lecture |
|---|---:|---|
| main | 40 | Le sommet est un ancêtre de main ou main elle-même. |
| candidate | 26 | Le sommet est dans la PR 415 et ne figurait pas dans main. |
| equal | 4 | Le contenu et les modes de tous les chemins modifiés sont identiques dans la PR 415. L’historique diffère. |
| proof | 393 | Les écarts restants se limitent aux répertoires de contrôle ou aux sorties de test. |
| review | 567 | Il existe d’autres écarts. La comparaison ne décide pas si une version plus récente les remplace. |

Pour chaque sommet hors historique, le relevé calcule sa base commune avec la PR 415 et compare les chemins modifiés depuis cette base. Une différence est isolée si le chemin n’a pas changé dans la PR depuis la base commune. Elle est commune si les deux côtés ont évolué différemment. Les compteurs valent zéro pour les sommets déjà dans l’historique. Une suppression, un changement de mode ou un remplacement d’objet compte. Un déplacement compte en suppression et ajout.

La colonne « Application et ressources » couvre app, public, desktop, worker et supabase. La dernière colonne exclut les répertoires .github/workflows, production/qa, docs/qa et outputs. Les résultats ne justifient aucune suppression automatique.

## Décisions après le relevé

- [#414](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/414) a rejoint main. Son dossier SPEE documente 150 critères ouverts. Il ne valide pas le trajet jusqu’à Verdant.
- Les sommets [#324](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/324), [#326](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/326) et [#327](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/327) appartiennent à [main après #414](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/18821a36e92eeab7cbadf826f933f01a5accbd78). La comparaison donne zéro commit supplémentaire pour chacun. Les trois brouillons ont été fermés sans modifier leurs anciennes bases.
- Les deux derniers commits de [#318](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/318) ne concernent que trois fichiers de test. Les deux galeries de canopée gardent la phase demandée dans main. La simulation de stockage des outils isole aussi la lecture, la suppression et le comptage des clés. Le brouillon a été fermé en conservant ces versions.
- La tête de [#412](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/412) fait partie de l’historique de #415. Les essais de réception et de partie à plusieurs ont été [rejoués ensemble](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/50614904347).
- [#319](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/319), [#323](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/323), [#330](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/330) et [#331](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/331) ont chacune des fichiers modifiés des deux côtés. Le port d’une fonctionnalité isolée ne vaut pas validation du reste de sa branche.

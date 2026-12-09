# Qualification des parcours de vie V2

État local du 9 décembre 2026. Le [bilan fonctionnel](../../gameplay/life-paths-v2-delivery-20261209.md) décrit les règles livrées et leurs limites. Les résultats d’intégration distante sont indiqués séparément dans la PR de suite à la 299 ; un succès du commit précédent n’est pas appliqué au nouveau code.

Les premières recettes précèdent le report sur la consolidation `f671886e681279a35026c0d62173c032f999ae96`. La précédente PR 299 a été fusionnée entre-temps. Les gardes de navigation ont été réunies pour préserver simultanément la capture de Réserve non accusée et les trois activités de vie ; les suites ciblées sont relancées sur ce raccord. Les nouveaux journaux de consolidation gardent leur provenance distincte.

La [première qualification distante](remote-qualification-20261209.md) conserve les 148 tests et 26 images validés sur la tête initiale, ainsi que les deux erreurs TypeScript découvertes ensuite et leurs corrections. Les résultats d’une nouvelle tête sont rapportés séparément dans la PR 301.

## Preuves par périmètre

| Périmètre | Preuves et portée |
| --- | --- |
| Enfance dans six foyers | [Recette et régressions](birth-readme.md), [rapport](birth-report.json), captures `birth-cavern.png` et `birth-mobile.png`. Six scènes parcourues, six fonds chargés, retour à la nurserie, clavier/tactile/recharge/écriture refusée. Canvas logiciel, pas de mesure GPU. |
| Vingt apprentis | [Recette finale](mentorship-readme.md), [règles du mentorat](../../gameplay/apprentice-mentorship-v2-20261209.md), rapports `mentorship-*` et journal `mentorship-tests-final.log` : 11/11. Le vrai panneau et les vrais réducteurs sont utilisés, avec un contexte de chasse préparé pour la recette ; 20 portraits chargés. |
| Prédation et droits transversaux | [Index détaillé](badblood-and-ci-readme.md), [rapport navigateur](badblood-browser-report.json), captures bureau/mobile et logs de qualification. Agresseur, cible, vraie justice et écriture indivisible sont exercés. |
| Anciens acquis des cadets | `qualification-cadet-legacy-final.log` : sortie MS-01/MC-01, nouveau contrat V2 et SSR du dossier/archives ; les anciennes étapes et leur confiance restent affichées séparément. |
| Ressources livrées | [Contrôle des 26 fichiers](qualification-assets.json) : décodage complet, chemins du runtime, dimensions, empreintes des fichiers et des pixels, absence de doublons. |
| Relecture artistique | [Vingt portraits](apprentices-contact.webp), [six décors](backgrounds-contact.webp) et [provenance](../../gameplay/life-paths-v2-art-provenance-20261209.json). Les illustrations et les captures natives sont identifiées séparément. |

## Ce que ces résultats établissent

Les suites jouent les véritables réducteurs et, pour les interactions de sauvegarde, le véritable writer. Les tests de callbacks extraient les corps de production de GameClient. Les recettes navigateur affichent les vrais composants, suivent les gestes et lisent les images du dépôt ; elles emploient des fixtures pour préparer la campagne ou l’accusé de réception du stockage.

La première qualification de régression a exposé un accès non protégé à un checkpoint facultatif. Le journal de l’échec est conservé et la suite corrigée est rejouée. Une seconde revue a trouvé un résumé historique de cadet masqué par son contrat V2 : la correction et sa régression sont aussi conservées. Les tentatives de processus interrompues ne sont pas déclarées réussies.

La transpilation syntaxique locale de 23 fichiers TypeScript/TSX n’a émis aucun diagnostic. Les contrôles ESLint ciblés ont réussi. Ce résultat syntaxique n’est pas une analyse sémantique du dépôt. Le workflow TypeScript global existant reste le contrôle distant de référence pour le nouveau commit.

## Limites de qualification

- Les scènes ciblées ne constituent pas une traversée intégrale de la campagne hydratée ou du build de production.
- Les vérifications statiques de mémoire ne prouvent pas le parcours navigateur complet de chaque fin de vie.
- Le contrôle de pixels détecte les fichiers absents ou dupliqués ; il ne certifie pas la fidélité artistique à une source officielle.
- Les nouveaux portraits ne prouvent ni un jeu complet d’animations ni le déploiement des dix-huit apprentis de camp dans HuntCanvas.
- Les captures natives de Vrakh-Sen, Vorr et Torek conservent le style et les couches du rendu modulaire actuel. Les autres portraits sont des illustrations originales.

Le workflow `life-paths-v2.yml` rejoue les quatre suites V2, les huit suites de régression et le contrôle des ressources. Les logs distants archivés par GitHub sont attachés à leur propre commit et ne remplacent pas les preuves locales historiques.

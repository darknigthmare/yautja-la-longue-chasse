# Reprise de la Bible — 3 décembre 2026

Le candidat courant attend sa qualification finale. Les tentatives précédentes restent dans leurs dossiers `attempt-*`, avec leur statut initial. Les 75 tests ciblés et la sonde de focus sont liés à leur propre source ; ils ne qualifient pas le candidat complet.

Les chemins `qualified/*` et les archives décrits ci-dessous sont les destinations prévues de la livraison. Ils ne constituent une preuve qu’après leur publication et un [reçu final](qualified/final-summary.json) réellement PASS, identifiant le commit source, l’arbre de l’application et le run GitHub Actions. Aucun résultat n’est déduit de leur seule présence dans ce contrat.

## Excel et reproduction

- Les deux fichiers XLSX destinés à `production/` seront des copies DEFLATE : noms des membres, contenus OOXML et CRC identiques aux originaux générés ; empreintes des conteneurs distinctes.
- [original-workbooks.zip](original-workbooks.zip) devra conserver les deux XLSX originaux ZIP_STORED, sans modifier leurs octets. Seul ce ZIP externe sera compressé.
- [Le reçu de compression](qualified/compression-result.json), [le reçu des originaux](qualified/original-workbooks-receipt.json) et [le résultat des classeurs](qualified/workbook-result.json) devront relier ces fichiers à leurs empreintes et à leurs contrôles XML.
- Les entrées préparatoires exactes seront conservées dans `qualified/inputs/`. Une régénération se fera sur le commit source indiqué par `qualified/qualification.json`, avec ses dépendances verrouillées et ces preuves, au moyen de `scripts/export-bible-reprise-20261203.mjs`, puis de son option `--check`. Elle comparera les sorties originales ; elle ne réécrira pas les JSON déjà qualifiés de la livraison.

Les builders OOXML historiques restent inchangés. Leurs contrôles binaires portent sur les originaux ZIP_STORED, pas sur les copies DEFLATE. Le contrôle XML ne constitue pas une ouverture dans Excel ou LibreOffice natif.

## Décors et portée

La tranche V19 préparée dans `c13f36e0d4f6e5f8a34ee830a18721d5cc0eae6f` dispose d’un entryset vérifié dans Git de 800 paires : 800 masters WEBP et 800 ressources runtime. Les 258 PNG originaux du nouveau lot et son manifeste constituent 259 entrées supplémentaires, distinctes des masters. Les 1859 entrées devront être hydratées et contrôlées avant le premier snapshot officiel, puis soumises aux audits d’image et au parcours navigateur du candidat composé. Une inspection des fichiers ne certifie pas le placement ou le gameplay de chaque décor.

Les nouveaux contrôles techniques devront être détaillés dans [la qualification](qualified/qualification.json) et les rapports associés. Les 67 missions historiquement raccordées, la mission R2-M017 partielle et leurs preuves restent distinctes de ces nouveaux contrôles. Les six lignes techniques admissibles ne ferment pas les trois lignes artistiques.

Les cinq études Ahab restent en statut alpha HOLD et hors du rig. Les 357 références d’équipement sans sprite dédié sont un chantier distinct des décors V19. Les nouveaux ajouts The PIT de la PR236 gardent leurs propres travaux ouverts. La fidélité canonique 1:1, la validation artistique humaine, le multijoueur entre appareils, les appareils physiques, la victoire native complète et l’exécutable Windows ne sont pas certifiés.

Le [rapprochement des compléments récents](../../docs/campagne/complements-20261203/RAPPROCHEMENT_20261203.md) conserve les nouveaux documents et la Bible courante. L’inventaire runtime courant ne sera remplacé que par les octets issus du générateur officiel sur le nouveau candidat, puis vérifié strictement. Aucun snapshot d’une tentative antérieure ne sera attribué à cette nouvelle source.

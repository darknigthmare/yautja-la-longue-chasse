# Reprise de la Bible — 3 décembre 2026

Le résultat de cette livraison est enregistré dans [le reçu final](qualified/final-summary.json), avec le commit source, l’arbre de l’application et le run GitHub Actions. Les tentatives précédentes restent dans leurs dossiers `attempt-*`, avec leur statut initial.

## Excel et reproduction

- Les deux fichiers XLSX de `production/` sont des copies DEFLATE : noms des membres, contenus OOXML et CRC sont identiques aux originaux générés ; leurs conteneurs ont des empreintes distinctes.
- [original-workbooks.zip](original-workbooks.zip) conserve les deux XLSX originaux ZIP_STORED, sans modifier un seul de leurs octets. Seul ce ZIP externe est compressé.
- [Le reçu de compression](qualified/compression-result.json), [le reçu des originaux](qualified/original-workbooks-receipt.json) et [le résultat des classeurs](qualified/workbook-result.json) relient ces fichiers à leurs empreintes et à leurs contrôles XML.
- Les entrées préparatoires exactes sont conservées dans `qualified/inputs/`. Une régénération se fait sur le commit source indiqué par `qualified/qualification.json`, avec ses dépendances verrouillées et ces preuves, au moyen de `scripts/export-bible-reprise-20261203.mjs`, puis de son option `--check`. Elle compare les sorties originales ; elle ne réécrit pas les JSON déjà qualifiés de la livraison.

Les builders OOXML historiques restent inchangés. Leurs contrôles binaires portent sur les originaux ZIP_STORED, pas sur les copies DEFLATE. Le contrôle XML ne constitue pas une ouverture dans Excel ou LibreOffice natif.

## Portée

Les nouveaux contrôles techniques sont détaillés dans [la qualification](qualified/qualification.json) et les rapports associés. Les 67 missions historiquement raccordées, la mission R2-M017 partielle et leurs preuves restent distinctes de ces nouveaux contrôles. Les six lignes techniques admissibles ne ferment pas les trois lignes artistiques.

Les cinq études Ahab restent en statut alpha HOLD et hors du rig. Les 357 références d’équipement sans sprite dédié, les décors encore absents dans la projection de la PR236 et les nouveaux ajouts The PIT de cette PR gardent leurs propres travaux ouverts. La fidélité canonique 1:1, la validation artistique humaine, le multijoueur entre appareils, les appareils physiques, la victoire native complète et l’exécutable Windows ne sont pas certifiés par cette livraison.

Le [rapprochement des compléments récents](../../docs/campagne/complements-20261203/RAPPROCHEMENT_20261203.md) conserve les nouveaux documents et la Bible courante. L’inventaire runtime courant est remplacé uniquement par les octets issus du générateur officiel sur le nouveau candidat, puis vérifié strictement.

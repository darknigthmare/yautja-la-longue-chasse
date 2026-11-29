# Qualification de la campagne et du classeur V112

Le code de jeu provient de `6057558bf639363c909d3c0ea94a5d0efc6553ff`. La recette de campagne est épinglée sur `b213f3ccc82dee4357c554a0d5e9950878f6ce9b`. Elle monte GameClient dans Chromium et lit l’état du moteur pour décider quelles commandes clavier ou souris envoyer par l’interface. [Recette](../../../scripts/qa-hunt-campaign-browser-v112.mjs)

## REM112-06 · Serekh-9

Une revisite Young Blood est ouverte depuis la sauvegarde de campagne gagnée. L’armure Hunter niveau 1, le Combistick, le Plasmacaster et le profil d’accessibilité sont consignés dans le rapport. La reprise retrouve le même point de sauvegarde à **22,30 s**. Le parcours garde 137 relevés de position et de charge. La Sandmaw est vaincue et le retour au sol est validé à **150,50 s**, sans décès. [Journal de jeu](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46243610118/job/141285697926)

Le tendon d’échassier de la dépouille `desert-sandmaw-territorials-0` pèse 0,4 kg pour un volume. Son identité est suivie de l’analyse et du prélèvement à l’extraction. L’atelier est suspendu et rechargé pendant le nettoyage, puis la même pièce est traitée, séchée, montée et rangée. La réserve passe de zéro à un tendon pour l’espèce concernée. Les 24 tests du pilote et du cheminement passent. [Reçu, trace et captures](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46243610118/artifacts/15303521634)

## REM112-06 · Glace et Naraka

La Glace a repris à **21,95 s**, puis au relais à **50,02 s** après un décès. Le Cryostalker est vaincu et l’extraction terrestre est validée à **110,47 s**. Un segment caudal du xénomorphe `ice-runners-1` de 1,2 kg et 2 volumes, qualité 76, est arrivé au dépôt puis a été archivé après reprise de l’atelier. [Rapport et captures](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46244655144/artifacts/15303439145)

À Naraka, les deux variantes atteignent le retour au sol avec la même vertèbre terminale d’Iron Croc, 1,2 kg, 2 volumes, qualité 89. Le parcours mixte dure **132,97 s** avec deux décès et trois reprises. Le parcours rapide dure **111,78 s** avec un décès et deux reprises. Dans les deux cas, l’Hydre tombe et la pièce passe de l’analyse au rangement en réserve après rechargement de l’atelier. [Variante mixte](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46244491465/artifacts/15303384581) · [Variante rapide](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46244667320/artifacts/15303861184)

Le premier essai des Ruines connaît trois décès avant le Gardien. Le premier essai du Volcan atteint la phase d’extraction après la victoire sur l’Apex, puis s’arrête sur un décès avant validation du dépôt. Les traces de reprise et de combat restent disponibles. [Ruines](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46244511868/artifacts/15303876091) · [Volcan](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46244540526/artifacts/15303503864)

**Statut du critère · partiel.** Serekh-9, la Glace et Naraka ont un parcours d’extraction et d’atelier qualifié sur la même source. Les deux variantes de Naraka comptent pour une chasse. La ligne exige huit chasses complètes. [Critère livré](../../hunt-mechanics-v112.md)

## REM112-07 · Classeur de chasse

Le fichier livré comprend **22 feuilles et 613 lignes**. La régénération restitue exactement les 740 369 octets et le validateur OOXML passe. Son SHA-256 est `39f9470537721b13766bf4436d0f43623e06d1bee8c860ec570a4ab1f4f867ec`. [Contrôle de structure](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46243610118/job/141285698132)

LibreOffice **24.2.7.2** ouvre une copie et exporte un PDF de 36 pages. La comparaison du réexport conserve 4 626 cellules non vides, 576 liens et les volets gelés. Elle relève la suppression des 22 filtres du XLSX réexporté, dont `Restant!A4:F12`. La comparaison laisse le classeur source intact. [Reçu LibreOffice](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46243864185/artifacts/15302777374) · [Plages de filtre exactes](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46244078509)

Deux copies du classeur de chasse isolent la cause côté Calc. Les 22 filtres survivent quand chaque feuille déclare le nom local caché `_xlnm._FilterDatabase`. Le générateur de priorités expose l’option `excelFilterDatabase: true` pour les nouveaux classeurs. Son essai conserve six filtres sur six, et la vérification reproduit à l’octet près les 14 classeurs de priorité historiques et le V112. [Comparaison Calc V112](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46244406274) · [Qualification du générateur](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46244959476)

**Statut du critère · bloqué.** Windows 10.0.26100 sur le runner GitHub ne fournit pas Microsoft Excel Desktop. La recherche de session Excel connectée n’a retourné aucun document. Le script PowerShell enregistre l’application, la version, le système et l’empreinte. Sur un poste qui dispose d’Excel, il ouvre une copie en mode normal, vérifie les commandes de filtre et de défilement, lit le lien, puis exporte la feuille Restant en PDF. La qualification complète requiert la session Excel Desktop et son contrôle interactif. [Sonde Windows](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46243610118/artifacts/15302748242) · [Script](../../../scripts/qa-workbook-excel-desktop-v112.ps1)

# Rapprochement des compléments du 3 décembre 2026

Le dossier documentaire de la PR nº 236 est relevé au commit `39f69f705be422c19f47a964c0ef404cf4e2efc8`. Le candidat de jeu `8f255db80498b5278fc1d14c0ce29c1cce6061e4`, dont l’arbre `app` vaut `e77c12906858798fa5bd50e570bae4c30320449f`, reste distinct. Ce lot reprend les documents existants ; cette copie documentaire ne constitue pas un nouveau résultat d’exécution.

Le manifeste associé donne les modes, empreintes Git et tailles exactes des dix-sept documents et du README de campagne. Les cinq outils d’origine sont référencés par leurs URL Git immuables : ils ne sont pas installés dans les chemins actifs `scripts/` ou `tests/`. Pour rejouer leurs commandes historiques, utiliser leur propre révision source. Le dossier HTML autonome conserve sa navigation documentaire.

## Préserver les raccords du candidat

Le README de campagne source ajoute seulement la présentation des compléments ; il conserve tout le README du candidat. Son ajout ne déclare pas les nouveaux combats de The PIT jouables.

La bible actuelle, blob `aace5e2966bb20c35b7dc327857aba8698972ed6`, doit être conservée. La recopier depuis la PR supprimerait le lien vers les planches HUD V210 et ramènerait la fiche du mausolée R2-M058 à un ancien reste. La nouvelle rubrique de carrière The PIT dépend d’une intégration de gameplay séparée.

Sept des huit sources surveillées par le complément sont identiques entre les deux révisions. La bible est la différence identifiée. L’auditeur historique exige l’empreinte de sa bible source : ses anciens résultats ne qualifient donc pas automatiquement le candidat, et son empreinte ne doit pas être remplacée pour masquer cette différence.

Le commit de la PR source ne doit pas devenir parent d’une simple copie documentaire : les ajouts The PIT de cette branche restent à intégrer et à qualifier séparément.

## Compteurs et travaux ouverts

Les 206 lignes du registre reprennent 68 missions et 138 sujets transverses historiques : 67 missions raccordées, une partielle ; 45 transverses raccordés, 93 partiels. La mission R2-M017 reste partielle. Les 41 avenants de l’inventaire existant et leurs preuves ne sont pas modifiés.

Les compléments ajoutent des spécifications dans 36 domaines, huit graphes abstraits de chasse et 142 espaces de conception, 60 recettes Terre, dix scripts de scène en quarante plans, quarante briefs SFX/VFX, quatorze sources et quatorze arbitrages. Écrire un brief, un graphe ou une recette n’exécute pas la fonctionnalité correspondante.

Les 336 briefs de décors V19 proviennent du relevé historique à 464 identifiants présents sur une cible de 800. La projection de la PR au commit `c17724d080cfa0c594f3b885ef05b9d2ff1cedda` contient 542 identifiants : 78 de ces briefs sont déjà présents, 258 restent absents. Ces 258 se répartissent en 25 marécage, 56 désert, 59 océan, 60 fongique et 58 ruines. Aucun décor supplémentaire n’est généré par la copie documentaire.

Ce comptage est distinct des 357 références d’équipement encore sans sprite dédié. Les cinq études Ahab restent en statut alpha HOLD et hors admission au rig. Les six lignes techniques admissibles du lot de reprise ne ferment ni ces travaux artistiques, ni les nouveaux compléments.

## Portée des preuves d’origine

Le fichier `VERIFICATION.json` conserve ses étapes initiales et sa rubrique `prIntegration`. Il rapporte d’abord seize tests documentaires, puis dix-huit tests et 98 contrôles de navigation du dossier sur la révision source. Ces résultats concernent le dossier documentaire, pas les chasses natives, les sauvegardes du candidat, une revue artistique 1:1, un appareil physique ou le réseau entre appareils.

Aucune nouvelle exécution de ces outils n’a été effectuée dans ce rapprochement. L’intégration du dossier, la qualification du jeu et la production des assets restent trois états suivis séparément.

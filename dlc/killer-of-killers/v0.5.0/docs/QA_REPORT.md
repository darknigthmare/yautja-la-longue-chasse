# QA — Predator: Killer of Killers DLC v0.5.0 « Instinct de chasse »

## Résultat final
- Validation structurelle Node : **OK**.
- Syntaxe JavaScript : **OK**.
- QA Chromium / Playwright : **107/107 contrôles réussis**.
- Erreurs console/page : **0**.
- Installation réversible : **OK**.
- Fichier cœur de l’hôte factice inchangé avant/après installation : **OK**.
- Désinstallation : **OK**.

## Couverture exercée
La QA a vérifié le chargement v0.5, les compteurs de contenu, l’introduction, le Director et ses quatre profils, les objectifs tactiques, les dossiers de performance, les 10 épreuves, l’export/import de sauvegarde, l’accessibilité, le redémarrage instantané, déplacement/combat, pression dynamique, réaction de l’IA au bruit, glace mince, DCA, attaques avancées de Grendel/Oni/Warlord, une épreuve complète, le résumé de chapitre et son rang, les 26 chapitres, les 52 objectifs tactiques, la résolution canonique Predator, le responsive tactile et la migration d’un slot v0.4 vers v0.5.

## Contenu validé
- 2 campagnes.
- 26 chapitres.
- 181 zones.
- 100 entrées codex.
- 44 succès.
- 66 entrées galerie.
- 78 défis de chapitre.
- 52 objectifs tactiques.
- 10 épreuves.
- 183 assets physiques dans `assets/`.
- 11 captures de QA v0.5.

## Installation testée
Hôte factice : `aliens-tantalus-frontier` 86.0.0.

- 191 fichiers installés dans le dossier DLC de l’hôte factice.
- reçu `.install-receipt.json` en version 0.5.0 ;
- `src/app.js` hôte : SHA-256 identique avant et après installation ;
- désinstallation : seul `src/dlc/predator-killer-of-killers/` est supprimé.

## Limites restantes
Les assets restent des créations de prototype stylisées et non des photogrammes/modèles officiels du film. Le module n’est pas déclaré comme fusionné nativement avec le GameEngine, SaveSystem ou MIRE du dépôt Tantalus principal.

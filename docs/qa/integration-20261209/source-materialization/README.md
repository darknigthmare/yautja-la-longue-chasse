# Sources déclarées et checkout partiel

La première exécution officielle du candidat `4be0fc4` ne trouvait pas `art-source/predator-badlands/screen-20261209/generation.json`, nouvellement déclaré. Le matérialiseur lit désormais la déclaration dans le blob du commit HEAD exact, vérifie ses chemins et hydrate ses entrées avant le générateur officiel. Une modification locale de la déclaration ne peut pas étendre le périmètre.

Les vérifications de fichiers réguliers, de symlinks, d’octets Git et de pins publics sont conservées. Les chemins d’admission sont refusés ; aucune admission n’est créée par ce prérequis.

**16 tests passent**, dont cinq nouvelles régressions utilisant de vrais petits dépôts Git partiels. Ils couvrent l’ajout déclaré dans un nouveau commit, les octets et pins, l’historique intact, les ressources hors périmètre, les déclarations modifiées, les doublons, les traversées, les symlinks et les fichiers absents. ESLint passe sur les trois sources modifiées.

- [Journal brut des tests](tests.log)
- [Journal ESLint](eslint.log)
- [Empreintes et portée](verification.json)

Cette preuve est ciblée. La génération complète et sa reproduction restent à confirmer par le prochain run officiel ; les recettes navigateur, le build et l’art 1:1 ne sont pas qualifiés par ces tests.

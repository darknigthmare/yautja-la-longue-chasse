# Forge du foyer — original visible dans la demeure

Base de travail : `d9338db893c5ac937aed83f5053fc651f95e2572`, candidate de qualification de la PR #321. Ce lot ne décrit pas cette PR comme fusionnée.

Le renfort d'outil et l'applique existent déjà dans les réducteurs de forge. L'applique créée par `craftResidenceSconceV1` possédait un identifiant unique et un emplacement dans le panneau, mais l'intérieur régional n'affichait aucun objet de ce registre.

## Raccord livré

`HomeworldResidenceForgeV1.tsx` lit le registre V149 sans écrire. La maison affichée provient du couple région/bâtiment de la scène réelle. Seuls les identifiants exacts d'appliques forgées du jeu sont admis. La provenance de fabrication ne force pas l'objet à rester dans sa maison d'origine.

Les emplacements de mémoire et d'exposition montrent la pièce sur un support mural. L'établi montre une pièce couchée et éteinte. Les emplacements d'arrivée et de coffre montrent un coffret fermé, sans rendre une lumière à travers le contenant. Les murs et meubles natifs conservent leurs volumes. Le dessin ne crée pas de collision, de zone d'interaction, de lampe de simulation ou de nouvel état sauvegardé.

Un original porté, décroché ou emballé ne reste pas dessiné sur son ancien support. Le déménagement et l'arrivée utilisent les transactions V149 existantes. L'annulation retrouve le support conservé ; la reprise lit le même emplacement.

## Référence et portée

L'applique et son dessin géométrique sont une création originale de La Longue Chasse. Les cercles de métal et la pierre ambrée n'imitent aucun modèle de film, figurine ou jeu sous licence et ne sont pas un signe rituel universel. Le nom, le clan des matériaux et les coûts restent ceux de la recette existante.

Lecture appliquée : `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md`, `docs/campagne/culture-yautja/README.md`, `RELECTURE_DES_CREATIONS.md`, puis les références épinglées `level-design` et `custom-engines` du guide gamedev. La présentation réutilise la projection et le tri du moteur DOM/CSS régional.

## Qualification

Le test ciblé `tests/residence-forge-presentation-v1.test.mjs` exerce les règles réelles : échange d'un trophée préparé, fabrication, pose, sérialisation/reprise, déménagement, décrochage, emballage, annulation et arrivée. Il contrôle aussi les différentes représentations, les autres maisons et les données non admises. Un rendu React statique vérifie l'identité et l'emplacement exposés au DOM.

Commande exécutée : `node --test tests/residence-forge-presentation-v1.test.mjs tests/residence-forge-v1.test.mjs`.

Résultat : **13/13 cas réussis**, Node 24.23.0, sur la composition `5fe6d69` augmentée des fichiers de ce lot, avec la correction du harnais CSS et les ancrages muraux à 132 unités. Les styles sont remplacés par un module vide uniquement dans le test React statique ; ce contrôle n'atteste donc pas l'image. Le premier essai avait été arrêté avant les cas par ce chargement CSS et trois manifestes absents du checkout partiel, tous rétablis avant la relance. Les journaux sont conservés dans `outputs/qa-bible-continuation-20261210/residence-tests-8gb.log` et `residence-tests-8gb.json`.

La recette réutilisable `node scripts/qa-residence-forge-browser-20261210.mjs` utilise la fixture `tests/browser/residence-forge-20261210.fixture.tsx`. `CHROMIUM_EXECUTABLE` choisit le navigateur installé ; `QA_OUTPUT_DIR` peut remplacer le dossier de résultats.

Deux parcours de composant réussissent : **1280 × 900 et 390 × 844**, avec le vrai panneau V149, les réducteurs de production et le rendu SVG/CSS. Ils jouent la fabrication, la pose, la reprise, le décrochage, le transport et la réception, puis vérifient que l’ancienne maison ne conserve pas une copie. Zéro erreur de page. Les captures `memory-1280.png`, `memory-390.png` et `arrival-390.png` ont été inspectées ; les pièces sont entières et le coffret se distingue de la pièce montée. Le script contrôle aussi les bornes du dessin à la projection réelle. Lint ciblé : sortie 0, sans avertissement.

Le montage navigateur prépare les droits et les matériaux et emploie des repères neutres pour le sol et le mobilier. Il ne charge pas la scène régionale complète ni ses sprites. Les résultats et quatre captures se trouvent sous `outputs/qa-bible-continuation-20261210/residence-browser/`. L’essai initial arrêté dans l’environnement de 2 Go et l’échec du premier sélecteur de visibilité sont conservés comme essais infructueux ; aucune preuve ne leur est attribuée.

Ces contrôles ne qualifient ni le trajet naturel depuis une nouvelle partie, ni la traversée de la scène régionale complète, ni la revue artistique humaine. La clôture globale des résidences, de l'artisanat et du domaine artistique reste ouverte.

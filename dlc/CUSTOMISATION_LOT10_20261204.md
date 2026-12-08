# Personnalisation LOT10 · livraison tardive du 4 décembre 2026

Le contrôle de clôture de la reprise a trouvé une nouvelle livraison de PR257 : le commit **`903bd5a2167b42fe30ac7c08e08495d63a7b481b`**, postérieur à la sélection LOT09 `c741751e83c3b1f02a070aea1dd7ec6308de453c`. Cette livraison complète le point de contrôle déjà publié **`c33e19e25d2ad570dd70fae141a41b4d54007833`** de PR256.

Le [rapport de la continuation RTS/portraits/luminaires](RECOVERY_CONTINUATION_20261204.md) et ses preuves restent datés de ce point de contrôle. Le nouveau LOT10 est suivi séparément pour conserver les versions et les résultats effectivement testés.

## Dix PNG supplémentaires repris à l’identique

| Sujet | Images nouvelles | Nature |
|---|---:|---|
| Ancien | 3 | Angles complémentaires d’une étude de corps déjà présente en LOT09. |
| Chasseresse | 2 | Deux angles complémentaires ; aucun dos absent de la livraison n’est inventé. |
| Jeune sang adulte | 3 | Angles complémentaires d’une étude de corps déjà présente en LOT09. |
| Paire de lames d’Ahab | 1 | Un modèle d’équipement représenté dans un PNG, malgré la paire de lames. |
| Hook / War Club d’Exiled | 1 | Un modèle distinct de l’équipement d’Alpha. |

Les dix fichiers représentent **10 393 848 octets**. Ils sont absents de l’arbre complet de `c33e19e`, par chemin et par blob. Leur copie est vérifiée contre le commit de livraison : dimensions, taille, SHA256 et identifiant de blob Git concordent. Les fichiers conservent leurs chemins publiés sous `public/assets/produced-bodies/` et `public/assets/produced-arsenal/`.

La comparaison `c741751e… → 903bd5a…` ne révèle aucun ancien PNG modifié. Les huit vues supplémentaires renvoient aux trois vues de face LOT09 déjà présentes. Ces faces sont réemployées par leur chemin et leur empreinte ; elles ne sont pas comptées parmi les dix nouvelles images.

Le journal de production consigne un refus du générateur pour la vue `huntress-balanced-training-rear-lot10`, sans image produite et sans motif de contenu précis. Cette vue de dos reste donc absente. La reprise conserve le reçu de refus et n’ajoute aucun fichier de substitution.

## Raccord dans la bibliothèque de sources

Le pack LOT10 dispose d’une sélection distincte dans **Archives → Sprites**. Les huit angles de corps et les deux équipements restent des sources statiques de consultation, avec leur provenance et leurs références. Ils ne constituent pas huit personnages, un cycle d’animation ou une validation automatique de corps jouables.

Les raccords d’arsenal, le tiroir Corps et les corrections des modèles par défaut décrits dans la documentation du producteur concernent **la branche de PR257**. Les sources et preuves de cette branche sont conservées ici avec leur provenance. Le raccord propre à cette reprise est la bibliothèque V85 ; les résultats de tests et de gameplay du producteur ne sont pas attribués à PR256.

Le registre du point `c33e19e` contient **2 794 fiches et 66 packs**. La comparaison de conservation porte sur leurs objets complets et leur ordre, pas seulement sur les chemins des PNG. Elle couvre notamment les 32 sources RTS, les deux nouvelles études de luminaires, les cinq reconstructions Badlands précédentes, les deux originaux V15 et les sélections LOT07–09.

Les assertions historiques de conservation des 2 760 fiches antérieures continuent de s’appliquer à leur périmètre exact. Le test du LOT10 ajoute la comparaison des 2 794 fiches du point immédiatement précédent. Les nouvelles entrées sont identifiées explicitement ; une modification d’une ancienne fiche ne devient pas acceptable du seul fait de l’arrivée d’un nouveau lot.

## Vérification et limites

Le [reçu global du suivi LOT10](../production/customisation-lot10-recovery-20261204/root-verification.json) conserve les commandes, les résultats et les empreintes des fichiers finaux. La [revue indépendante](../production/customisation-lot10-recovery-20261204/independent-review.json) vérifie séparément les dix fichiers source, leur raccord et la préservation des fiches antérieures.

La passe finale réussit **45 tests dans huit fichiers**, sans échec, annulation ni test ignoré. Le contrôle TypeScript complet du dépôt passe en **81,052 secondes**, sans émission de fichiers ni cache incrémental ; ESLint sur les six fichiers concernés et `git diff --check` passent également. La revue indépendante conclut **PASS**, sans constat bloquant.

La galerie finale réussit **73 contrôles navigateur** avec **44 images décodées**, **33 empreintes d’entrées concordantes** et aucune erreur HTTP ou JavaScript. Les dix sources LOT10 sont inspectées sur trois fonds. La conservation intégrale des **2 794 fiches et 66 packs** précédents porte le total à **2 804 fiches et 67 packs**.

Le banc de galerie est rejoué sur le composant final avec les sources RTS, les luminaires Badlands et le LOT10. Les lecteurs film ne changent pas dans ce suivi ; leurs entrées sont rapprochées du reçu des 22 contrôles réussis au point `c33e19e`. Un reçu historique n’est pas réécrit pour lui attribuer une exécution ultérieure.

La fidélité à la livraison est vérifiée à l’octet. La qualité artistique, les surfaces non livrées et la conformité au film restent soumises aux statuts et limites des sources. Aucune nouvelle image n’est générée dans ce suivi, aucun cycle d’animation n’est inventé et aucun champ d’approbation humaine n’est activé.

Les deux identités Badlands incertaines et les refus de génération Fugitive/Upgrade conservent l’état documenté dans la [continuation précédente](RECOVERY_CONTINUATION_20261204.md). L’arrivée de ces dix fichiers de personnalisation ne les résout pas.

# Six faunes V7 — recette finale

**1 604 contrôles réussis**, six captures, 767 sources et 18 images inchangées. Exécution du 10 décembre 2026 de 15:41:47.074 à 15:42:56.255 UTC, soit 69,181 secondes. Aucune erreur JavaScript, HTTP ou ressource inattendue.

Le [résumé](summary.json) est dérivé du rapport complet. L'[archive brute](raw-proof.zip) conserve à l'octet près les onze fichiers de la recette : rapport JSON complet, moteur compilé réellement exécuté, commandes et états, six captures, résultat ESLint et journal. Le [manifeste](raw-proof-manifest.json) donne la taille et l'empreinte de chaque entrée. Le ZIP a été relu et comparé aux fichiers originaux.

Le rapport complet porte le SHA256 `6dd7d01a04c21be297314664262bb613fbec827b5c2f938f204830c309b6eacc`.

## Portée

Les six rencontres préparées exécutent 1 440 commandes du contrôleur réel, sans injection de santé, statut, âge d'action ou résultat après leur préparation. Le navigateur compare intégralement ces traces, puis affiche leurs échantillons avec les renderers DOM et Canvas de production. Les prérequis sont déclarés dans la fixture ; il ne s'agit pas d'une campagne complète GameClient.

Les douze cellules d'action de chaque espèce, les marches, la contention vivante, la stase, le cadavre déjà chargé, le sens opposé, la pause, le mouvement réduit, le mobile et le chargement retardé ou indisponible sont couverts. Le halo de captivité est désactivé ici pour isoler les pixels des corps ; sa recette séparée reste présente dans la CI.

Les 72 poses natives sont comparées sans alignement. Les 126 comparaisons aux tailles de jeu conservent leurs mesures brutes et appliquent seulement, si nécessaire, une translation de phase bornée à ±0,5 pixel. Le même masque alpha 8 est utilisé, sans exclusion de pixel, remise à l'échelle ni rotation. Les seuils restent un écart moyen ≤12 et au moins 94 % des pixels à ±48. Cinq cas nécessitent une phase, au maximum 0,4 pixel par axe ; leurs mesures brutes et résiduelles figurent dans le résumé.

Les diagnostics antérieurs restent dans [diagnostics.zip](diagnostics.zip). Aucun PNG du jeu ni fichier runtime n'a été modifié pour corriger cette comparaison.

## Limites artistiques

Les captures ont été examinées pour les corps tronqués, les fonds opaques, les appuis et la distinction entre captivité et mort. Le statut des images reste **human-review-pending**. Cette recette ne certifie pas leur fidélité canonique 1:1, leur anatomie parfaite ni la fluidité intégrale de toutes les transitions. Dune conserve sa marche V6 ; les cinq autres espèces utilisent les feuilles V7 révisées.

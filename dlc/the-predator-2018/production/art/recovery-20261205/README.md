# The Predator (2018) — reprise des sources du 5 décembre 2026

## Résultat

Une nouvelle source **Fugitive armuré** est disponible pour consultation. Deux images ont été produites au total : Fugitive est conservé comme candidat, et le premier Upgrade est conservé uniquement dans `rejected/`. L’édition destinée à corriger Upgrade a été refusée par le service avant livraison d’une image corrigée.

Cette passe ne livre aucune animation, aucun rig, aucune validation artistique humaine et aucune certification de fidélité 1:1 au film. Les 51 fichiers du DLC v0.5 et les personnages existants restent inchangés. La nouvelle source porte une identité distincte et ne remplace aucun personnage jouable.

| Sortie | État | Destination |
| --- | --- | --- |
| Fugitive armuré, trois quarts droite | Candidat statique consultable, validation ouverte | PNG natif dans ce dossier et copie publique identique |
| Upgrade armuré, premier essai | Rejeté : articulations de figurine visibles | `rejected/upgrade-armored-three-quarter-right-initial.png` seulement |
| Correction anatomique d’Upgrade | Refus de sortie, aucune image livrée | Requête et erreur consignées dans `attempts.json` |

## Références et décision visuelle

Le Fugitive s’appuie sur le [photogramme officiel dans le vaisseau](https://lumiere-a.akamaihd.net/v1/images/image_6fb94458.jpeg), rattaché à la [galerie 20th Century Studios](https://www.20thcenturystudios.com/movies/the-predator), et sur la photographie de figurine NECA déjà présente dans le dépôt : `public/game/biomasks-lots40-20261113/references/neca-fugitive-ultimate-2018/01-edition-attachment-64417-photo.jpg`. La photographie fournit le personnage entier ; le film prime pour le casque, le plastron et les matériaux. Les références ont été inspectées avant la génération.

Le candidat conserve la calotte bombée du biomask, ses rebords et détails dorés, le plastron fermé en maille métallique, les renforts du torse, la taille noire nervurée, la peau ocre tachetée, les genouillères claires, les guêtres sombres à motifs dorés et l’équipement asymétrique. Ce contrôle visuel constate ces traits ; il ne constitue pas une comparaison métrique exhaustive aux plans du film. La pose est fixe et en trois quarts, et la marge supérieure est étroite : six pixels au seuil alpha 5.

Les deux photographies d’Upgrade proviennent de la [page officielle du fabricant licencié NECA](https://store.necaonline.com/products/predator-2018-deluxe-armored-assassin-predator-12-inch-action-figure), vues `51579_Assassin_Armored_15.jpg` et `51579_Assassin_Armored_8.jpg`. Le premier essai a conservé l’identité, la peau armurée gris-vert, les lignes rougeâtres, la tête allongée, les dreadlocks, les gantelets techniques et la protection pelvienne brun-bronze. Il a aussi reproduit des jointures de jouet aux épaules et bras, aux hanches, aux genoux et aux chevilles. Ces défauts motivent son exclusion de la sélection courante.

Une édition ciblée via `image_gen.imagegen` a demandé de conserver le personnage et son équipement tout en remplaçant seulement ces articulations par une continuité anatomique organique. Le service a retourné `moderation_blocked`, au stade `output`, catégorie `other`, avec l’identifiant `2435e87e-1b04-440b-ac25-7d47d9e46789`. Aucune image corrigée n’a été livrée. Aucun nouvel essai ni autre service n’a été utilisé après ce refus.

## Transparence et conservation

Les deux sorties natives mesurent 1024 × 1536 pixels en RGBA. Pour Fugitive, 66,84 % des pixels ont un alpha nul. Les pixels de la bordure ont un alpha maximal de 2/255 ; au seuil alpha 5, le personnage entier tient dans l’image. Pour Upgrade, le fond comporte 67,10 % de pixels à alpha nul, avec une bordure limitée à 1/255. L’aperçu peut montrer les couleurs RGB cachées derrière l’alpha nul ; ces couleurs ne sont pas un fond opaque.

Les PNG sont copiés octet pour octet. Aucun détourage, recadrage, redimensionnement ou autre traitement de pixels n’a été appliqué hors imagegen. Pillow sert uniquement à lire les dimensions, l’alpha et les bornes, puis SHA-256 vérifie les copies. Les mesures détaillées se trouvent dans `qa.json`.

## Raccord prévu

Le manifeste `app/game/data/predator2018SourceRecovery20261205.json` expose un seul pack et un seul asset :

- Pack : `predator-2018-reconstruction-sources-20261205`.
- Identité distincte : `predator-2018:recovery-20261205:fugitive-armored`.
- PNG public : `/game/the-predator-2018/recovery-20261205/fugitive-armored-three-quarter-right-candidate.png`.
- Usage : consultation d’une source statique ; `visualMatchApproved`, `humanArtValidated`, `canonCertified`, `animationReady`, `rigReady` et `gameplayIntegrated` sont faux.

L’ajout à la galerie est une étape séparée du présent dossier de provenance. Upgrade, les états de laboratoire et de dégâts, les humains, les chiens, les animations et la fusion native restent ouverts.

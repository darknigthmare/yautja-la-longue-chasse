# Ursa — portrait de codex candidat du 5 décembre 2026

**Une nouvelle image statique a été produite et retenue pour consultation en galerie.** Elle représente Ursa en portrait tête et épaules, d’après deux photogrammes officiels de *Predator: Killer of Killers*. Ce portrait ne remplace aucun corps existant et ne ferme pas la production du sprite entier d’Ursa.

## Livrable et conservation

| Élément | Valeur |
| --- | --- |
| PNG natif | `ursa-portrait-three-quarter-candidate.png` |
| Dimensions | 1402 × 1122, RGBA |
| Taille | 1 956 815 octets |
| SHA-256 | `dcab6b6d8cd3062fc78b3e94612265cdc545f70db0aa620df22d5c0dc55258bb` |
| Copie publique | `public/game/dlc-recovery/kok-ursa-20261205/ursa-portrait-three-quarter-candidate.png` |
| Manifeste de galerie | `app/game/data/kokUrsaPortraitRecovery20261205.json` |
| Identité de la carte | `kok-ursa:recovery-20261205:portrait-three-quarter` |

Les octets natifs sont conservés sans recadrage, redimensionnement, détourage, changement de couleur ni normalisation de l’alpha. La source et la copie publique ont la même empreinte. Les deux JPEG de référence sont également copiés sans modification dans `references/` et dans le dossier public correspondant.

Le [prompt exact](generation-prompt.txt), le [reçu de génération](generation.json), la [provenance des références](references.json) et le [contrôle indépendant](qa.json) sont conservés séparément. La génération n’a demandé qu’une image ; aucune édition ni variante supplémentaire n’a été faite dans ce lot.

## Sources primaires et comparaison

La [galerie officielle de 20th Century Studios](https://www.20thcenturystudios.com/movies/predator-killer-of-killers) publie les deux photogrammes utilisés :

- [Still 11 — visage de trois quarts, cheveux, manteau et broche](https://lumiere-a.akamaihd.net/v1/images/g_20cs_predator_killerofkillers_still_11_9351213e.jpeg?region=0%2C0%2C1300%2C730), copie `references/20cs-kok-ursa-still-11.jpeg`.
- [Still 7 — profil gauche et marques du visage](https://lumiere-a.akamaihd.net/v1/images/g_20cs_predator_killerofkillers_still_7_ea799dff.jpeg?region=0%2C0%2C1300%2C730), copie `references/20cs-kok-ursa-still-7.jpeg`.

L’inspection indépendante retrouve les principaux repères : visage adulte mûr et anguleux, regard clair, chevelure argent tirée en arrière avec côtés courts et queue attachée, marques rouges sur le côté gauche anatomique, manteau de fourrure gris-blanc et broche ronde sur le pectoral gauche. Le second personnage visible dans le still 7 n’est pas reproduit.

Le candidat est plus réaliste et éclairci que les photogrammes stylisés. Le volume et les mèches de la coiffure, la texture de peau, la gravure et la patine de la broche sont interprétés. Les marques rouges conservent leur côté mais pas leur surface au pixel près. Aucun âge numérique, emblème de broche ou matériau de costume précis n’est certifié par cette comparaison.

## Transparence et cadrage

Le PNG contient 727 073 pixels totalement transparents. La majorité des pixels du personnage a un alpha de 252 ou 253 sur 255 ; cet état natif est conservé. Les pixels résiduels aux limites sont faibles : maximum 1 en haut et à gauche, 5 en bas, 0 à droite. Au seuil alpha 8, les limites du sujet sont `[37, 11, 1366, 1115]` : la tête et les épaules sont complètes, avec des marges supérieures et inférieures étroites. Le bas du torse est volontairement cadré au milieu de la poitrine.

## État d’admission

Le manifeste ajoute **une carte dans un lot**, avec `kind: reference`, `fullBody: false`, `bodyComposition: reference-image` et `runtimeUse: source-library-review`. La sélection signifie que le fichier est consultable comme candidat. Les états `humanArtValidated`, `visualMatchApproved`, `canonCertified`, `animationReady`, `rigReady` et `gameplayIntegrated` restent tous à `false`.

L’audit Jotun/Grendel et la tentative bloquée sans sortie sont consignés séparément dans `production/dlc-delta-recovery-20261205/art-reference-audit/`. Ils ne constituent pas une seconde image de ce lot.

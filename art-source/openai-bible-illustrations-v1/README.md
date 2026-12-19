# Illustrations de la Bible — vague OpenAI v1

Lot de la vague « une PR par famille », famille **Illustrations**. Il suit le pilote approuvé
([`openai-bible-pilote-v1`](../openai-bible-pilote-v1/README.md), PR #394).

## Objet

Il s'agit d'illustrations clés peintes, au format 1536×1024 sur fond opaque, destinées aux écrans de chargement, au codex et aux cinématiques fixes. Elles couvrent :

- les rites L-01 à L-09 et les étapes clés de la campagne (Temple des Trois Ombres, vaisseau, les huit mondes de la Longue Chasse, la Reine Mère, le Black God) ;
- les scènes de direction de la [fiche de relecture](../../docs/campagne/culture-yautja/RELECTURE_DES_CREATIONS.md) : Okavango, Korthas, galerie du vaisseau, Citernes, prise vivante, pièce promise, chasseur derrière la vitre, novice, marque retournée ;
- le DLC *Le Serment des Trois Cendres* (Sa'ren, Vharak, Keshra) ;
- *The Isles* : Verdant, Halcyon Cay, Kost, Hale, siège d'Ironhook, Petrov, le Caporal, la Nuit du Semis et Grayhaven.

## Choix

- **Look des films pour les chasseurs.** L'utilisateur a tranché : « C'est un fan game donc on garde le design des films ». Les prompts décrivent ce design en mots, sans nom de film, de franchise ni d'acteur : biomasque en dôme à deux lentilles étroites, appendices en forme de dreadlocks cerclés, quatre mandibules à visage découvert, résille, armure segmentée, gantelet à lames jumelles, canon d'épaule. Les compositions sont nouvelles. Le gabarit commun figure dans chaque ligne de `prompts.jsonl`.
- **Les 10 scènes du pilote ont été refaites (ILL-01 à ILL-10)** avec ce look, sous les mêmes identifiants. La v2 du pilote, avec les visières en pointe de flèche, reste intacte dans `openai-bible-pilote-v1/illu/`. ILL-10 garde l'épaule libre du canon, comme le demande le rite. ILL-03 montre les masques cérémoniels de peau et d'os aux trois cercles.
- **Quatza-Rij** : le design du pilote est repris (bête blindée à six pattes, cornes vers l'avant, mâchoire fendue).
- **Code du clan** : aucun enfant. Aucun humain désarmé n'est montré en victime ou en trophée. Les humains présents sont armés et combattants (Vey, Kost, Hale, Petrov, le Caporal), épargnés (le pilleur d'Okavango, désarmé puis laissé partir) ou neutres (techniciens, charognards). Pas de gore. Les gravures ne portent que des glyphes inventés. Le Dr Haddad (non-combattant) et les hôtes humains de L-04 ne sont pas représentés.
- **Modèle** : `gpt-image-2`, qualité `high`, 1536×1024, opaque. Les PNG ont été convertis en WebP (qualité 90) puis supprimés. Leurs sha256 sont conservés dans `ledger.jsonl` et `provenance.json`.

## Chiffres

- 52 scènes au programme : 10 refaites et 42 nouvelles. **51 images livrées**, ILL-33 a été refusée.
- **84 requêtes API** : 54 images reçues, 23 refus de sécurité suivis d'un adoucissement automatique et 7 échecs définitifs.
- Les refus de sécurité ont été nombreux : ils ont touché 21 identifiants, y compris des scènes calmes comme ILL-22, probablement à cause de la description détaillée du look des films. L'adoucissement automatique (`softenPrompt`) remplace le vocabulaire de combat et ajoute « calm, non-violent ». Il a suffi pour 16 images. Les 5 autres ont été réécrites à la main (v3b) : ILL-11, ILL-29, ILL-32, ILL-37 et ILL-38 ont alors abouti, ILL-33 a encore été refusée et reste à produire.
- 3 images ont été refaites après relecture des planches : ILL-03, ILL-43 et ILL-52. Les versions écartées se trouvent hors dépôt, dans le scratchpad.

## Relecture par image

| ID | Titre | Source Bible | Verdict |
| --- | --- | --- | --- |
| ILL-01 | Le camp du pack | L-01 | Retenu : Adjutant, 24 jeunes, Élites aux râteliers |
| ILL-02 | Le trio sur la piste du Quatza-Rij | L-02 | Retenu : traces, griffure, Élite observateur au loin |
| ILL-03 | La cérémonie du masque | L-03 | Retenu (v3b) : masques de peau et d'os, crâne cornu, trio à genoux masque en main |
| ILL-04 | La pyramide sous la glace | L-04 | Retenu |
| ILL-05 | Le Quatza-Rij seul | L-05 | Retenu : bête conforme au design du pilote |
| ILL-06 | Un Ancien reçoit le vainqueur du duel | Relecture | Retenu : masque tendu, main de l'Ancien. L'anneau est peu lisible à cette taille |
| ILL-07 | La piste s'interrompt au bord de l'eau | Relecture | Retenu : la blessure du compagnon est peu marquée |
| ILL-08 | La chasseuse à la forge | Relecture | À surveiller : la prothèse est lisible, mais le visage découvert est ambigu à petite taille |
| ILL-09 | Le navire de clan | L-09 | Retenu : silhouette d'oiseau et de créature marine. Des chasseurs ont été ajoutés au premier plan |
| ILL-10 | Le rite du Puits de Résine | Visuels en jeu | Retenu : profil, signal, pisteur qui frappe, garde |
| ILL-11 | La marque à l'acide | L-04 | Retenu (v3b) : marque verte au front et au masque, triade derrière |
| ILL-12 | Les rites d'ascension | L-06 | Retenu : proie hologramme, chef et vétéran sur l'estrade |
| ILL-13 | La première reine | L-07 | Retenu |
| ILL-14 | La voie du Défi | L-08 | Retenu : les deux duellistes sont masqués alors que le prompt les voulait découverts |
| ILL-15 | La voie de la Succession | L-08 | Retenu |
| ILL-16 | La voie de la Fondation | L-08 | Retenu : l'ancien clan sur la crête |
| ILL-17 | La diplomatie des Temple Guards | L-09 | Retenu : deux délégations de couleurs distinctes |
| ILL-18 | Le débarquement sur le monde-ruche | Fin de jeu | Retenu |
| ILL-19 | Le duel de la Reine Mère | Combat contre la Reine Mère | Retenu : cercle de témoins |
| ILL-20 | Le Black God | Combat du Black God | À surveiller : les hybridations de l'Ancienne sont discrètes |
| ILL-21 | Le Temple des Trois Ombres | R2-M017 | Retenu : armes déposées au râtelier, glyphe allumé |
| ILL-22 | Une coque vraiment acquise | R2-M021 | Retenu |
| ILL-23 | Oseris-IV · Sang dans la canopée | R2-M024.1 | Retenu : commandante et transpondeur |
| ILL-24 | Nivalis-K · Chaleur sous la glace | R2-M024.2 | Retenu |
| ILL-25 | Cinder-12 · Le dernier rite | R2-M024.3 | Retenu : appât de masques, paria en surplomb |
| ILL-26 | Naraka-Delta · Les gueules du delta | R2-M024.4 | Retenu |
| ILL-27 | Serekh-9 · Le chant sous les dunes | R2-M024.5 | Retenu |
| ILL-28 | Pelagos-M · Sous l'œil de la tempête | R2-M024.6 | Retenu |
| ILL-29 | Mycora-V · La forêt qui se souvient | R2-M024.7 | Retenu (v3b) |
| ILL-30 | Acheron-Sigma · Les chasseurs de pierre | R2-M024.8 | Retenu |
| ILL-31 | Okavango · La veillée sous le baobab | Relecture, Okavango | À surveiller : le corps enveloppé du frère est peu lisible ; le masque et l'ivoire sont visibles |
| ILL-32 | Okavango · La dernière ouverture | Relecture, Okavango | Retenu (v3b) : machette au sol, mains ouvertes, Mara à la radio derrière la portière |
| ILL-33 | Korthas · Le défi à la mue vide | Relecture, Korthas | **Non produite** : refusée 4 fois |
| ILL-34 | La galerie du vaisseau | Relecture, C-37 | Retenu |
| ILL-35 | Une récupération aux Citernes | Relecture, Citernes | Retenu |
| ILL-36 | La prise encore vivante | Relecture | Retenu : harpon, marques d'acide, compagnon dos tourné |
| ILL-37 | La pièce promise | Relecture | Retenu (v3b) |
| ILL-38 | Le chasseur derrière la vitre | Relecture | Retenu (v3b) : vue depuis la passerelle, bras en écharpe, caisse emportée |
| ILL-39 | Former sans remplacer | Relecture, R2-M049 | Retenu |
| ILL-40 | La marque retournée | Derniers Regards 29 | Retenu : les fragments de broche sont peu lisibles |
| ILL-41 | Sa'ren remet le masque | Serment | À surveiller : Sa'ren est masqué (la fiche le veut découvert) et la lame verte ressemble à un poignard |
| ILL-42 | La forge de Vharak | Serment | Retenu : Keshra réécrit les plaques |
| ILL-43 | Le verdict sur le quai | Serment | Retenu (v3b) : Keshra yautja découverte, garde ouverte. La v3 la montrait humaine |
| ILL-44 | Verdant · L'autel de chasse | Isles §3.3 | Retenu |
| ILL-45 | Halcyon Cay · Arrivée par la mer | Isles I-MP-07 | Retenu |
| ILL-46 | Rhea Kost dans la salle des trophées | Isles I-MP-07 | Retenu : vitrine vide et gaz, Kost petite dans le cadre |
| ILL-47 | La chasse de Hale | Isles I-MP-08 | Retenu : armure, masque et canon volés, hélicoptère |
| ILL-48 | Le siège d'Ironhook · La digue | Isles I-AN-30 | Retenu |
| ILL-49 | Le labo ARGOS · Major Petrov | Isles I-AN-30 | Retenu |
| ILL-50 | Le Caporal | Isles I-PNJ-29 | Retenu |
| ILL-51 | La Nuit du Semis | Isles Infestation §2 | Retenu : semeur suivi sans contact, cosses brûlées |
| ILL-52 | Grayhaven · Le mur de quarantaine | Isles Grayhaven | Retenu (v3b) : Mara humaine au manteau de panneaux, sans masque à gaz |

Planches : `planches/planche-illustrations-01.webp` à `-05.webp`, 12 images au plus par planche.

## Reste à produire

- ILL-33 Korthas, la mue vide : à retenter avec une autre formulation ou un autre modèle.
- *Derniers Regards* 01 (la quatrième litière) et 07 (le batelier sans ombre).
- L-08 : la déclaration du clan fondé, avec le symbole créé par le joueur.
- Phases du Black God (3a, combat mental ; 3b, avatar ; 3c, arène vivante) et phases 1 et 2 de la Reine Mère.
- *Serment* : les trois cendres pressées dans l'anneau et les trois planètes (Orun-Kel, Néméthis, Varkhess).
- *The Isles* : la Chasse inversée, les autres îles (Calder, Ember, Frost Isle…), l'écoute radio de l'arc Hale (I-MP-01) et la prison de Blackrock.
- Variantes plein visage (découvert) pour ILL-14 et ILL-41 si la direction artistique l'exige.

## Fichiers

- `illustrations/ILL-*.webp` : les 51 images.
- `prompts.jsonl`, `ledger.jsonl` et `provenance.json` : prompts, historique des requêtes et sha256 PNG et WebP.
- Générateur : `scripts/generate-openai-bible-illustrations-v1.mjs`, avec les options `--only`, `--force`, `--dry-run`, `--sheets` et `--provenance`.

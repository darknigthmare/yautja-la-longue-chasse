# Jungle Hunter V5 — pilote du biomasque frontal isolé

## Résultat de la sous-tâche artistique

Une seule tentative a été effectuée avec le service officiel `image_gen.imagegen`, le 11 décembre 2026. **Aucune image n’a été livrée.** La sortie a été refusée avec `moderation_blocked`, stade `output`, catégorie `other`, requête `ee3f9257-76e7-419e-8a24-93d7241e8ce2`. Le service n’a pas donné de motif artistique plus précis.

Cette tentative concernait un objet isolé nouveau : le biomasque frontal seul, avec fond transparent. Elle ne relançait ni le corps frontal sans équipement ni les cinq cadrages déjà refusés. Aucun autre fournisseur n’a été utilisé et aucun nouvel essai n’a suivi ce refus.

## Références réellement inspectées

| Source | Rôle |
| --- | --- |
| `JH87_F_equipped_blades_extended_v04.png` | Point de départ pour dériver le masque du candidat frontal et conserver un style cohérent. Cette étude ne fait pas autorité sur la fidélité au film. |
| `sws_heads.jpg` | Photo de fabrication : forme du masque de 1987, arcade, yeux, joues, menton et groupe d’émetteurs. Source prioritaire. |
| `sws_suit_final.jpg` | Photos du costume final : contrôle croisé du dessin de 1987 et de la finition métallique. Source prioritaire. |

Les chemins d’origine, les tailles et les SHA-256 sont conservés dans le journal. Le guide culturel et la fiche de relecture ont été consultés pour distinguer la référence film de l’adaptation au jeu.

## Cible préparée

Le prompt demandait le masque métallique fermé et entier, seul, de face, centré, sans inclinaison, en perspective orthographique neutre. Il demandait trois ouvertures d’émetteur, non allumées, sur la tempe droite du porteur — à gauche pour le spectateur en vue frontale — et excluait le corps, les dreadlocks, la peau, le support, le texte et les ornements supplémentaires.

Même en cas de génération réussie, ce fichier aurait été un **candidat à revoir**. Une nouvelle image indépendante n’établit pas à elle seule le raccord des pixels avec le corps F04. Elle ne prouve pas davantage sa compatibilité avec un Super Predator.

## Conséquences de l’absence de résultat

- Aucun PNG, calque détachable ou masque de matière ajouté.
- Aucun contrôle de dimensions, d’alpha, de cadrage ou de fidélité possible.
- Aucun corps, vue ou gabarit déclaré compatible.
- Aucun état artistique `ready` ou `validated` créé.
- Aucun fichier du jeu, registre ou commit modifié par cette sous-tâche.

Le prompt conservé est `Jungle_Hunter_V5_biomask_prompt.txt`. Le journal détaillé est `Jungle_Hunter_V5_biomask_generation_log_2026-12-11.json`.

## Suite proposée

Conserver le besoin artistique ouvert et poursuivre la vérification des contrats de raccord : un masque reste le même modèle logique, tandis que son dessin dépend du corps et de la perspective. Le réemploi d’un PNG existant doit s’appuyer sur une compatibilité revue ; sans cette preuve, une adaptation reste à produire et ne doit pas être simulée par un étirement automatique.

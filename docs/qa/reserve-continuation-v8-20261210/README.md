# Réserve V8 — preuves récupérées et publication

## Portée des résultats

Les rapports bruts conservent **684 assertions navigateur réussies et 76 captures**, réparties entre chasseur (183), art (383), admission (25) et terrain hybride (93). Aucun de ces quatre rapports ne déclare d’exception ou de ressource manquante imprévue. Ils décrivent des composants de production isolés avec leurs moteurs réels, leurs interactions et leur persistance. Les prérequis de campagne du banc chasseur et son refus de confirmation injecté restent déclarés dans son rapport ; ils ne sont pas présentés comme un parcours personnel complet dans GameClient ni une véritable panne du writer.

Les 12 tests Node, 24 contrats d’inventaire, résultats TypeScript et lint restent dans `quality-proofs.zip`, avec les échecs et candidats intermédiaires conservés. Le typage ciblé ne remplace pas la qualification globale distante.

## Archives originales

| Archive | Octets | SHA-256 |
| --- | ---: | --- |
| `browser-proofs.zip` | 28 390 019 | `eded6d64d83b1fa2bf3ab6c28cccb89daff8b796923aa07fdae8a5b0d1e6fcbe` |
| `quality-proofs.zip` | 2 922 743 | `0cc749720892e5bc62c7286b36fababd6aded444f0114dec714b2b3cb7a7b865` |

Le premier ZIP est transporté sans modification sous forme de 38 segments dans [browser-proofs](browser-proofs). Chaque segment a sa taille et son empreinte dans le manifeste. Après téléchargement du dossier complet :

```sh
python docs/qa/reserve-continuation-v8-20261210/reassemble-browser-proofs.py
```

Le script écrit un nouveau `browser-proofs.zip`, vérifie l’empreinte globale, les CRC, les empreintes des membres et les 76 PNG. Il refuse d’écraser un fichier existant. Les deux captures directement consultables sont [le filet en action](desktop-live-net-decision.png) et [le grand gabarit à 320 pixels](mobile-320-largest-body.png).

## Raccord des preuves aux sources

La source locale `5654cc12` et la source GitHub `1a7567e4` partagent exactement l’arbre `f123495dbd7f32e4ce8e9bb2789aa9dbdd0b6e9a`. Les anciens identifiants des reçus ne sont pas réécrits. La [correspondance de commits](../current-integration-20261208/publication-recovery.json) explique les nouvelles identités Git et les documents rédigés après récupération.

[La relecture des empreintes](recipe-input-coverage-recovered.json) compare les données originales des quatre rapports au blob officiel d’inventaire : **1 441 chemins distincts, aucun manque, aucune différence**. Elle ne remplace pas les dates ni les SHA de travail enregistrés par les recettes et ne prétend pas avoir réexécuté ces recettes.

## Inventaire et admission

Le [dossier courant](../current-integration-20261208/README.md) contient le JSON officiel exact de 7 103 entrées, le reçu local brut resté `CANDIDATE_GENERATED_NOT_ADMITTED`, les journaux et la décision d’admission distincte. Les neuf fichiers remplacés de l’ancienne admission sont archivés par leurs blobs Git inchangés.

Le reçu final a été récupéré depuis la ligne `ASSET_RUNTIME_CANDIDATE_RECEIPT` du journal original puis vérifié contre son SHA Git connu. L’inventaire final a été récupéré depuis le candidat intermédiaire original et les trois différences réelles ; taille, SHA-256 et SHA Git correspondent exactement à la version finale vérifiée avant interruption. La matérialisation et les journaux ont également leurs SHA Git d’origine. Les rapports finaux locaux de relecture qui n’ont pas été récupérés ne sont pas recréés sous leur ancienne identité : des revues de récupération explicitement bornées les remplacent pour cette publication.

## Limites

Cette récupération ne constitue ni une nouvelle recette, ni un nouveau run du générateur, ni une certification artistique. Les 156 dettes graphiques restent ouvertes. Les contrôles complets, la fusion et le déploiement se vérifient sur la [PR #314](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/314/checks).

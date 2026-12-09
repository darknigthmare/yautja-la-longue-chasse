# Backpack Feral Camo Reveal · raccord V253

## Comportement

Le catalogue des pièces permet de **porter ou retirer le backpack magnétique Feral Camo Reveal**. La sélection passe par les callbacks réels du catalogue et le brouillon de la Forge ; elle se confirme, s’annule et se recharge avec la sauvegarde existante. Le choix reste un accessoire cosmétique du slot `dos` : il ne débloque aucune arme, aucun inventaire, aucune capacité de camouflage ou de soin.

Le montage utilise le torse comme propriétaire. Le backpack suit donc la posture, l’inclinaison, le retournement et l’échelle déjà résolus pour le chasseur. Les rotations des bras ne déplacent pas son attache. Il se dessine derrière l’anatomie et les dreads, dans le rig DOM, le Canvas de chasse et celui du Homeworld. Le préchargement monté inclut son image exacte.

Sur un corps modulaire, porter Feral masque le précédent module `backpack` sans effacer ses pièces sauvegardées. Le retrait le révèle à nouveau. Choisir explicitement un backpack modulaire valide remplace le choix Feral ; un identifiant de pièce invalide ne l’efface pas. Le fourreau Golden Angel et son état d’épée restent indépendants et peuvent coexister avec ce backpack.

## Source et repère de travail

| Élément | Valeur conservée |
|---|---|
| Référence officielle | `v185-feral-prey-screen-dos-feral-camo-reveal-backpack-magnetique` |
| Image existante | `/assets/produced-arsenal/feral-backpack-camo-r2.png` |
| ID de l’image | `feral-backpack-camo-r2` |
| Dimensions | 1 024 × 1 536 pixels |
| SHA256 | `d51a8e462186f275f84829fc8787f23b57539b5d5b1b4f26e622216cd586e6d7` |
| Repère du dessin | Centre du disque supérieur visible, `(510, 373)` |
| Statut artistique | `generated-unvalidated` ; `not-certified-1-to-1` |
| Montage | `working-registration` ; torse ; profondeur `-9` |

Le [manifeste](../app/game/data/feralBackpackV253.json) conserve la provenance [NECA Feral Camo Reveal](https://store.necaonline.com/products/prey-ultimate-camo-reveal-feral-predator-scale-action-figure-2024-con-exclusive), l’empreinte des octets et les limites du raccord. Aucune nouvelle image n’est produite ou substituée. Une vérification d’identité exige l’ID, le chemin, les dimensions, le SHA et l’identifiant officiel exacts.

Le repère `(510, 373)` désigne une forme **visible sur le dessin**. Il ne prétend pas identifier une fixation aimantée cachée. La source possède une seule vue arrière ; son reflet de côté et sa transformation uniforme ne produisent pas de nouvelles perspectives. L’échelle locale dépend de la distance épaule–bassin du corps déjà résolu ; elle reste uniforme afin de conserver les proportions de l’image. Ce raccord ne certifie pas une fusion artistique 1:1 pour chaque anatomie.

La faible bordure alpha extérieure est exclue par un rectangle de détourage. Le contrôle pixel vérifie que les **743 215 pixels dont l’alpha atteint au moins 128** restent tous à l’intérieur ; le PNG lui-même est inchangé.

## Camouflage et chargement

Le calque n’impose aucune opacité. Canvas conserve l’alpha du propriétaire, et le composant DOM hérite de son conteneur. Les tests de la chasse exécutent les branches réelles avec l’alpha de l’acteur ; la recette navigateur compare aussi les pixels du backpack sous un alpha propriétaire de `0,27`. Cette dernière vérification porte sur la présentation ; elle ne simule pas toute la capacité de camouflage en jeu.

L’ancien backpack modulaire masqué ne fait plus partie des ressources exigées pour ce rendu. Son absence ne doit donc pas provoquer un retour trompeur à l’anatomie native. Le préchargement du cavalier attend l’image Feral sélectionnée, conserve ses dimensions et garde le mécanisme de reprise existant.

## Vérification

La suite dédiée [`tests/feral-backpack-v253.test.mjs`](../tests/feral-backpack-v253.test.mjs) couvre l’identité des octets, le détourage, les identifiants invalides, la sélection/retrait/persistance, la coexistence Golden, l’alpha du propriétaire et la restauration de Canvas en cas d’erreur. Ses **7 tests passent**, dont **1 400 combinaisons anatomie/pose/orientation/échelle** sur les 49 corps modulaires et le rig natif ; l’écart maximal du repère est de **8,04 × 10⁻¹⁴ pixel**. Cette précision mesure le calcul du repère, pas la fidélité artistique. Le [reçu](../production/freeroam-continuation-v253/feral-backpack/unit-tests.json) et le [journal](../production/freeroam-continuation-v253/feral-backpack/unit-tests.log) conservent l’exécution. Le [lint ciblé](../production/freeroam-continuation-v253/feral-backpack/lint.json) passe également.

La recette [`scripts/qa-feral-backpack-v253.mjs`](../scripts/qa-feral-backpack-v253.mjs) utilise le **vrai `HunterPieceForgeV146`**, le catalogue et leurs callbacks. Elle contrôle le brouillon, l’annulation, la confirmation, le retrait, le rechargement, Golden et le retour du backpack Hornhead précédent. Ses comparaisons de pixels portent sur Feral natif, Spiked Tail et Hornhead, quatre poses et deux orientations. Deux parcours complémentaires passent par les contrôles du vrai Forge : profil Assassin vers corps Spiked Tail, puis corps modulaire vers référence PHG Viking. Ils contrôlent l’identité et les proportions de monde après confirmation/rechargement.

Chaque tentative conserve son propre rapport. Le fichier `browser-report.json` à la racine du dossier de preuves n’est publié par la recette qu’en cas de réussite. Les empreintes de ses dépendances et des renderers centraux doivent être identiques avant et après la capture. Les captures n’attestent ni les autres vues artistiques manquantes ni l’ensemble des parcours du jeu complet.

La [recette complète réussie](../production/freeroam-continuation-v253/feral-backpack/browser-report.json) passe **6 scénarios et 25 cas de pixels**, sans erreur JavaScript ni ressource manquante. Les empreintes de **596 fichiers source** restent identiques pendant la capture. L’écart maximal entre le composite réellement dessiné et le composite attendu avec l’ordre dorsal est de **3 unités de canal prémultiplié sur 255** ; celui du repère DOM est de **4,02 × 10⁻¹⁴ pixel**.

| Corps et contexte | Cas mesurés | Pixels forts du backpack exposés hors du corps |
|---|---:|---:|
| Feral natif, quatre poses/deux orientations | 8 | 206 à 271 |
| Spiked Tail frontal, quatre poses/deux orientations | 8 | 0 |
| Hornhead, quatre poses/deux orientations | 8 | 88 à 154 |
| Feral natif en course, alpha propriétaire `0,27` | 1 | 254 |

**Le Spiked Tail frontal occulte entièrement le contour fort du backpack.** Le test conserve ce résultat : la source isolée est dessinée, son repère est correct et le composite correspond à son placement derrière l’anatomie. Le backpack n’a pas été décalé à l’extérieur du dos pour le rendre artificiellement visible. Les bords translucides et les zones partiellement couvertes restent soumis au composite mesuré. Ce constat ne valide aucune nouvelle perspective arrière ou latérale.

Les parcours d’identité montrent que le profil Assassin cède au véritable corps Spiked Tail choisi dans la collection : le gabarit historique `super` reste, mais le profil Assassin est retiré et l’échelle de monde revient de `1,46` à `1,18`. Le choix PHG vide conserve ce corps ; sélectionner Viking retire le kit modulaire et restaure le gabarit natif Super associé, dont la fidélité à Viking reste provisoire. Confirmation puis rechargement conservent ces choix et les couleurs/équipements.

Les captures [Hornhead](../production/freeroam-continuation-v253/feral-backpack/attempts/2026-12-09T08-26-42-981Z/observations-hornhead-left.png), [alpha du propriétaire](../production/freeroam-continuation-v253/feral-backpack/attempts/2026-12-09T08-26-42-981Z/native-run-owner-alpha-027.png), [Spiked Tail après Assassin](../production/freeroam-continuation-v253/feral-backpack/attempts/2026-12-09T08-26-42-981Z/forge-assassin-to-spiked-tail.png) et [référence PHG Viking](../production/freeroam-continuation-v253/feral-backpack/attempts/2026-12-09T08-26-42-981Z/forge-phg-viking-native-proxy.png) ont été inspectées. Le rig DOM de cette fixture montre le visage sans masque ; le Canvas de traversée conserve son comportement actuel de masque porté. Ces panneaux vérifient le raccord dorsal et l’identité du corps, pas l’égalité du visage ou la transparence composite de tous les calques.

Les tentatives antérieures sont conservées : navigation via hôte virtuel, chargements Git initialement froids, sélecteur de label trop strict et hypothèse erronée d’une exposition obligatoire sur le corps frontal. Le passage au serveur local, le préchargement ciblé des blobs et la correction de ces hypothèses de recette n’ont modifié aucun PNG ou montage pour forcer un résultat. Le délai de disponibilité reste de 60 secondes ; aucun fichier manquant n’est ignoré.

## Ressources exactes encore ouvertes

Le [suivi des neuf références signalées en V251](../production/freeroam-continuation-v253/feral-backpack/remaining-exact-source-followup.json) conserve les identifiants et empreintes des dix images déjà repérées. Golden a été raccordé en V252 ; Feral backpack l’est en V253. **Sept références exactes restent ouvertes** : Jungle et City wristcomputers, main mécanique Lasershot, blast du canon City, bouclier Feral replié/déployé et dispositif médical Feral. La présence d’un PNG ne suffit pas à définir son propriétaire, sa commande, sa pose et ses pièces articulées.

Le dispositif médical appartient au chantier de soins existant : `PlayerState.medicompTreatment` dans `HuntCanvas.tsx`, phases `preparation` et `application`. `huntFieldPresentationV112` possède les actions de dépeçage/récolte, pas le Medicomp. Aucun second système de soin ni gadget de ceinture n’est créé ici.

Le ledger du catalogue distingue maintenant **44 références d’arsenal, 6 références modulaires et 1 accessoire dorsal**. Il conserve **250 références à produire ou relier** ; les sept références ci-dessus sont incluses dans ce reste. Le classement d’une source comme raccordée ne modifie pas son statut artistique non validé.

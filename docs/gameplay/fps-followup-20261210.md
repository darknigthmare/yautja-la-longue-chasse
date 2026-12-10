# Suite FPS ciblée — 10 décembre 2026

Base : `f92ec49e`, branche `feature/fps-continuation-20261210`, PR 323. Le [bilan déjà qualifié](fps-native-20261210.md) reste celui de ce commit et n'est pas réécrit. Cette suite applique trois priorités de la [bible FPS](../MODE_FPS_YAUTJA.md) ; elle n'annonce pas un portage de toutes les fonctions de la franchise.

État final : **298/298 tests ciblés dans 26 fichiers, 17 contrôles UI uniques réussis et 40 PNG bruts ; build, types et lint réussis**. Les preuves appartiennent à `production/fps-followup-20261210/` et ne réétiquettent pas la recette de `f92ec49e`. Le saignement est vérifié par moteur, sans recette UI de blessure annoncée. Le poison reste absent.

[Qualification agrégée](../../production/fps-followup-20261210/qualification.json) · [attestation des sources](../../production/fps-followup-20261210/source-attestation.json) · [revue visuelle limitée](../../production/fps-followup-20261210/visual-review.json) · [preuve du correctif CSS](../../production/fps-followup-20261210/css-overlap-fix.json) · [manifeste des artefacts](../../production/fps-followup-20261210/artifacts.json). Le dossier conserve 40 PNG bruts, sept sélections et quatre références de départ ; ces références ne sont pas des contrôles supplémentaires.

## Bilan et preuves

| Contrôle | Résultat et preuve |
| --- | --- |
| Régressions ciblées | **298/298, 26 fichiers**, aucun échec ni test ignoré. [Commande exacte](../../production/fps-followup-20261210/regressions-command.txt) et [log](../../production/fps-followup-20261210/regressions.log). |
| Build source | `npm --ignore-scripts run build` : sortie zéro, après l'ajustement CSS final. [Résultat durable](../../production/fps-followup-20261210/source-build-result.json) et [log](../../production/fps-followup-20261210/source-build.log), `changedInputs:[]`. |
| Types et lint | Sorties zéro après build/CSS : [typegen](../../production/fps-followup-20261210/typegen.log), [typecheck](../../production/fps-followup-20261210/typecheck.log) et [lint](../../production/fps-followup-20261210/lint.log). |
| Clan natif | **6 contrôles**, 14 PNG. [Rapport](../../production/fps-followup-20261210/clan-final/followup.json). |
| Campagne native | **6 contrôles**, 14 PNG. [Rapport](../../production/fps-followup-20261210/campaign-final/followup.json). |
| Îles après correction CSS | **5 contrôles**, 12 PNG. [Rapport](../../production/fps-followup-20261210/isles-final/followup.json). |

Les rapports UI portent `PASS_TARGETED_UI_VISUAL_REVIEW_SEPARATE`, `technicalPass:true`, sans erreur JavaScript/HTTP/asset ni changement de leurs sources/assets pendant les lots. Les six contrôles de chaque hôte natif ont été conservés sur leurs graphes de dépendances inchangés : ils n'importent pas le CSS des Îles. Les cinq contrôles des Îles ont été rejoués après correction de leur pastille qui recouvrait la ligne laser ; l'ancien [lot bloqué visuellement](../../production/fps-followup-20261210/isles-superseded-overlap/followup.json) reste distinct. Les reprises ne sont pas ajoutées au total de **17 contrôles uniques**.

Les parcours natifs vérifient le pointeur décentré, le cycle réel ×1/×2/×4/×1 sans déplacement ni variation de stock, la molette seulement dans son contexte autorisé, la visée/tri-laser et les seules lectures issues de l'état natif, le retrait du masque puis le retour classique sans interception de sa molette. Les Îles vérifient optique, poste, laser et distance réellement intersectée sans verrouillage inventé, retrait du masque et résultat navigateur de la demande réelle de capture de pointeur. Ces parcours ne prétendent pas qu'une nouvelle cible a nécessairement été verrouillée ou qu'une mission complète a été gagnée.

## Périmètre et état de départ

| Priorité | État observé à la base | Travail de cette suite | Preuve à produire |
| --- | --- | --- | --- |
| Labels et volumes du passage | À Cinder, trois « RELEVÉ » lointains se chevauchaient ; une plateforme pouvait former une bande pleine | Réalisé : labels groupés/bornés et faces des solides natifs séparées | Tests de projection ; relecture limitée des vues Cinder ×1/×4 : callouts distincts, faces ombrées, mains fixes |
| Optique et ciblage natifs | HUD commun présent ; acquisition et lasers déjà natifs, zoom limité aux Îles | Réalisé : optique native ×1/×2/×4, visée manuelle et télémétrie de laser/acquisition/distance | Raccords, tests et 17 contrôles UI ciblés ; pas de certification de tous les cas de combat |
| Effets de modèles dans les Îles | Le natif possède le saignement du katana ; les Îles ne le portaient pas | Réalisé : fonctions partagées et confirmation par dégâts réellement appliqués, sessions model-aware seulement | Huit tests moteur + quatre retours boss et parités ; pas de preuve UI du saignement |

Le passage natif reste en perspective 2,5D, sur ses vrais axes X/Y. Son fond est une illustration 2D : le monde projeté et le mémorial sont réellement agrandis par l'optique, sans reconstruction 3D complète de cette illustration. Les Îles restent le terrain 3D existant. Les restrictions d'admission, l'exception Cinder, la reprise native et le caractère transitoire des vues restent ceux de la livraison précédente.

## Lisibilité des lieux

Le layout retient au maximum six boîtes, dans deux colonnes disjointes entre 42 % et 60 % de la hauteur d'écran, par profondeur croissante. Les repères de même intitulé/couleur, proches à 2,2 tailles de fonte écran, sont regroupés avec un multiplicateur dérivé ; le surplus de repères distincts devient « N REPÈRES ». Chaque groupe conserve ses membres, leurs vraies ancres et leurs profondeurs dans ses données. Les traits rejoignent les points projetés et sont coupés au viewport si nécessaire ; une ancre hors champ reste complète dans les données.

Le renderer ne crée ni repère, ni détection, ni nouvelle règle d'occlusion : il présente les marqueurs fournis par l'hôte. Il ne leur ajoute aucune interaction ou information cachée. Le choix de ce qui est connu et visible reste celui du capteur et de la mission.

Les volumes représentés proviennent des plateformes solides natives : position X/Y, longueur et épaisseur réelles. L'extrusion de présentation vaut ±80, ou ±115 pour un solide haut d'au moins 96 unités ; elle ne crée pas un axe Z jouable. Dessus, front, dessous et côtés sont séparés, le dessous est visible au-dessus de l'œil et les faces sont triées par leur profondeur. La découpe utilise les plans proche 24/lointain 2 800 et le viewport, sans fabriquer une face de fermeture au plan de coupe.

Les faces gardent `palette.ground`, avec un voile noir original de lisibilité de 24 % au front, 42 % sur les côtés et 64 % dessous ; le dessus n'a pas de voile. Les arêtes reprennent la palette native. Aucun nouveau matériau ou éclairage canonique n'est annoncé. [Diagnostic de projection](../../production/fps-followup-20261210/native-projection/projection-diagnostics.json) et [révision palette/ombres](../../production/fps-followup-20261210/native-projection/palette-shadow/verification.json).

La relecture de l'intégrateur sur les vues Cinder ×1/×4 constate l'agrandissement réel du mémorial, des callouts distincts et les faces natives ombrées, tandis que les mains restent fixes. Cette acceptation porte sur ces images ; elle ne qualifie pas tous les niveaux ou angles. Les espaces et dispositifs non cartographiés restent refusés selon les règles existantes. Monde, collisions, objectifs et sauvegardes ne sont pas modifiés par ce layout.

## Biomask : information et perception

La [référence culturelle sur la perception](../campagne/culture-yautja/PERCEPTION_ET_FAUSSES_PISTES.md) distingue ce qui est visible, ce que le capteur rend perceptible et la conclusion du personnage. Le manuel d'[AVP Classic 2000, équipement du Predator](https://cdn.akamai.steamstatic.com/steam/apps/3730/manuals/Aliens%20Versus%20Predator%20Classic%202000%20Manual.pdf#page=7) atteste zoom et modes de vision dans cette édition ; les valeurs ×1/×2/×4 et les glyphes de La Longue Chasse restent des choix d'adaptation.

Le contrat réalisé est le suivant :

- Zoom natif : facteur réel ×1/×2/×4 de focale, valeur par défaut ×1 ; bouton et molette seulement en FPS actif, masque porté et hors pause. Retirer le masque ramène ×1. Le zoom change la projection et sa conversion inverse de visée, sans augmenter portée physique, vitesse d'acquisition ou dégâts.
- Visée manuelle : le pointeur FPS fournit réellement le réticule et la direction, même sans maintien de l'action de visée. Aucun choix automatique d'une cible voisine ne remplace ce rayon. Charge et verrouillage restent soumis au maintien de l'action native.
- Laser : le HUD reçoit l'activation réelle de visée, masque porté et hors brouillage, et les couleurs/intensité fournies par l'hôte. Les trois points de désignation au réticule ne constituent pas un verrouillage.
- Acquisition : le HUD reçoit `plasmaLock`, sa progression native de 0 à 1 et son point réellement projeté à l'écran. Il ne possède aucun chronomètre d'acquisition ; un état invalide, incomplet ou hors écran ne produit pas de verrouillage. Le masque, le verrou énergétique, la portée, la visibilité thermique et les obstacles restent autoritaires. Les Îles ne fournissent pas de verrouillage absent de leur simulation.
- Distance : le natif utilise le corps réellement acquis/visible et la convention de design **40 pixels pour un mètre**. Les Îles ne fournissent une distance que pour une vraie intersection de terrain ou cible ; la borne maximale du rayon n'est pas présentée comme une mesure. Cette convention n'est pas une dimension canonique.
- HUD : `aimDistance` est prioritaire sur l'ancienne portée et `null` efface la lecture héritée. Charge/chaleur à `null` n'affichent pas un canal non mesuré. Les trois styles originaux, masque retiré, brouillage et réserves d'interface conservent leurs règles. Aucun identifiant secret, PV de cible, espèce ou diagnostic physiologique n'est ajouté.

Les états de vue, zoom et verrouillage ne deviennent pas des droits d'équipement ou un nouveau format durable de campagne. La recette doit vérifier masque retiré, obstacle, pause/reprise et passage d'une vue à l'autre. Le zoom conserve un facteur ×1 par défaut dans les anciennes constructions de caméra.

## Blessures de modèles : contrat partagé

L'audit initial de `systems/weaponModelGameplay.ts` ne trouve qu'un profil `bleeding`, pour `samurai-katana-phg` : **3 dégâts par impulsion, intervalle 1 s, durée 4 s, trois entailles au maximum**. Ces nombres sont un équilibrage de La Longue Chasse. Aucun profil de poison n'est présent dans ce contrat initial ; un nom d'arme ou une référence sous licence ne suffit pas à en inventer un.

Dans la chasse native, l'application suit une baisse effective de santé sur une cible encore vivante, après contact de lame, hors lancer. Le modèle est celui du swing déjà engagé. `applyWeaponBleed` renouvelle la durée sans retarder la prochaine impulsion d'une blessure identique ; `tickWeaponBleed` borne les impulsions à la durée authored. La blessure appartient à la cible, pas à l'arme actuellement sélectionnée.

Le portage des Îles utilise `confirmIslesWeaponHitV268(state, hit, { accepted, healthBefore, healthAfter, active?, dead? })`. Un swing non lancé du katana crée un candidat figé cible/arme/modèle et un `bleedContactId`. L'hôte le confirme une seule fois après acceptation, baisse effective de HP et cible survivante/active. Les boss fournissent le retour de leur vrai corps indexé ; parts, états de tenue et choix ne sont pas convertis en corps fictifs.

Les règles réalisées sont :

1. Une simple requête de hit, une garde ou un refus d'hôte sans dégât ne créent pas d'entaille.
2. `applyWeaponBleed` et `tickWeaponBleed` natifs utilisent les secondes de simulation. Pause, cible inactive et santé du joueur à zéro figent l'effet ; un rendu supplémentaire ne produit pas de seconde impulsion.
3. La blessure reste après changement d'arme/vue. Expiration, cible absente/morte et retour létal la purgent, sans seconde mort ni attribution.
4. Les impulsions suivent `out.hits` avec `status:"bleeding"`, arme `sword`, mêlée et aucun contrôle de mouvement ajouté ; elles ne créent pas une nouvelle blessure par récursion. L'hôte applique les dégâts normalement.
5. `weaponBleeding` et `pendingBleedContacts` sont des états live optionnels, créés seulement avec `modelSelections`. Sans option, aucun champ ou effet n'est ajouté aux anciennes sessions. Les parités déterministes de 4 800 pas d'équipement et 720 pas de boss restent des preuves moteur, pas des images rendues.

Le poison reste **hors réalisation annoncée** tant qu'un profil, sa provenance, ses conditions et sa voie partagée ne sont pas explicitement décidés. Le portage du saignement n'atteste pas celui des drones, boucliers, réseaux, brûlures ou autres effets.

## Portée de la qualification

| Contrôle | État de cette édition |
| --- | --- |
| Contrats des nouvelles API | Implémentés et gelés par leurs propriétaires |
| Tests ciblés des modules | Projection native : 23 ; HUD : 15 ; saignement : 8 + retour boss : 4, réussis selon leurs auteurs. Ces nombres ne sont pas additionnés comme un bilan global |
| Parités de compatibilité | 4 800 pas équipement et 720 pas boss sans option identiques ; [preuve saignement/compatibilité](../../production/fps-followup-20261210/bleeding/README.md) |
| Régressions élargies | 298/298 cas ciblés dans 26 fichiers, périmètre de la commande liée ci-dessus |
| Build, types et lint | Sorties zéro sur les sources finales après correction CSS ; les logs antérieurs restent séparés |
| Recettes des hôtes et captures | 17 contrôles uniques et 40 PNG bruts ; vrais composants sous fixtures existantes, pas de qualification de GameClient entier ou de victoire complète |
| Revue artistique | Images nommées relues seulement ; aucune certification de toutes les prises, d'un appareil physique ou de fidélité 1:1 |

Les preuves précédentes restent historiques. Les dégâts différés sont qualifiés par tests moteur et retours HP des hôtes ; les 17 contrôles UI n'ajoutent pas une démonstration de saignement à l'écran. Le build source conserve la limite du prébuild partiel DLC/audio/biomes ; ce lot n'est pas une release complète et n'annonce pas les fonctionnalités encore absentes du catalogue.

# Jungle Hunter V6 — tentative ciblée de correction du dos

**11 décembre 2026 — aucune nouvelle image livrée.** Une seule tentative officielle `image_gen.imagegen` a été effectuée pour corriger les deux défauts observés du candidat arrière. Le service a refusé la sortie avec `moderation_blocked`, stade `output`, catégorie `other`, identifiant de requête `e3ef2435-90f0-483c-86d6-ea87491bad52`. Il n'a pas fourni de motif plus précis. Aucune relance ni autre fournisseur n'a été utilisé.

## Entrée et correction demandée

La cible était `public/game/assets/jh87-standard-v3/masters/JH87_B_equipped_blades_side_error.png`, RGBA de **1024 × 1536**, de **2 283 947 octets**. Son SHA-256 avant et après l'appel reste `078a298a88845a9af9942f7116d6dc2781aa953f938859b11e2068e22d9a5102`.

Le candidat montre les lames du mauvais côté anatomique. La demande conservait l'ordinateur sur l'avant-bras gauche et plaçait le boîtier de lames avec ses deux lames sur l'avant-bras droit. En vue arrière, le côté droit du porteur est à droite de l'image. Le canon devait rester sur l'épaule gauche, mais pointer vers l'avant du personnage, loin du spectateur placé derrière : aucune bouche de canon tournée vers cette caméra arrière.

L'identité, les proportions, la pose, le cadrage, les dreadlocks, la palette, la lumière et les éléments hors correction devaient rester ceux de la cible. Le prompt demandait la même toile et un fond réellement transparent. Cette opération ne devait pas retourner l'image entière.

## Références inspectées avant l'appel

- `sws_suit_final.jpg` : photos du costume de production, contrôle des côtés anatomiques.
- `sws_shoulder_cannon.jpg` : construction du canon et de son support.
- `sws_wristblades.jpg` : boîtier et paire de lames.

Ces images proviennent du [dossier de production de Stan Winston School](https://www.stanwinstonschool.com/blog/predator-30th-anniversary-behind-the-scenes). Leurs chemins locaux, dimensions et empreintes sont enregistrés avec le prompt exact dans [le journal JSON](art-back-review-v6.json). La cible existante a également été ouverte et inspectée avant l'appel.

Le guide de développement local, le chapitre culturel et sa fiche de relecture ont été consultés. Le guide externe `create-game-assets` épinglé par le projet n'était pas accessible avec le lecteur web ; les règles locales de provenance, de cadrage et de statut artistique restent appliquées.

## État après la tentative

Le chemin envisagé `JH87_B_equipped_v06_candidate.png` **n'a pas été créé**. Aucun PNG, calque détachable, masque de matière ou corps de référence n'est ajouté. Il n'existe donc aucun nouveau contrôle d'alpha, de dimensions, de latéralité ou de rendu en jeu. Le candidat arrière précédent est conservé sans modification, avec ses défauts documentés.

Aucun statut `validated`, aucune certification 1:1 et aucun `bodyRegistration` n'ont été attribués. Cette tentative ne relançait pas les variantes frontales ni les biomasques précédemment refusés.

## Suite

Conserver la correction du dos dans les besoins artistiques ouverts. La prochaine revue d'un nouveau candidat devra établir les deux côtés d'avant-bras, l'orientation réelle du canon, puis la cohérence du pack et des armures avec les vues voisines. Un succès technique de génération ou d'import ne suffira pas à valider ces points.

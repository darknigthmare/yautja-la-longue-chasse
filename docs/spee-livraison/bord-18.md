# SPEE 18 · Relever le pilote

## Marcher pendant le vol

Depuis le hangar, prends le **Vaisseau-mère**. Passe en vol libre, relâche les propulseurs rapides puis choisis **Passerelle à pied**. La relève est aussi disponible pendant un saut déjà engagé. Tu peux te déplacer dès ton arrivée près de la table. Le vaisseau poursuit sa trajectoire avec des commandes neutres. La relève ne choisit aucune destination.

Le plan du bord indique les distances à vol d’oiseau. En choisissant un repère, tu demandes un trajet dans les coursives. Tu peux l’interrompre en tournant la caméra ou en marchant. Les positions des cloisons, des meubles, des poutres et des portes du sas déterminent le passage. Le trajet peut donc être plus long que la distance affichée.

Au retour, choisis **Passerelle** puis presse **E** devant la table. Tu retrouves la vue de pilotage précédente. Le portail du hangar reste isolé pendant la relève. La navette, l’amarrage, les opérations de surface, les poussées rapides continues, les duels et les réparations en cours requièrent un pilote en poste.

Le changement de poste se fait directement entre le siège et la table. L’intérieur est un espace de marche continu. Les opérations à distance de la passerelle n’introduisent ni choix de route automatique ni téléportation vers une planète. La salle de guerre et les activités qui changent de mode nécessitent de terminer la relève.

## Fabriquer un renfort puis intervenir

1. Rejoins les **Machines**. Confie une plaque du bord au mécanicien. Le stock de départ contient deux plaques. La soute permet d’en ajouter depuis le fret des comptoirs. Garde une plaque pour le premier quart si tu souhaites aussi forger la bague.
2. La fabrication prend 14 secondes de simulation. Une seule demande peut être en cours. L’étagère contient trois renforts au maximum. Le départ d’une tâche débite la plaque. La fin de tâche dépose le renfort, y compris si tu es parti vers un autre poste.
3. Entre dans le **Sas**, éloigne-toi du seuil et mets le masque si nécessaire. Décompresse pendant six secondes. Les deux portes restent fermées pendant tout le cycle. Tu peux ensuite rejoindre le **Caisson extérieur**.
4. Installe le joint de secours. La première intervention consomme un renfort et ramène la durée de repressurisation à quatre secondes. Un second renfort permet de traiter la pièce la plus atteinte du vaisseau-mère. Le diagnostic suit son propre registre, indépendamment de la navette équipée.
5. Le dépannage rétablit une pièce à 60 sur 100. Le quai reste utile pour une remise en état complète. Sans avarie admissible ou en cas d’échec d’écriture du carnet d’avaries, l’intervention ne débite aucun renfort.
6. Reviens dans le sas. Lance la repressurisation puis traverse la porte intérieure. En cas de fermeture du jeu dans le sas, la reprise conserve le masque, la position, la phase du cycle et la pression. Pendant le cycle, ni le guidage ni la caméra ne peuvent traverser une porte verrouillée.

Le caisson est un compartiment de maintenance sous vide. La sortie libre sur la coque et les réparations en apesanteur restent à réaliser.

## Préparer une chasse

À l’**Armurerie**, les quatre sélecteurs correspondent à l’arme tenue, aux poignets, à l’épaule et à l’arme à distance. Le râtelier réutilise les modèles du jeu et affiche le chargement effectif. Un changement est pris en compte par la prochaine chasse. Les armes et les avaries conservent leurs registres de profil distincts de la sauvegarde de voyage.

Aux **Archives**, consulte les rapports remis, les reçus de fret et les cérémonies inscrites. Une partie neuve explique comment alimenter ces trois listes. Pour rejouer une cérémonie, retourne au cercle. La consultation n’accorde aucune récompense et ne transfère aucune prise.

La console des quatre coques de chasse s’appuie sur les accessoires de leur fiche. La coque classique reçoit les supports triangulaires, Wolf les commandes resserrées, Feral les leviers rotatifs et Kwei les montants angulaires. La passerelle du porteur et le hublot de la capsule conservent leurs instruments et leurs caméras. Le [chapitre précédent](bord-17.md) décrit le quart, la capsule et les comptoirs.

## Contrôles et références

- Les essais de parcours comparent la dérive du porteur quand le pilote reste assis et quand il marche. Ils contrôlent aussi un saut interstellaire avec reprise, les deux directions du sas et le refus des états incohérents.
- Le scénario navigateur `scripts/qa-spee-traversees.mjs` utilise les boutons du jeu, recharge la sauvegarde à l’armurerie, parcourt le plan au format 390 × 844 et reprend le pilotage. Les captures logicielles de la bible sont prises aux étapes du parcours.
- La bible du dépôt décrit les activités du bord dans `SPEE_Vie_Bord_V77.md` et les intérieurs dans `SPEE_NMS_Contenu_Vaisseaux_Interieurs_V120.md`. Les fiches SHL-01 à SHL-10, SHIPINT12-12 à SHIPINT12-19 et SHIPINT12-24 guident ces interactions. Le cycle de pression, le poste de réparation, les trajets de quart et leurs durées sont des choix de conception du jeu.
- Les dossiers de Yautja_Base référencés au point `efd7122041dd` documentent notamment les supports de trophées et les intérieurs visibles dans les œuvres. Les propositions en cours de relecture restent séparées des faits établis. La disposition des salles de ce vaisseau est propre au jeu. Les routines locales du personnel couvrent la maintenance, le service et le témoignage. Elles ne simulent pas encore un équipage complet avec des besoins individuels.

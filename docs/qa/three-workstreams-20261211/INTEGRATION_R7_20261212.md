# Reprendre une chasse et vérifier les raccordements

La [révision du jeu](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/1e6de52f55bd09998e2cdf5aeca743918fe9a369) prolonge le [premier bilan de campagne](INTEGRATION_72_20261212.md). Le [classeur](../../../production/BIBLE_CONTINUATION_20261210.xlsx) décrit 10 lots. Sur 246 exigences R7, 22 sont partielles et 224 restent à commencer. Aucun statut de clôture n’est attribué.

## Parcours à essayer

- Dans la jungle de Vey, relever un contact près d’une frontière et ouvrir la carte de pause. Le secteur conserve son point d’interrogation jusqu’à la visite. Comparer le dernier relevé au repère fixe après un second scan. [Guide des relevés](../../campagne/RELEVES_DE_SECTEUR_20261212.md).

- Dans les dix villages, ouvrir les quatre activités et vérifier qui donne les consignes. Interrompre puis reprendre une activité. Les 40 illustrations proviennent de la bibliothèque de gardes existante. [Postes villageois](../../campagne/POSTES_VILLAGEOIS_20261212.md).

- Au tribunal, transmettre une pièce, perdre le relais, puis comparer l’accusé chez le juge destinataire et chez l’autre autorité. La perte ne révoque pas la remise. [Registre du tribunal](../../campagne/approfondissement-systemique-20261207/SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md).

- En chasse, faire perdre un contact à une patrouille. Les agents affectés se répartissent les secteurs qu’ils peuvent atteindre et font rapport après vérification. [Radio](../../hunt-contact-radio-sys17-v1-20261210.md).

- Dans THE PIT, comparer l’admission d’un chasseur disponible et celle d’un chasseur déjà en mission. Essayer de réserver deux fois sa place, puis confirmer le retrait avant de recommencer. [Carrière](../../pit/carriere-premier-titre-20261212.md).

- Dans la vue subjective, comparer les directions et les dénivelés. Neuf planches fournissent 81 cellules d’ennemis. Les 72 poses de référence du premier lot restent suivies à part. [Vue subjective](../../MODE_FPS_YAUTJA.md).

- Sur `/dev`, utiliser le filtre et le clavier pour les dix postes de veille. Les marques de visite sont propres à l’exercice. La page regroupe 50 fiches, 50 guides et 23 jalons.

## Vérifications

Le [contrôle ciblé](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48984692554) rapporte 1193 tests Node réussis sur 1193 comptabilisés. Le workflow référence 105 fichiers de tests et 10 parcours de navigateur. Il contrôle aussi les types, la reproduction du classeur, le paquet natif et la mesure des planches. Certaines situations utilisent des sauvegardes préparées. [Détail](../current-integration-20261208/bible-continuation-20261210/source-1e6de52f/targeted-evidence.json).

Sur le [premier essai](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48981248570), 1 191 tests sur 1 193 avaient réussi. La réinscription immédiate dans THE PIT pouvait entrer en concurrence avec la libération de la place précédente. L’essai de carte dépendait de l’ordre des attributs HTML. La relance contrôle la réinscription quatre fois de suite et vérifie le dernier contact sans dépendre de l’attribut de style.

La recette de la réserve attend aussi la phase et la révision du panneau réel au retour. Après deux annulations, le budget du job `weapon-runtime` passe de 15 à 35 minutes. Le choix des essais et le parallélisme restent identiques. Les suites propres à la PR doivent confirmer ces deux changements.

Le [contrôle d’inventaire](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48984701175) couvre 8991 fichiers, dont 74 ajouts et 66 modifications. [Relecture indépendante](../current-integration-20261208/bible-continuation-20261210/source-1e6de52f/independent-review.json). Le classeur conserve l’état au moment de sa création. Les reçus ultérieurs sont archivés séparément.

Le parcours des Îles cible le canevas interactif. Les contrôles de couleurs relisent le reçu du 7 décembre avec les versions historiques des deux scripts. Les quatre archives de mesure d’origine n’ont pas été rééchantillonnées. La présence d’un fichier, la justesse visuelle et la validation complète sur matériel restent des vérifications distinctes.

## Branches

Les [écarts de branches](../current-integration-20261208/bible-continuation-20261210/source-1e6de52f/branches-20261212.json) sont calculés avant la publication. La révision f5e3425e de #323 est dans l’historique. Les apports de 4036b7c6 sont ciblés et les 214 fichiers de 8514df20 restent séparés. Les révisions de #319 après 37ffd256 ainsi que #330 et #331 ne sont pas intégrées entièrement. La PR doit passer ses contrôles sur sa propre tête.

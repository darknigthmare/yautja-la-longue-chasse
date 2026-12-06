# Références humaines H001–H100 — version 2.0

Le pack cumulatif `Yautja_100_Humains_200_Images.zip` fournit 100 profils adultes
fictifs, 100 portraits et 100 vues en pied. Sa version interne est **2.0** :
42 vues en pied ont été révisées pour rendre leur armement visible et le portrait
H046 a été corrigé. Les parties de 50 images ne sont pas importées séparément.

## Raccord dans le jeu

Le dossier de clan, rubrique **100 proies · fiches de conception**, présente les
deux images de chaque personne, son histoire et ses pistes de comportement.
Le registre `app/game/preserveHumanConceptsV36.json` conserve les 100 identifiants,
libellés de profil et armes préexistants. Il référence les PNG natifs sous
`public/game/imports/human-concepts-v2/`.

Ces images sont des références statiques. Les gestes, capacités et biographies
restent des éléments de conception ; ce raccord ne crée aucun corps animé,
personnage jouable ou comportement de réserve. Le catalogue ne modifie aucune
sauvegarde. Le pack des 22 humains acceptés au clan V6.1 constitue une autre
famille d’identités et ne remplace pas H001–H100.

## Sources et octets conservés

Le dossier [metadata](metadata/LIRE_MOI.txt) conserve les 251 fichiers JSON, CSV
et textes de provenance de la livraison. Leurs chemins d’images sont les chemins
relatifs de l’archive ; les images correspondantes sont distribuées depuis
le dossier public indiqué ci-dessus. La galerie HTML d’origine n’est pas activée.

Sur les 200 PNG, 20 possèdent déjà exactement le même blob dans le dépôt :
les vues en pied H076–H094 et la vue H004, anciennement nommée
`Artisan néolithique à l’obsidienne.png`. Leurs nouveaux chemins publics
réutilisent ces octets. Les 180 autres PNG constituent les pixels manquants
récupérés. Aucun PNG n’est ajouté en double sous ce dossier source.

Le [reçu complet](../../../production/archive-recovery-20261204/human-concepts.json)
trace les **452 membres** de l’archive, leurs empreintes SHA-256 et Git,
leurs destinations et les 20 correspondances antérieures. Le rapport de
vérification fourni par l’auteur reste un résultat historique ; il n’est pas
présenté comme une qualification actuelle du jeu ou une certification artistique.

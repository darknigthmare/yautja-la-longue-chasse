# Raid du relais — dossier de mandat, 2 décembre 2026

## Changement

Le raid d’action de la session de guerre possède un dossier contextuel à trois
rubriques : Objectifs, Équipement, Commandes. Le terrain reste le centre de
l’écran ; les explications et le profil importé se consultent dans le dialogue
natif partagé `ClanWarCommandOverlay`.

Les objectifs affichés proviennent de `warHeroActionMissionV116`. Leur état
vient uniquement de `run.checkpoint.snapshot.checkpoint.completedObjectives`,
avec filtrage des identifiants connus et refus des listes dupliquées ou
malformées pour cet affichage. L’interface nomme explicitement ce relevé
« dernier point durable » : il ne prétend pas suivre chaque trame du terrain
ni valider la reprise native. Un relevé illisible reste indisponible.

L’équipement correspond aux deux armes, aux deux équipements et à l’armure
réellement importés dans le mandat, avec leurs niveaux d’amélioration acquis. Les commandes sont produites par
`controlBindingsForContext` et `controlActionShortcut` avec le profil du
combattant, sans liste de touches supposée par défaut. La rubrique ajoute les
boutons de manette réellement remappés et distingue la visée/prise en bascule
du maintien selon les préférences importées.

## Propriété du terrain et des sauvegardes

Le composant `RunningWarHeroV116` conserve sa clé et son instance.
L’ouverture du dossier lui transmet seulement `enabled=false`, donc
`HuntCanvas.externallyPaused=true`. Aucun nouveau raid, nouveau chasseur ou
point de reprise synthétique n’est créé. La file native, les séquences,
l’appropriation terminale et les commandes de reprise/repli restent inchangées.

Le mécanisme existant de pause hôte du terrain appelle `onBlur` puis
`emitPersistence`. L’ouverture du dossier peut donc produire un véritable
checkpoint ordinaire et faire avancer la séquence ; cela ne doit pas être
confondu avec un remontage ou une modification de position. Le dossier ne
demande pas de suspension durable ni de remplacement d’archive.

Après fermeture, le terrain demeure dans sa pause native. Le joueur reprend
explicitement l’action avec son contrôle existant. Le dialogue partagé conserve
ses règles de focus, Échap et fermeture pendant une pause/section hôte cachée.

## Direction visuelle et lore

Encadrement métallique sombre, séparateurs fins, repères ambre et alerte de
purge rouge, commandes de taille tactile et rubriques adaptées à 320 px.
Aucun faux alphabet, portrait ou emblème de clan n’est ajouté. Le mandat reste
présenté comme un exercice original sur le terrain volcanique du jeu ;
aucune équivalence canonique 1:1 ni nouvelle validation artistique humaine
n’en est déduite.

## Vérification prévue pour le lot intégré

Les modifications de ce sous-lot portent uniquement sur
`ClanWarHeroActionV116.tsx` et son CSS. Aucun test ni navigateur n’a été
exécuté dans ce sous-lot, l’environnement d’exécution n’étant pas disponible.
La qualification doit être produite par la CI du lot intégré, sans attribuer
les preuves antérieures à ce nouveau rendu.

Parcours à contrôler dans le véritable Next GameClient :

1. Ouvrir un raid natif, relever run, référence du canvas, position et ressources.
2. Ouvrir « Consulter le mandat ». Vérifier le dialogue, le gel du même canvas
   et les états étiquetés comme dernier point durable.
3. Parcourir Objectifs, Équipement et Commandes ; vérifier les objets importés
   et au moins une touche réellement personnalisée.
4. Fermer avec Échap et par « Retour au terrain ». Vérifier le focus, le même
   run/canvas et l’absence de déplacement parasite ; reprendre explicitement.
5. Refaire à 390 et 320 px, puis pendant une pause hôte et après une sauvegarde.

Ces vérifications ne constituent pas une victoire complète jouée sur le raid,
un test multijoueur distant ou une approbation canonique.

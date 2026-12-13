# Biomask V4 — sons distants, objet exposé et reprise d’archive

## But de cette tranche

Continuer le cycle V1–V3 de la même pièce : mise en place, déconnexion,
retrait, vision native, dépôt, dégâts et récupération. Cette tranche ferme
un défaut TypeScript réellement rencontré dans le build V3, ajoute les
bruitages physiques distants des Îles et les impacts sur l’objet déposé dans
la chasse Canvas 2D, puis permet une résolution explicite de certaines
anciennes captures contradictoires.

Les recettes et limites vérifiées se trouvent dans
[le dossier de preuves V4](../../production/biomask-lifecycle-v4/README.md).
Les rapports V1, V2 et V3 conservent leurs résultats d’origine : un nouveau
passage ne transforme pas un ancien arrêt en réussite.

## Changements jouables

### Les autres chasseurs entendent les gestes physiques

Le déverrouillage, le souffle lorsqu’il existe sur le modèle, la manipulation,
les raccords mécaniques, la chute, la prise et les impacts de coque sont des
événements de scène. Ils se placent sur le rig ou au contact au sol et
réutilisent le bus effets et le panoramique de l’observateur. Le démarrage
du HUD et l’alarme électronique restent réservés au porteur.

Le réseau publie les événements du cycle de vie réel, indépendamment de
l’interpolation visuelle. Pause, interruption, changement de session,
départ et arrêt du composant libèrent leurs sons. Un arrivant, un retour
après pause ou un déverrouillage audio tardif ne rejouent pas l’historique.
Les limites de cadence, de durée, de pairs et de voix évitent de conserver
une file de bruitages périmés.

Contrat, filtres de variante et preuve des deux transports :
[sons physiques des Îles](isles-biomask-audio-v4.md).

### Le masque déposé peut recevoir un projectile

Dans `HuntCanvas`, la coque au sol est une cible physique distincte du corps.
Le moteur sélectionne la même image que le peintre natif, mesure une fois
ses bornes alpha, puis applique le même réglage de biomask et la même
matrice de pose au sol. Un masque modulaire utilise sa propre pièce.
Le propriétaire peut se tourner ou marcher sans déplacer ce contact.

Un projectile doit réellement traverser ce rectangle orienté. Une couverture,
un corps ou un dispositif antérieur prend le coup. Le dispositif postérieur
n’est pas détruit puis restauré : sa recherche est limitée à la première
collision possible avant toute mutation. Les règles existantes de récupération
et de retour des armes restent appliquées au point d’impact.

L’usure au sol utilise les points bruts du projectile. Elle ne réduit pas les
PV du propriétaire et n’enclenche pas un second retrait d’un visage déjà nu.
À zéro, la pièce demeure solide et récupérable. Le point de prise, l’identité
et l’intégrité restent dans le checkpoint. La récupération transfère cette
pièce une seule fois ; après le transfert, aucun collider fantôme ne reste
sur le terrain. La cadence de sauvegarde existante est conservée : chaque
impact ne déclenche pas une écriture synchrone supplémentaire.

Géométrie, règles d’égalité et limites :
[contact du masque au sol](biomask-ground-contact-v4.md).

### Une ancienne capture peut conserver la moindre intégrité connue

Lorsqu’une ancienne archive prétend disposer d’un masque plus sain que le
registre de campagne, la scène reste bloquée tant que le joueur n’a pas
confirmé la proposition. L’interface montre les intégrités et le résultat.
Une absence de mesure dans l’ancienne archive est présentée comme telle.

Le candidat conserve l’intégrité la plus faible, ouvre le véritable contrat
de sortie V2 et garde une copie immuable de l’enveloppe d’origine. Un masque
au sol reste à son contact enregistré. Une pièce perdue ne peut pas être
recréée par cette reprise. L’identité, le propriétaire, le départ, les
révisions et l’empreinte d’archive sont relus au moment de la confirmation.
Les états futurs ou opaques et les gestes historiques déjà en cours restent
conservés sans conversion automatique.

Le même writer de campagne doit confirmer l’écriture avant que Canvas soit
monté. Un quota ou une relecture incertaine conserve le candidat pour la
nouvelle tentative ; un rejeu de la même adoption n’ouvre pas une seconde
sortie. Les limites de taille de sauvegarde et de checkpoint ne sont pas
augmentées pour faire tenir la copie.

Contrat de confirmation et preuves des reprises :
[réconciliation des captures historiques](biomask-reserve-reconciliation-v4.md).

## Correction du build V3

Le journal Vercel du commit `8a535b4829800832c3a04e0e927c7f541200b87d`
signale une erreur `TS2352` dans `biomaskReserveCaptureV3.ts` : une valeur
JSON pouvait encore être convertie directement en rapport de sortie.

Le normaliseur utilise maintenant une variable terminale typée seulement
après le véritable garde `isBiomaskSortieReportV2`. Les validations de
propriétaire, de mission, de sortie, de pièce et de contrat restent en place.
Le journal de cet échec distant est archivé dans le dossier V4. La réussite
d’un contrôle TypeScript ciblé reste distincte d’un build Next complet.

## Fidélité et périmètre

- Les assets existants sont réutilisés sans modification d’image. Les réglages
  de chaque pièce et de chaque gabarit restent ceux du compositeur natif.
- Feral ne reçoit pas de durites ni de souffle classique ajoutés par défaut.
  Les recettes sonores sont les synthèses originales du jeu ; cette tranche
  n’apporte pas d’enregistrements de film.
- Le collider au sol est un rectangle serré sur les pixels visibles, transformé
  avec la pièce. Les trous transparents à l’intérieur de ce rectangle restent
  solides. Ce n’est pas une collision par pixel ni une géométrie 3D de la coque.
- Les dégâts de l’objet au sol sont raccordés à la chasse Canvas 2D. Les Îles
  conservent leur objet récupérable et leur présentation distante, sans nouveau
  canal de collision d’objet dans leur résolveur d’armes.
- Les durées, portées audio et seuils de dégâts sont des réglages de gameplay.
  Le contrôle automatique ne vaut pas validation artistique image et son 1:1.
- Le réseau reste coopératif. Les essais locaux des clients et du relais ne
  constituent pas une validation d’un service Supabase hébergé ni une mesure
  de performance sur les appareils des joueurs.

## Reproduire les contrôles

Les commandes exactes et les ressources utilisées sont conservées avec les
logs dans le dossier de preuves. Le checker
`scripts/typecheck-biomask-targets-v4.mjs` vérifie les diagnostics stricts des
fichiers explicitement nommés avec leurs vrais imports. Il conserve les empreintes
des textes effectivement chargés, les configurations et les options
effectives, puis refuse une modification concurrente. Il n’annonce pas un
contrôle global de toutes les implémentations résolues.

La recette Free utilise le vrai tir de PNJ, les commandes de récupération et
la vraie persistance du mode. La recette réseau V4 utilise le propriétaire
Node de production et un observateur `IslesMode` dans Chromium. Elle observe
les retours réels du canal de scène et les démarrages natifs Web Audio, sans
remplacer les sons ni l’horloge du moteur.

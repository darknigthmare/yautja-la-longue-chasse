# V272 — appui des mains, coupes synchronisées et capture sonore

## Résultat

Cette suite prolonge le contenu publié `da437b134abfc0c0a393d8d389785f9f7fb66f6d`
de la [PR #290](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/290).
Elle améliore les raccords du dépeçage et de l’extraction, la bande de capture
vocale, la stabilité de la caméra en pause et le routage des fluides V7.

Les corps suspendus, la traction à deux mains, la colonne articulée, la
conservation des prises, le sang bioluminescent Yautja et le médicomp restent les
systèmes existants. Cette passe ne crée ni nouvel inventaire ni récompense parallèle.

## Gestes de terrain

Les passes de coupe remplacent le mouvement périodique du poignet. Le dépeçage
comporte trois passes ; le crâne dispose de deux coupes avant le rangement de la
lame. Les prélèvements de peau, tissu et os ont leurs propres intervalles. La
durée de l’opération admise reste la référence : un outil usé étire les mêmes
gestes, sans multiplier les coups.

La main arrière vise maintenant son vrai point de paume sur le bord proche du
corps. L’accroupissement prend en compte les deux bras et les limites des jambes.
Les pieds restent posés, les segments gardent leur longueur et les proportions de
l’apparence chargée sont appliquées avant le calcul des contacts.

Pendant l’extraction du crâne, la main arrière se libère entre 38 et 60 % du geste.
Elle ne suit plus la tête tenue par la main avant. Si le contact est impossible —
bras trop court, cible trop près de l’épaule, ou limite de flexion d’une jambe —
elle conserve sa pose relâchée d’origine. Le jeu n’étire pas le bras et ne change
pas l’admission de l’action pour imposer cet appui.

Les doigts sont redessinés devant la poignée de l’outil, comme ils l’étaient déjà
devant le crâne tenu. La petite jauge superposée au corps est retirée ; le HUD du
rite conserve l’affichage de la progression. En mouvements réduits, les contacts
restent stables pendant les coupes, tout en conservant la levée lisible du trophée.

Détails et limites géométriques : [présentation du travail de terrain V272](hunt-fieldwork-presentation-v272.md).

## Sons et éclaboussures au moment du geste

Les effets traversent des marqueurs de l’opération réelle. Chaque coupe produit
son accent sonore et son petit jet au point d’incision. La séparation du crâne
ajoute un seul accent à 44 %, lorsque la lame est rangée et que la tête apparaît
dans la main. Aucun jet de coupe ne continue pendant la présentation de la tête.

Les graines des projections dépendent de l’identité de l’opération et du marqueur,
pas du nombre de peintures ou de la fréquence des pas de simulation. Le reçu de
prélèvement conserve son signal de confirmation unique. Une pause, une restauration
au même instant ou une interruption ne rejoue pas les marqueurs précédents.

Le profil de fluide utilise maintenant les catalogues V8 et V7. Les six plantes V7
produisent leur sève et conservent une signature végétale en vision. Les profils
humain, Yautja lumineux, Xénomorphe, synthétique et mécanique restent distingués.

## Biomasque et mimicry

La trace conserve le maximum des échantillons de chaque colonne : une attaque
brève entre deux points n’est plus perdue. Seuls les intervalles déjà atteints par
la lecture sont révélés. Le curseur de la fenêtre mobile reste à son bord
d’écriture ; le rail inférieur montre la progression dans la phrase entière.

Les glyphes suivent le temps du MP3, puis les 720 ms d’analyse déjà prévues. La
pause de l’analyse conserve l’empreinte fixe et sa progression. Les états d’attente
de données et de recherche dans le média sont visibles, avec pause et interruption
toujours disponibles. Le retour des données ne relance pas une écoute que le
joueur a mise en pause. Le contraste forcé a été vérifié sur une largeur de 390 px.

Un vrai manque de données a été provoqué en retenant les derniers octets du MP3
original côté serveur. Le navigateur a atteint environ 3,69 s sur 4,655 s avant
`waiting`, avec `readyState = 2`. Aucun faux événement de lecture n’a remplacé ce
contrôle. Les neuf parcours historiques du biomasque ont également été exécutés
à nouveau avec le code final.

Détails : [suite de capture sonore V272](biomask-audio-followthrough-v272.md).

## Médicomp et caméra

La charge, le soin, le cri douloureux et le rangement du médicomp gardent leur
contrat. Le défaut corrigé ici était un tirage aléatoire du décalage de caméra à
chaque peinture : la caméra changeait encore de position pendant la pause.
Le décalage dépend maintenant du temps de simulation et de l’intensité existante.
Il est identique à chaque peinture d’un instant figé et nul en mouvements réduits.

Détails : [régressions de caméra et de fluides V272](hunt-feedback-regressions-v272.md).

## Vérification finale

| Contrôle | Résultat |
| --- | --- |
| Tests Node ciblés | **296 réussis sur 27 fichiers**, aucun échec, aucune annulation, aucun test ignoré. |
| TypeScript strict | **8 fichiers modifiés contrôlés intégralement, 867 sources résolues, aucun diagnostic.** |
| ESLint | **15 fichiers, aucune erreur** ; un avertissement préexistant sur les vignettes de la banque vocale. |
| Chromium chasse | **20 contrôles, 115 ressources réelles**, aucune erreur de page ni ressource nécessaire absente. |
| Chromium biomasque | **4 nouveaux parcours et 9 régressions réexécutées**, aucune erreur de page ni ressource nécessaire absente. |
| Géométrie du travail de terrain | Personnage natif et **76 anatomies**, dans les deux orientations ; cas concrets de portée maximale, minimale et de limite de jambe. |

Les captures et rapports se trouvent dans
[`production/hunt-feedback-v272`](../production/hunt-feedback-v272/README.md).
Les contrôles navigateur utilisent le rendu et les réducteurs de production dans
des scènes dédiées. Ils ne constituent pas une partie complète de campagne,
un build complet de production ou une mesure comparative de performances.
La couverture géométrique de 77 corps n’est pas une validation artistique de
77 apparences. Les références Movie Screencaps et les guides externes épinglés
restent indisponibles ; aucune fidélité plan par plan au film n’est certifiée.

## Intégration parallèle

Le code vérifié descend de `da437b1`, qui contient la dépendance #267 jusqu’à
`1d5e4a0`. Pendant cette passe, la base de #290 a été modifiée extérieurement vers
`main`, et #267 a avancé à `e3222da`. Cette publication conserve la base courante
de la PR et n’importe pas ces changements après les contrôles.

Le lot V272 est publié comme descendant de la tête connue, avec contrôle de
concurrence et sans réécriture forcée. La réconciliation avec le nouveau lot de
#267 et avec `main` relève du chantier d’intégration ; les preuves de cette passe
ne sont pas attribuées à ces combinaisons non exécutées.

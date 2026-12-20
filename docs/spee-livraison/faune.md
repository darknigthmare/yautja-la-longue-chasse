# Verdant · Pistes croisées

Cette sortie reprend [l’annexe « Quand la piste se divise »](bible-spee-terrain.md). Deux brouteurs traversent le sentier de Verdant. Le premier porte une large bande claire sur le flanc. Le second, un peu plus petit, porte trois rayures. Le but est de rapprocher les marques au sol de l’individu que tu observes.

## Partir sur une piste

1. Pose-toi au centre de Verdant. Une fois à pied, garde le masque et appuie sur **N** ou sélectionne **Pistes croisées**. Sur manette, utilise le bas de la croix directionnelle. Fais ce choix avant de lire un indice classique. Pour conserver le [parcours de trois indices](pistage.md), utilise simplement **P**.
2. À la descente de la rampe, attends que les animaux s’éloignent un peu. Une empreinte dans la boue se trouve juste devant toi. Vise le sol à moins de 7 m et appuie sur **E** quand « Examiner la trace » apparaît. L’anneau se stabilise quand la marque est lisible.
3. Suis le secteur indiqué par le masque. Il représente la direction probable du pas lu. L’incertitude augmente avec le temps. À droite du tronc en sortant de la rampe, les deux pistes se rejoignent puis se séparent. Au croisement, cherche un autre appui pour retrouver une direction.
4. Ouvre **Échap → Lectures de terrain** pour comparer les deux hypothèses et retrouver l’heure du dernier cap exploitable. Les secondes sont comptées depuis le début de « Pistes croisées ».
5. Appuie sur **P** pour quitter le pisteur. Éloigne-toi de la rampe, vise le brouteur en vue directe à moins de 23 m et confirme avec **E**. Une observation à vue est possible dès le départ. Une marque seule ne confirme jamais l’identité.
6. Regagne la rampe et dépose le rapport au hangar. La borne distingue « Flanc clair » et « Dos rayé ». Elle indique une piste confirmée si au moins une des traces lues correspond à l’individu observé. Si tu renonces, coupe le pisteur, remonte à bord et quitte le sol avec **X**. La borne enregistre un retrait.

## Ce qui peut changer en chemin

Les brouteurs contournent le tronc, rejoignent des zones de pâture et s’évitent. En vue directe, une approche à moins de 6 m déclenche la fuite. Le camouflage réduit ce seuil à 2,5 m. Si le contact se perd derrière l’affût ou hors du champ de vision, le masque garde l’ancienneté du dernier contact. La vision thermique respecte les obstacles. Les animaux continuent de marcher et de laisser des marques hors champ pendant la reconnaissance à pied.

Une empreinte est déposée au premier appui puis tous les 1,65 m parcourus. Chaque marque conserve son auteur, son emplacement en mètres, son heure, son orientation et son support. La netteté diminue à chaque pas de simulation. Une lecture conserve la netteté et l’ambiguïté au moment de l’examen.

| Support simulé | Durée indicative par temps sec | Sous précipitations maximales constantes |
|---|---:|---:|
| Boue | 105 s | 21 s |
| Tiges couchées | 135 s | 87 s |
| Gravier | 55 s | 27,5 s |

Les durées sont des réglages de jeu. Le sol combine les tuiles de Verdant et des zones de gravier et de boue générées localement. Sous 24 % de netteté, la direction est perdue. Deux passages distincts distants de moins de 2,4 m peuvent aussi rendre la lecture incertaine. La boussole indique alors qu’il faut chercher un autre signe.

## Persistance et limites

La sauvegarde conserve les positions, les déplacements, les fuites en cours, les marques et les lectures. En pause ou hors ligne, l’horloge de la rencontre reste arrêtée. À la reprise, les deux trajectoires repartent du point acquis. La sortie se termine au dépôt du rapport.

Cette scène locale conserve jusqu’à 96 marques détaillées. Les marques effacées et les plus anciennes au-delà de cette limite alimentent des compteurs par individu et par quadrant. Le carnet garde jusqu’à 128 lectures, dont toutes celles portant sur des traces encore présentes. La vue de pause résume la dernière lecture de chaque piste. Aucune récompense de campagne, attribution d’honneur ou prise de trophée n’est associée à l’observation.

Les deux individus sont des modèles d’essai du pâturage de Verdant. Leurs comportements ne couvrent pas les espèces natives du registre V7.5 ni une population persistante entre expéditions. Le test à vingt animaux, la comparaison avec la vue 2D et les mesures sur matériel mobile restent ouverts.

## Vérification

`node tests/spee-wildlife.test.mjs` contrôle les dépôts, le croisement, la pluie, une fuite avec reprise sur 60 secondes, l’occultation en thermique, le refus de données incohérentes, la scène 3D et le retour avec ou sans observation. Les trois vues de contrôle Chromium sur Verdant ont été rendues hors ligne, à la rampe, au croisement et à la séparation des pistes.

# Chasse V274 — prises du médicomp et continuité des rites

## Résultat

Cette passe poursuit V270–V273 depuis
`11092e71109653d6bb04b65b05f2df04771b05cc`, dans la branche
`feat/hunt-rituals-mimicry-medicomp-20261208` et la
[PR #290](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/290).
Elle corrige la prise du médicomp, l'ordre de dessin des doigts, l'origine du
sang pendant un prélèvement sur corps suspendu et la libération d'un support
après effacement. Trois parcours supplémentaires vérifient la reprise du HUD
sonore avec les vrais MP3 du jeu.

Les quatre fichiers de production concernés sont `HuntCanvas.tsx`,
`medicompPresentationV270.ts`, `ritesOfHuntV77.ts` et `huntRitesRuntimeV77.ts`.
Le sang lumineux Yautja, les projections par espèce, les avant-bras suspendus
et les colonnes articulées ajoutés précédemment passent leurs régressions.

## Médicomp : la main prend réellement le boîtier

Le bras arrière visait auparavant le point d'appui avec son poignet. La paume
restait décalée de 4,29535 unités de scène à l'échelle 0,3. Le calcul inclut
maintenant le socket enregistré de la paume dans le second segment du bras.
Le point d'appui est partagé avec la vérification géométrique.

Pendant les phases où le soin est pleinement installé, la paume reste sur le
boîtier. Les transitions d'entrée et de rangement conservent leur progression.
Les doigts sont redessinés après le boîtier et la pince, avec les images et
couleurs sélectionnées du chasseur. Ce raccord s'applique au corps natif et
aux anatomies personnalisées.

Les trois nouveaux tests géométriques parcourent le rig natif et 76 anatomies,
les deux orientations, trois échelles et sept instants. Les preuves Chromium
ajoutent trois scènes réelles : natif à droite, anatomie avec bouclier à gauche
et natif à gauche en mouvements réduits. Chacune comporte six temps du soin.
Les quatre poses pleinement installées ont un écart maximal paume/appui de
`3,22e-13` unité de scène dans ces captures ; leurs pieds restent ancrés.

La pince revient dans le tiroir, disparaît avant la fermeture, puis les objets
portés retrouvent leur place. Les pauses conservent exactement l'image. Le
test observe un cri douloureux, une charge consommée et la santé attendue ;
les règles de soin, les marqueurs sonores et la durée existante ne changent pas.
Les temps affichés sur les planches sont des repères de simulation, arrondis
au pas de mise à jour, pas des mesures des plans du film.

Voir [le détail du contact](medicomp-contacts-v274.md) et les planches
[native](../production/hunt-feedback-v274/qa/medicomp-palm-and-fingers.png),
[personnalisée](../production/hunt-feedback-v274/qa/medicomp-custom-left.png) et
[en mouvements réduits](../production/hunt-feedback-v274/qa/medicomp-grip-reduced.png).

## Corps suspendu : le sang suit la séparation du crâne

Le jeu permet de prélever le crâne d'un corps suspendu. Sa tête est masquée
dès 44 % du geste, alors que l'émetteur de gouttes attendait auparavant la
validation finale pour passer au cou. L'image montrait donc un corps sans
tête dont le sang partait encore du point de tête.

Le rendu et l'émetteur utilisent maintenant la même décision : avant la
séparation, la goutte part de la tête ; pendant la levée, elle part déjà du
cou ; après validation, elle conserve ce point d'origine. Une interruption
avant validation retrouve l'anatomie et les règles existantes, sans accorder
un spécimen supplémentaire.

La [planche de séparation](../production/hunt-feedback-v274/qa/suspended-skull-drip.png)
provient d'un dépeçage, d'un portage, d'une suspension et d'un prélèvement
admis par les fonctions natives. Les trois gouttes observées sont émises à
environ 15 %, 61 % puis après la fin du geste. Leur origine correspond au
point attendu, avec zéro écart mesuré. Le cercle fin sert de repère de QA.
Pour mesurer cette origine, la fixture avance le rite sans intégrer ensuite
le vol des particules ; elle ne prétend pas mesurer leur trajectoire sur cette
planche. Les collisions et dépôts sont couverts par leurs contrôles distincts.

## Un support redevient disponible après effacement

Un corps effacé conservait son identifiant de support et bloquait le prochain
corps, alors qu'il n'était plus visible. L'effacement libère maintenant cette
attache. Le menu, l'admission, l'avancement et la restauration n'attribuent
plus de place à un corps effacé.

L'historique du rite reste conservé : suspension accomplie, témoins, horodatage
et reçus. Les anciennes sauvegardes valides qui retenaient cette attache sont
normalisées après leurs contrôles d'identité et de reçu. Elles peuvent être
restaurées même si ce support historique n'existe plus. Une sauvegarde qui
affirme un effacement sans son reçu reste rejetée ; l'entrée n'est pas mutée.

Les tests suivent deux vrais corps successifs sur le même support et la
restauration du résultat. Voir [le cycle de vie des rites](hunt-ritual-lifecycle-v274.md).

## Mimicry : reprise vérifiée avec le vrai son

Trois parcours Chromium supplémentaires passent avec la banque Congo et son
composant de production :

1. Une restitution échoue par HTTP 503, puis le réessai du MP3 d'origine efface
   l'avertissement et atteint la fin, sans modifier la fréquence enregistrée.
2. Le dernier extrait de la fréquence B est indisponible, puis redevient
   jouable ; les deux fréquences mémorisées sont conservées.
3. La source A attend réellement les derniers octets de son MP3 ; le passage
   à B fonctionne. La pause de B fige la trace, le rail et les glyphes. Libérer
   l'ancienne réponse A ne perturbe pas B ; la reprise explicite termine ses
   deux extraits.

Les événements proviennent du vrai lecteur audio. Le troisième cas établit
la stabilité de B après libération d'A, sans affirmer qu'une requête A annulée
arrive encore au composant. Aucun défaut nouveau n'a été confirmé dans ces
parcours : V274 ajoute leurs preuves sans modifier le HUD de production.
Voir [l'audit audio](biomask-audio-lifecycle-v274.md).

## Vérification de cette révision

Les preuves sont dans
[`production/hunt-feedback-v274`](../production/hunt-feedback-v274/README.md).

| Contrôle exécuté | Résultat |
| --- | --- |
| Tests Node ciblés | 318 réussis dans 32 fichiers, dont 8 nouveaux tests V274 ; aucun échec, abandon ou test ignoré. |
| TypeScript strict ciblé | 5 fichiers modifiés, 863 sources résolues, zéro diagnostic, zéro cible omise ou modifiée pendant le contrôle. |
| ESLint ciblé | 9 fichiers, zéro erreur et zéro avertissement. |
| Chromium, chasse native | 29 contrôles réussis, 115 assets, 620 empreintes de sources, aucune ressource manquante ni erreur navigateur. |
| Chromium, reprise audio | 3 parcours réussis, 9 assets, 20 empreintes de sources, aucune erreur JavaScript de page ; les HTTP 503 sont intentionnels. |
| Inspection visuelle | Trois planches de prise du médicomp, séparation du corps suspendu et trois captures de reprise/pause audio. |
| Capture animée de régression | 15 secondes muettes, 300 images à 20 images/s : dépeçage, prélèvement, hissage et suspension ; un reçu par opération. |

La vidéo a été régénérée sur les sources V274. Elle est identique à la preuve
V273 et n'illustre pas les nouveaux contacts du médicomp. La cadence d'encodage
ne constitue pas une mesure de performance. Les scènes utilisent les fonctions
natives exposées uniquement dans le bundle de QA. Aucun build complet,
parcours de campagne entier, essai Safari/iOS, profilage des FPS ou validation
artistique humaine de toutes les anatomies n'est revendiqué.

### Reproduction

La commande exacte des 32 fichiers de tests et celle d'ESLint sont conservées
dans le dossier `checks`. Les autres commandes sont :

```bash
YAUTJA_FEEDBACK_BASE_REF=11092e71109653d6bb04b65b05f2df04771b05cc \
YAUTJA_FEEDBACK_CHECKS_OUTPUT=/tmp/hunt-v274-checks \
node --max-old-space-size=3072 scripts/check-hunt-feedback-v270.mjs

HUNT_FEEDBACK_QA_OUTPUT=production/hunt-feedback-v274/qa \
HUNT_FEEDBACK_QA_VIDEO=1 node scripts/qa-hunt-feedback-v270.mjs

CHROMIUM_EXECUTABLE=/tmp/chromium \
BIOMASK_QA_OUTPUT=production/hunt-feedback-v274/biomask \
node scripts/qa-biomask-audio-v274.mjs
```

La capture animée optionnelle utilise FFmpeg et `libx264`. Le chemin du binaire
Chromium dépend de l'installation ; le runner audio accepte la variable
ci-dessus et utilise `/usr/bin/chromium` par défaut. Les dépendances verrouillées
ne sont pas modifiées.

## Intégration

Au contrôle précédant la publication, la PR #290 est ouverte en brouillon sur
`main` et GitHub signale toujours un conflit de fusion. Cette passe poursuit
sa branche sans changer la base. Elle ne constitue ni une fusion ni un
déploiement. Les références du film indisponibles lors des passes précédentes
ne servent pas à attribuer des timings non vérifiés.

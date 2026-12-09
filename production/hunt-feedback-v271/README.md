# Preuves V271 — suspension, conservation et médicomp

Cette livraison prolonge le commit `30bd3639b5bbff6be1a898c4a77b12dd97bc9af9` de la [PR #290](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/290). La [synthèse du changement](../../docs/hunt-feedback-v271.md) explique les décisions ; le [rapport consolidé](verification.json) relie les contrôles et les empreintes des fichiers.

## Planches de chasse

Les captures proviennent de Chromium et des fonctions de simulation/rendu de production. Les planches présentent plusieurs instants d'une scène contrôlée ; leurs titres et légendes appartiennent à la fixture de vérification.

| Capture | Ce qu'elle permet de vérifier |
| --- | --- |
| [Traction native](qa/native-hauling-sequence.png) | Prise, deux tractions, remontée du corps, même crochet et mains libérées après le reçu. |
| [Variante au bouclier, orientation gauche](qa/custom-hauling-left.png) | Proportions réellement chargées, mains libérées pendant le travail et bouclier restitué. |
| [Traction en mouvements réduits](qa/hauling-reduced-motion.png) | Prise stable pendant la montée du corps vers son attache. |
| [Transition du camouflage](qa/lateral-hauling-during-decloak.png) | Guide et câble conservés dans le composite réel aux deux crochets latéraux. |
| [Retour de la pince](qa/medicomp-return-and-stow.png) | Pince dans le tiroir ouvert à 1,64 s, outil rangé à 1,82 s avant la fin de la fermeture. |
| [Séquence complète du médicomp](qa/medicomp-native-sequence.png) | Ouverture, application, douleur, récupération et rangement. |
| [Prélèvement humain](qa/human-skull-extraction.png) | Tête devant l'armure, main au premier plan et résultat sur le cadavre suspendu. |
| [Travail sur deux anatomies personnalisées](qa/custom-anatomy-fieldwork.png) | Contact au point de coupe, prise de la tête et accessoires rangés. |
| [Fluides des espèces](qa/species-blood.png) | Sang humain, émission lumineuse Yautja, fluide xénomorphe et fluide synthétique distincts. |
| [Fluides sur les surfaces](qa/species-blood-settled.png) | Retombée sur la corniche et le sol. |

Le [rapport de chasse](qa/verification.json) enregistre **17 contrôles**, **114 ressources réelles**, les empreintes des **618 sources du bundle** et les fenêtres de pixels relevées dans les vrais tampons de camouflage. Aucun fichier nécessaire manquant ni erreur JavaScript n'a été observé dans cette passe.

## Atelier et réserve

| Capture | État observé |
| --- | --- |
| [Prise brute](conservation/01-prise-brute.png) | Le spécimen humain issu de la récolte et du retour réels conserve son crâne et sa colonne. |
| [Prise montée](conservation/02-prise-montee.png) | Les quatre étapes sont terminées et le support est présent. |
| [Réserve](conservation/03-reserve.png) | Le même original est rangé et compté une seule fois. |
| [Mobile, modes réduits](conservation/04-mobile-reduit.png) | Vue de 390 px, préparation lisible, aucun chargement d'image anatomique. |

Le [rapport de conservation](conservation/report.json) décrit **8 parcours réussis** : quinze gestes et quatorze marques, pause/recharge/reprise, refus d'enregistrement, clavier, préférences réduites, illustration absente et pièce xénomorphe conservant son identité. Le stockage est celui d'une sauvegarde locale de test, alimentée par les vrais réducteurs.

## Contrôles de code et répétition

Les [résultats Node](checks/node-test-details.json), le [journal des 271 tests](checks/targeted-tests.txt), le [contrôle TypeScript ciblé](checks/typescript-details.json) et le [rapport ESLint](checks/eslint-details.json) enregistrent les commandes et les empreintes des sources finales. La régression du camouflage exécute le composite natif ; une mutation temporaire retirant seulement l'agrandissement du tampon fait échouer ses deux orientations.

```sh
HUNT_FEEDBACK_QA_OUTPUT=production/hunt-feedback-v271/qa CHROMIUM_PATH=/tmp/chromium node scripts/qa-hunt-feedback-v270.mjs
CONSERVATION_QA_OUTPUT=production/hunt-feedback-v271/conservation CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-trophy-conservation-v271.mjs
YAUTJA_FEEDBACK_BASE_REF=1d5e4a0c57c3e64aa663874d6f4449a9d4a3b65f YAUTJA_FEEDBACK_CHECKS_OUTPUT=production/hunt-feedback-v271/checks node --max-old-space-size=3072 scripts/check-hunt-feedback-v270.mjs
```

Les répertoires de preuves sont choisis explicitement par les variables ci-dessus. Les exécutables Chromium indiqués correspondent à l'environnement de cette vérification ; les adapter si nécessaire. Pour conserver un historique, choisir un autre répertoire de sortie lors d'une nouvelle passe.

La [preuve biomasque V270](../hunt-feedback-v270/followthrough/biomask/report.json) reste distincte : ses vingt sources, neuf médias et quatre captures ont été comparés à leurs empreintes et sont inchangés. Ses neuf contrôles ne sont pas comptés comme une nouvelle exécution navigateur V271.

Ces résultats couvrent les scènes décrites. Ils ne constituent pas une campagne complète, un build de production, une mesure de performances ou une certification de fidélité plan par plan au film.

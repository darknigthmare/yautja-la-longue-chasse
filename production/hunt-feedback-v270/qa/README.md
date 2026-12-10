# Vérification navigateur du retour de chasse V270

Commande de reproduction :

```sh
node scripts/qa-hunt-feedback-v270.mjs
```

La fixture `tests/browser/hunt-feedback-v270.fixture.tsx` utilise la véritable
simulation de soin et les véritables fonctions de rendu de `HuntCanvas.tsx`.
Le bundle esbuild expose uniquement pour ce test les fonctions privées et la
banque d'images existante. Il ne modifie aucun fichier de production et n'ajoute
aucune commande de débogage au jeu. Le serveur local n'expose que les chemins
publics nécessaires ; le navigateur ne peut pas charger de source extérieure.

`verification.json` conserve les 11 contrôles, leurs mesures, les empreintes des
sources compilées et celles des assets effectivement chargés. Les captures sont
issues de Canvas dans Chromium, avec les images réelles du projet. Les valeurs
de simulation et le cadrage sont contrôlés pour rendre les comparaisons lisibles.

## Captures

| Capture | Observation vérifiée |
| --- | --- |
| `medicomp-native-sequence.png` | Repos, coffret et tiroir, application, contraction et cri facial, reprise du souffle, rangement. |
| `medicomp-reduced.png` | Même geste avec mouvement et violence réduits. |
| `suspended-body-and-reduced.png` | Un même point d'ancrage et une même longueur de câble, deux instants du balancement, corps de remplacement avec violence réduite. |
| `suspension-reduced-motion.png` | Même pendu à deux instants avec oscillation supprimée. |
| `articulated-trophies.png` | Tête humaine dédiée avec raccord cervical mesuré, huit segments articulés ; texture exacte du trophée Cryostalker. |
| `trophies-reduced-motion.png` | Même assemblage aux deux instants lorsque le mouvement secondaire est supprimé. |
| `human-skull-extraction.png` | Incision, détachement et levée pendant un véritable rite accepté ; un reçu et un spécimen à la fin ; tête retirée du même corps suspendu. |
| `species-blood.png` | Projection des quatre familles de fluides ; émission lumineuse réservée au vert Yautja. |
| `species-blood-settled.png` | Dépôts aux hauteurs réelles de la plateforme et du sol de la scène. |
| `species-blood-reduced.png` | Au plus trois traces immobiles par famille avec les deux réductions activées. |
| `browser-overview.png` | Vue d'ensemble de la séquence de soin dans le navigateur. |

Le prélèvement part d'un adversaire humain du catalogue, créé et vaincu par les
fonctions natives. La préparation et l'extraction passent par `startHuntRiteV77`
et `updateHuntRitesV77`. La rangée inférieure compare ensuite deux états sur un
même support et à une même pose : l'un avant le reçu, l'autre après. Cette rangée
isole le retrait de la tête ; elle n'est pas un parcours de transport complet.
Les contrôles de transport et de conservation des récompenses sont couverts par
les tests du runtime.

## Portée de la revue

Les images de soin, suspension, prélèvement, trophées et sang ont été inspectées.
La première revue a identifié une ancienne tête alien incorrectement étiquetée
humaine dans la fixture, un vide au raccord cervical et des surcouches qui
masquaient le nouveau geste. Les captures conservées utilisent la tête humaine
dédiée, le raccord corrigé et le rendu dégagé.

Les tests médicomp complémentaires vérifient les 76 anatomies enregistrées dans
les deux orientations, les pieds fixes, la portée de la pince, les interruptions
et les checkpoints, ainsi que le rangement temporaire des armes et trophées.
La capture visuelle utilise l'anatomie native ; elle ne constitue pas une
inspection individuelle des 76 variantes. Le cri est vérifié comme événement
audio unique et réaction faciale ; cette revue n'est pas une comparaison sonore
avec le film.

Ces scènes ne sont ni un parcours complet de campagne ni une certification de
ressemblance plan par plan à *Predator*. Le médicomp conserve ses durées de jeu
et son coffret est une illustration vectorielle originale à l'échelle du jeu.

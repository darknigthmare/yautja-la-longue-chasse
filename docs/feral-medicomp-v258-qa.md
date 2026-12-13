# Medicomp Feral V258 — recette du rendu de chasse

La recette `scripts/qa-feral-medicomp-v258.mjs` exécute le vrai `makeGameState`,
`stepGame`, `solvePlayerRigFrame` et `drawHunterLayered` de `HuntCanvas.tsx`.
Le bundle de recette expose ces fonctions et la banque d’images du compositeur
existant. Il ne remplace ni la simulation, ni le solveur, ni le dessin de soin.
Les exports d’observation sont injectés dans esbuild ; le fichier de production
n’est pas réécrit.

## Scénarios exécutés

| Scénario | Apparence | Pièces chargées | Instrument pendant le soin |
| --- | --- | ---: | --- |
| `feral-native` | Gabarit natif `feral`, sans variante utilisateur | 15 | PNG Feral produit |
| `spiked-tail` | Variante `observations-spiked-tail` | 32 | Même PNG sur la main résolue de cette anatomie |
| `hornhead-mirrored` | Variante `observations-hornhead`, orientation −1 | 28 | Même PNG, transformée réfléchie |
| `feral-native-http-fallback` | Même Feral natif | 15 | HTTP 503 imposé à la source ; pince native visible |

Chaque scénario examine six instants : ouverture à 0,18 s, positionnement à
0,80 s, fermeture au contact à 1,08 s, retour à 1,64 s, rangement à 1,82 s et fin
du traitement à 1,90 s. L’avancement utilise les phases réelles du traitement et
s’arrête sur leurs limites. Aucun second minuteur d’animation n’est introduit.

Les sources du corps et des accessoires proviennent de `public/`. Pour un
checkout partiel, le serveur local lit le blob exact de `HEAD:public/...` quand
le fichier n’est pas encore présent. Les requêtes hors du serveur de recette
sont bloquées. Le scénario dégradé produit une véritable réponse HTTP 503 sur
le PNG médical, puis laisse le chargeur du jeu constater l’échec ; il ne
remplace pas artificiellement la banque d’images après chargement.

## Assertions et preuves

- Observation de l’appel `drawImage` portant l’image Feral réellement décodée,
  dimensions 1322 × 1190 et SHA-256
  `b75942cef966d533ff78bf092fc8dfcc35f79646b09bb8a4ef6bf1f8529736dd`.
- Source dessinée uniquement pendant la visibilité de l’outil ; disparition au
  rangement et après la fin du soin. Le défaut HTTP conserve le dessin natif
  de la pince aux mêmes instants.
- Prise de l’instrument sur la paume résolue, contact sur le point de blessure
  de la cuisse, main avant dessinée après l’outil et main arrière après le kit.
- Pieds fixes pendant le traitement. L’oscillation normale du repos après
  traitement n’entre pas dans cette assertion.
- Pause de trois pas de simulation à chacun des six instants : état de jeu et
  pixels du rendu strictement identiques.
- Une seconde simulation identique, sans sélection du cosmétique, reçoit les
  mêmes entrées et les mêmes pas. Santé, énergie, munitions, charges, délai de
  soin, phase de traitement et sons sont comparés à chaque instant.
- La sélection de l’apparence, l’inventaire et le chargement d’armes restent
  inchangés. Le résultat conserve une seule charge dépensée, une seule émission
  `medicomp`, un seul cri `yautja-pain` et le soin natif de 46 % de santé maximale
  (de 35 % à 81 % dans cette scène).

Le calcul géométrique de prise est vérifié à `1e-8` unité monde ; le contact
actif est vérifié à `0,02` unité monde. La transformée réellement exposée par
Canvas est comparée à la transformée attendue à `0,001` pixel près, pour tenir
compte de son arrondi flottant. Cette tolérance ne déplace ni le personnage ni
l’instrument. Les premières captures mesurent un écart de prise maximal de
`2,274e-13`, un contact actif nul et une dérive des pieds pendant le soin
inférieure à `4,548e-13` unité monde.

Chaque scénario produit une planche de six phases et un gros plan du contact.
Le gros plan est un recadrage des pixels du rendu réel ; aucun repère n’est
peint par-dessus la main, l’instrument ou la cuisse. Le rapport enregistre les
appels observés, états de jeu, coordonnées, ressources HTTP, SHA-256 des
sources et captures, erreurs et éventuelles modifications de sources pendant
l’exécution.

## Exécution et reçus

```bash
CHROMIUM_PATH=/tmp/chromium node scripts/qa-feral-medicomp-v258.mjs
npx eslint tests/browser/feral-medicomp-v258.fixture.tsx scripts/qa-feral-medicomp-v258.mjs
```

Le chemin Chromium peut être remplacé par un exécutable local. Les dépendances
du navigateur temporaire ne sont pas ajoutées au manifeste ou au verrou npm
du projet. La recette utilise une seule page, rechargée entre les scénarios.

Rapport courant :
`production/freeroam-continuation-v258/feral-medicomp/latest-report.json`.
Les essais et leurs captures sont conservés dans le sous-dossier `attempts/`.

Le premier essai `2026-12-10T08-13-44-890Z` s’est arrêté sur la comparaison de
transformée Canvas trop stricte (`1e-6` pixel ; écart observé environ `7e-5`
pixel). Les captures et le rapport de cet essai sont conservés. Le contrôle a
été corrigé à `0,001` pixel et la vérification des pieds a été limitée à la
durée du soin, sans modification de production. Les instantanés de simulation
de la fixture ont également été clonés pour que les étapes suivantes ne
modifient pas les preuves des étapes précédentes.

Le passage complet `2026-12-10T08-16-04-395Z` a réussi les quatre scénarios,
24 instants, huit captures et 111 ressources, sans exception JavaScript ni
ressource manquante inattendue. `HuntCanvas.tsx` a évolué pendant ce passage ;
le rapport le mentionne dans `changedSources`.

Le reçu final `2026-12-10T08-27-38-278Z`, après centralisation du propriétaire du
poignet et correction de la passe de main Lasershot, reproduit **PASS 4/4**
sur sources stabilisées : `changedSources: []`, 111 ressources, aucune exception
et aucun manque inattendu. Les huit captures ont les mêmes SHA-256 que les
captures du passage précédent réellement inspectées. Empreinte de
`HuntCanvas.tsx` exécuté :
`289930161546235101acf7eb789dc3e04bfa3239bd7fcae44ed7af4b04576463`.

Le test d’intégration `tests/hunter-equipment-hunt-integration-v258.test.mjs`
ajoute deux régressions ciblées : une source de main native déjà remplacée ne
peut bloquer les neuf pièces Lasershot disponibles ; pendant le soin Feral, la
griffe remplace aussi la passe de doigts au premier plan sur corps natif et
Spiked, dans les deux orientations. Les matrices de la seconde passe sont
identiques à celles de la première, l’alpha de l’acteur est conservé et aucune
ancienne main, gant ou coque ne revient. Les sept tests de cette suite passent.

## Portée

La recette couvre la sélection visuelle médicale dans le rendu réel de chasse,
les trois anatomies mentionnées et la panne de sa source. Elle complète les
tests de simulation médicale et les 20 160 frames du test géométrique
`tests/feral-medicomp-v258.test.mjs`. Elle ne constitue pas un parcours complet
de campagne, un essai d’interruption par combat ou une validation artistique
canonique. Le gabarit natif Feral reste l’approximation annoncée dans son
profil, et le PNG reste `generated-unvalidated` / `not-certified-1-to-1`.

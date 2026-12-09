# V278 — revue indépendante du portage et de sa recette

Revue du 9 décembre 2026, sur la suite locale de V277 `c0f430a`. Aucun changement de production effectué par cette revue. Les fonctions de portage, leurs appels dans `HuntCanvas.tsx`, les tests associés et les captures natives droite/anatomie modulaire de l'essai 01 ont été examinés. Les tests ne sont pas réexécutés par ce relecteur ; leur exécution appartient à la vérification consolidée.

## Conclusion sur la production

Aucun défaut de production confirmé dans le solveur de prise à deux mains ou son intégration pendant cette revue.

- Les longueurs des bras sont mesurées après adaptation à l'anatomie sélectionnée. Les rotations des six os des bras et mains changent, sans déplacer le torse ni remplacer la locomotion.
- Les cibles des paumes restent proches du chasseur. Une charge éloignée ou traversant les côtés pendant le demi-tour modifie la sangle, sans allonger les membres.
- Les angles d'arme `handAimAngle` et `wristAimAngle` sont retirés de la pose de portage. La sangle passe par les deux sockets réels de paume, puis les mains sont redessinées devant elle.
- Les armes tenues, le bouclier modulaire et le trophée tenu sont masqués pendant le portage. Les rites, le médicomp, les poses de saut/escalade et les phases terminales gardent leur priorité.
- La façade visuelle des acolytes efface `carryingCorpseId`, évitant de leur attribuer la sangle du joueur.
- La signature de matière et le composite de camouflage englobent la sangle ; le dessin ne remplace pas l'alpha parent.
- L'ancre du corps humain préparé correspond à l'origine du sprite tourné. Le gore réduit et la ressource absente emploient l'origine du rendu de remplacement.
- La présentation ne modifie ni le registre de la carcasse, ni les reçus, ni les récompenses.

## Défaut de recette initial et correction relue

`visual/attempt01/report.json` est un échec au scénario « Camouflage · transition native ». Le scénario presse `cloak` après admission du portage, puis attend encore un descripteur de portage. Or la simulation de production dépose explicitement la carcasse avant cette action (`HuntCanvas.tsx`, garde de libération des mains dans `stepGame`, vers les lignes 10313–10316 de la version examinée). L'absence de `after.carry` est donc le comportement correct.

La recette corrigée, relue dans cette copie, conserve cette garde :

1. Elle presse réellement `cloak` et laisse le tick natif consommer l'action.
2. Elle enregistre `cloakRelease` et exige un identifiant de portage nul, un descripteur de prise nul et un unique corps toujours présent.
3. Elle réadmet `carry` via `startHuntRiteV77` et `riteContextV77`, synchronise le transport, puis avance sept ticks natifs.
4. Le driver compare le dépôt observé entre V277 et V278, exige le maintien d'un seul acteur, puis vérifie la prise et un coefficient de camouflage strictement entre zéro et un.

Cette réadmission est un parcours autorisé par le handler du menu des rites de production : il force le décloquage pour `flay`, `hang` et `harvest-*` lorsqu'une opération commence ; `carry` ne crée pas cette opération. La recette ne remplace pas une fonction de production et n'injecte pas un faux état de camouflage pour satisfaire le contrôle.

La correction est cohérente à la lecture. Elle ne constitue pas encore, à elle seule, une réussite du scénario navigateur.

## État des preuves au moment de cette revue

- Essai 01 : six contrôles passent, puis le scénario de camouflage échoue pour la raison décrite ci-dessus. Ce rapport reste `FAIL`.
- Essai 02 : Chromium s'arrête pendant `page.evaluate`, avant le premier contrôle terminé. Le rapport contient zéro contrôle et `Page crashed` ; il reste `FAIL`.
- Une nouvelle exécution navigateur est encore nécessaire. Aucune cause certaine du crash ni réussite de cette nouvelle exécution n'est déduite par cette revue.
- Les contrôles des 76 anatomies présents dans les tests sont géométriques. Une capture modulaire native ne constitue pas une revue artistique de tous les sprites, et aucune certification de fidélité film image par image n'est attribuée.

## Empreintes du contenu relu

| Fichier | SHA-256 |
| --- | --- |
| `app/game/systems/huntCarcassCarryPresentationV278.ts` | `5e45d0abb60b64cd95cbb84eb8e205f529c37910e3bbea95885248243844b8aa` |
| `app/game/HuntCanvas.tsx` | `d952e419503a7b619d7077ef3d3a8c92bf28b70347acbfc8809ace73b66e8f04` |
| `tests/browser/hunt-carry-visibility-v278.fixture.jsx` | `10c50ba16bce851238e8078382ab6e3b0b853ff46a174b5e0e3bbe924fbb9629` |
| `scripts/qa-hunt-carry-visibility-v278.mjs` | `aacfc4e5f166945d511b8d767149239b938232999b9a9862228c34fb8d41320e` |

Ces empreintes attachent la revue à cet instant. Des résultats ultérieurs doivent être rapportés séparément avec leurs propres sources et preuves.

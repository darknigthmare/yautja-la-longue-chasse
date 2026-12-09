# Naraka-Delta · plaques de l’Hydre de vase

La fiche R2-M024.4 de la bible de campagne (ligne 2326) décrit les trois têtes de la matriarche comme la morsure, la feinte et la bile, chacune avec sa propre barre de vie. La fiche écologique du jeu attribue les mêmes trois rôles à l’Hydre de vase.

Dans le jeu, ouvrir le bestiaire des Écosystèmes planétaires, sélectionner Naraka-Delta, puis déplier « Aperçu des jauges de l’Hydre » sur la fiche identifiée de l’Hydre de vase. Le scan est celui que le bestiaire exige déjà pour révéler cette espèce. Une signature inconnue garde son dossier verrouillé.

Les trois plaques ont chacune un emblème gravé, un logement de bronze et une fenêtre de lecture. Elles partagent un signal de remplissage découpé à la valeur exacte. Chaque curseur règle une seule prévisualisation du biomask. Le clavier, le tactile et les technologies d’assistance ont accès à chaque valeur. Les valeurs initiales de 100 %, 50 % et 0 % servent à examiner les trois états. Elles ne sont pas enregistrées dans la campagne.

| Vérification | Résultat attendu |
| --- | --- |
| Scan absent puis présent sur Naraka | Le panneau apparaît uniquement sur la fiche découverte. |
| Ouverture du volet au clavier | Les trois signes et leurs jauges sont identifiés comme morsure, feinte et bile. |
| Placer la feinte à zéro, puis au maximum | Les deux autres valeurs conservent leur niveau. À zéro, le fond gravé reste visible. |
| Placer la bile à 1 % | Le remplissage conserve 1 % de sa largeur. Une barre pleine montre l’intégralité de la gravure du signal. |
| Revenir sur une autre planète, puis tester une largeur de 375 pixels | L’aperçu reste propre à l’Hydre. La fiche tient dans sa colonne sur mobile. |

**Limite du combat actuel.** Dans `HuntCanvas.tsx`, la matriarche expose une vie commune. Le système des phases du boss ne fournit aucune valeur de vie distincte pour les trois têtes. L’aperçu reste donc réservé au bestiaire. Aucun changement de dégâts, de phase, de sauvegarde ou de jauge partagée n’a été apporté. Le composant `HydraHeadPlate` accepte les vrais paramètres `value` et `max` pour le jour où chaque tête possédera son état propre.

Les captures montrent le vrai composant du bestiaire après sélection de Naraka et reconnaissance de l’espèce. Le contrôle automatique couvre aussi les valeurs négatives, excédentaires et non finies. Les trois plaques sont exportées en WebP RGBA sans perte de 760 × 120 pixels, avec un remplissage commun de 568 × 28 pixels et leurs quatre sources SVG.

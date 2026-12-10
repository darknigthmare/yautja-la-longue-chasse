# Canons natifs — recette de livraison après LOT15

**Résultat technique : PASS, 10 cas et 20 captures.** Les cinq canons de ref02, ref10 et ref12 sont équipés en pose immobile, dans les deux sens, sur la prévisualisation DOM réelle et le composant Homeworld réel. Chromium : 153.0.8010.0.

La prévisualisation DOM utilise la caméra `contain` de LOT15 dans un cadre de 384 × 576 pixels et attend son état prêt. Le Homeworld conserve l’échelle réelle de son acteur. Le canon ref10 conserve son `longSideRigPx` de 127 ; aucune réduction de son modèle ne remplace le cadrage.

Les assertions confirment la sélection exacte dans l’apparence et le loadout, une seule source native attendue par composant, ses dimensions et le décodage de toutes les images. Les quatre supports historiques supplémentaires sont absents. Aucune image native de canon ne dépasse son cadre de capture. Aucune erreur JavaScript et aucune image publique manquante.

```sh
node production/user-variants-20261205/final-weapon-browser-delivery/review-equipped-cannons.mjs
```

Le rapport `verification.json` contient les sélections, registrations, sources natives, dimensions et marges des images dans leurs cadres. Cette recette couvre le rendu et le chargement des PNG ; elle ne simule aucun tir de mission et ne certifie pas la fidélité artistique 1:1.

Le sous-dossier `pre-fit` conserve l’échec de cadrage détecté avant intégration de LOT15. Les PNG situés directement dans ce dossier et le rapport principal correspondent au passage final réussi. Les dossiers voisins `final-weapon-browser` et `final-weapon-browser-mounted` conservent les étapes de diagnostic précédentes, avant correction complète de l’attache et de la profondeur.

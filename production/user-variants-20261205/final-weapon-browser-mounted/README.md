# Canons natifs montés — recette finale ciblée

**Résultat technique : PASS, 10 cas et 20 captures.** Les cinq canons de ref02, ref10 et ref12 sont équipés en pose immobile, dans les deux sens, sur la prévisualisation DOM réelle et le composant Homeworld réel. Chromium : 153.0.8010.0.

Les assertions confirment la sélection exacte dans l’apparence et le loadout, une seule source native attendue par composant, ses dimensions et le décodage de toutes les images. Les quatre supports historiques supplémentaires sont absents. Aucune image native de canon ne dépasse son cadre de capture. Aucune erreur JavaScript et aucune image publique manquante.

Les images du passage initial, avec supports parasites et canons coupés, restent conservées dans le dossier voisin `final-weapon-browser`. Ce dossier contient le nouveau passage après la correction partagée du montage d’épaule.

```sh
node production/user-variants-20261205/final-weapon-browser-mounted/review-equipped-cannons.mjs
```

La fixture et les helpers de production existants sont réutilisés sans les modifier. Le rapport `verification.json` contient les sélections, registrations, sources natives, dimensions et marges des images dans leurs cadres. Cette recette couvre le rendu et le chargement des PNG ; elle ne simule aucun tir de mission et ne certifie pas la fidélité artistique 1:1.

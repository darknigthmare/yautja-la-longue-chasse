# Preuves du portage et des transitions montées

Ce dossier conserve les captures du **rendu de production** des deux montures, du personnage modulaire et de ses armes réellement équipées. Les images d’entrée du jeu restent dans leurs dossiers de production antérieurs ; ce dossier n’ajoute aucun nouveau sprite d’arsenal ni aucune nouvelle frame raster de monture.

- `browser/report.json` : contrôles effectués, empreintes des sources exécutées et ressources historiques servies depuis Git.
- `browser/*.png` : six gabarits, deux directions, portage d’armes et états de la vraie chevauchée V156.
- `browser/rendered-frames/` : captures utilisées pour les deux GIF.
- `browser/*-mounted-walk.gif` : six poses de marche avec le vrai rendu du cavalier équipé.
- `visual-review.json` : inspection indépendante de captures, avec empreintes et limites artistiques.

Les GIF utilisent une palette et une cadence quantifiées propres à leur format. Le jeu continue de lire ses PNG et durées exactes. Le statut artistique reste `generated-unvalidated`.

Voir [le rapport de vérification](../../docs/qa/mounted-carry-transitions-20261206/README.md) et [le fonctionnement du runtime](../../docs/MOUNTED_HUNTER_RUNTIME.md).

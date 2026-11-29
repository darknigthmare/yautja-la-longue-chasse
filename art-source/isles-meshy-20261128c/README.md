# The Isles · modèles Meshy du 28 novembre 2026, troisième lot

Quatre personnages riggés pour les gens de l'archipel qui n'avaient pas de modèle : le fermier (aussi utilisé pour le berger), le bûcheron, le biker et le détenu (aussi utilisé pour le détenu mutin). Générés sur décision du propriétaire du projet. Les descriptions sont originales et ne reprennent aucune marque, aucun logo ni aucun écusson.

- **Outil** : API Meshy appelée directement (`/openapi/v2/text-to-3d`, `/openapi/v1/rigging`), avec les mêmes paramètres que le premier lot. Géométrie en preview (pose en A, remaillage en triangles, environ 8 000 triangles), texture en refine 2k sans cartes PBR, rigging Meshy avec les clips de marche et de course. Meshy CLI 0.4.0 n'a pas servi : son identifiant enregistré était refusé, alors que la clé de l'environnement fonctionne sur l'API.
- **Compte** : celui du propriétaire, par la clé enregistrée dans l'environnement.
- **Crédits consommés** (champ `consumed_credits` des tâches) : 4 × (20 + 10 + 5), soit 140. Solde après le lot : 586.
- **Licence** : les modèles relèvent des conditions du plan Meshy du compte. À vérifier avant une diffusion commerciale.

| Modèle | Rigging | Taille | Description (`models.json`) | Types de personnes |
| --- | --- | --- | --- | --- |
| fermier | oui, marche et course | 1,78 m | fermier, salopette en jean, chemise à carreaux, chapeau de paille, bottes | `fermier`, `berger` |
| bucheron | oui, marche et course | 1,85 m | bûcheron barbu, chemise à carreaux rouges et noirs, bretelles, bonnet | `bucheron` |
| biker | oui, marche et course | 1,8 m | biker, blouson de cuir noir uni, jean, bandana, mitaines ; un étui à la ceinture | `biker` |
| detenu | oui, marche et course | 1,76 m | détenu, combinaison orange unie, chaussures de toile | `detenu`, `mutin` |

Chaque dossier contient les réponses des tâches (`task_*.json`), l'aperçu (`preview.png`), le modèle texturé (`model.glb`), `walking_glb.glb` (maillage, squelette et marche) et `running_armature_glb.glb` (clip de course). `state.json` garde les identifiants des tâches, ce qui évite de relancer un travail déjà payé.

Les fichiers du jeu sont produits par `node scripts/build-isles-models-v1.mjs` (textures réduites à 1024 px, budget de 1,4 Mo par fichier pour ce lot) dans `public/game/isles/models/`, et enregistrés dans `app/game/data/islesModelsV1.json`.

# Archives originales Yautja

Chaque recette sous `archives/` reconstitue le ZIP original, y compris ses en-têtes, ses métadonnées et son répertoire central. Les ressources identiques partagent les mêmes objets Git. La taille et le SHA-256 attendus figurent dans la recette. Les fichiers binaires numérotés contiennent des plages d’octets du ZIP original.

Depuis ce dossier, après avoir récupéré son contenu, exécuter `python3 restore.py archives/NOM/recipe.json destination`. Le restaurateur vérifie le SHA-256 final avant de créer le fichier. Il accepte Python 3.8 ou ultérieur.

# Yautja — complément de conservation du 11 décembre 2026

Ce dossier conserve **17 fichiers, 27 196 278 octets**, sous forme de fichiers directement lisibles dans GitHub. Les SHA-256 et empreintes Git de chaque fichier figurent dans `MANIFEST.json`.

## Contenu

- Deux captures historiques exactes du lot B : leurre audio sur mobile et gestion des dispositifs sur ordinateur.
- Quatre états du planeur Canopy et le classeur d’audit des priorités Yautja, correspondant à cinq autres versions du lot B.
- Deux canons d’épaule City Hunter et sept atlas de faune, correspondant à neuf versions du lot D.
- Une illustration historique de douze personnages Yautja, initialement nommée `image-gen-1(3).png`.

Les identifiants `local-*` et `delta-*` relient les seize versions B/D à leurs manifestes approuvés. Les chemins relatifs d’origine sont conservés. Une partie des objets Git existait déjà dans le dépôt et est réutilisée par référence.

## Vérifier et récupérer

Télécharger ce dossier depuis un même commit, puis exécuter `python3 verify.py` dans le dossier. Le script contrôle les tailles, SHA-256 et empreintes Git des dix-sept charges utiles. La relecture distante effectuée après publication est consignée dans `REMOTE_READBACK.json` dès qu’elle est terminée.

Les fichiers peuvent ensuite être copiés individuellement vers un dossier de travail. Cette sauvegarde ne constitue pas une restauration des dix-huit ZIP B/D/D2 d’origine et ne couvre pas à elle seule les 3 439 versions historiques prévues.

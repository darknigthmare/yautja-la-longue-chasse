# Captures de vérification navigateur

Cette passe conserve son rapport `verification.json` et ses empreintes de catalogue. Toutes ses captures PNG sont préservées **octet pour octet** dans `screenshots-*.zip`. Les assemblages et bases représentatifs restent aussi disponibles directement.

`capture-archive-index.json` indique, pour chaque image, son nom original, son archive, sa taille et son SHA-256. Toutes les archives ont été relues et chaque image vérifiée avant de retirer les copies libres redondantes. Aucun pixel n’a été modifié.

Pour extraire une archive dans ce dossier :

```sh
python -m zipfile -e screenshots-001.zip .
```

Répéter pour les autres archives listées dans l’index, ou utiliser un lecteur ZIP. Le script QA peut aussi recréer les captures depuis le gel de sources concerné. Cette passe est une preuve fonctionnelle datée, pas une certification artistique 1:1.

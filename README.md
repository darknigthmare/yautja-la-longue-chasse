# SPEE 13 · De l’Okavango à Nivalis

[Télécharger le jeu hors ligne, la bible, la carte et le classeur de suivi](https://github.com/darknigthmare/yautja-la-longue-chasse/archive/refs/heads/codex/spee-13-hors-ligne.zip)

![Navigation vers Nivalis-K](SPEE-Nivalis.png)

## Lancement

Extrais **tout** le ZIP. Garde **Donnees** à côté de **SPEE.html** et ouvre cette page avec un navigateur récent compatible WebGL 2. Si le navigateur refuse l’ouverture des fichiers locaux ou le stockage, lance cette commande dans le dossier décompressé puis ouvre [SPEE sur cet ordinateur](http://127.0.0.1:8000/SPEE.html).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Utilise toujours la même adresse et le même profil pour retrouver la partie. Depuis la pause générale, **Expédition complète** exporte une copie de la mission avec le matériel, les bases et le Registre. Vérifie le résumé avant d’importer une copie dans un autre profil. Le signet du survol indépendant, les photos et les fichiers de relief locaux restent propres au navigateur.

## À essayer

- **Registre des Anciens** · Sur l’atlas, presse **Y** et choisis le delta de l’Okavango. **C** descend et **E** pose l’appareil. Active le camouflage avec **G**, vise la marque avec le masque et presse **L**. Reviens par la rampe et monte avec **E**.
- **Vol spatial** · Ouvre Vaisseau-mère et presse **Y**. Choisis Nivalis et engage le transit. Prends le quai avec **E**. Accepte un contrat, repars et vise Nivalis-K. **J** engage le saut local, **L** fait le relevé et **K** revient au Soleil après livraison.
- **Retour au hangar** · En navette, approche le sas du vaisseau-mère, active **U**, oriente le nez avec **R** et pilote jusqu’au berceau. **X** freine. La prise commence à 3,25 m.
- **Bases terrestres** · Au sol, **U** permet de transformer une balise en avant-poste, de bâtir un vestibule et d’ajouter une réserve, un générateur et une forge.

| Approche de la baie | Survol de Mars |
|---|---|
| ![Approche manuelle](SPEE-Amarrage.png) | ![Relief martien](SPEE-Mars.png) |

**SPEE-Bible.html** rassemble le chapitre 13, 73 fiches et sept profils interactifs. **SPEE-Carte.html** présente le globe terrestre hors ligne. **SPEE-13-suivi.xlsx** distingue les 20 reconnaissances des lignes de contrats et des annexes documentaires.

## Sources et limites

[Code source de cette livraison](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/3539354341fe8f5bc41b694a0c3ab9d3c1709213) · [Bible et fiches techniques](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/3539354341fe8f5bc41b694a0c3ab9d3c1709213/docs/spee-livraison) · [Sommes de contrôle](SHA256SUMS.txt)

La Terre suit WGS84. La précision des détails dépend des données disponibles. Les produits NASA LOLA et MOLA couvrent la Lune et Mars à quatre échantillons par degré. Les 18 systèmes distants sont des créations du jeu et se visitent en vol. L’imagerie fine en ligne et les données de voirie sont facultatives. Les conditions de réutilisation et les attributions NASA, NOAA, Natural Earth, EOX, MONDIAL et © OpenStreetMap contributors figurent dans les documents fournis.

Les deux présentations du jeu utilisent le même code. La version GitHub range les scripts compressés dans **Donnees** et vérifie leur empreinte au chargement quand Web Crypto est disponible. La version livrée en ZIP autonome intègre ces scripts dans les pages HTML.

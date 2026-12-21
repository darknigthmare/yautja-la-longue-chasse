# SPEE 15 · Horizons

[Télécharger le jeu hors ligne, la bible, la carte et le classeur de suivi](https://github.com/darknigthmare/yautja-la-longue-chasse/archive/refs/heads/codex/spee-15-hors-ligne.zip)

![Arrivée du vaisseau de clan au-dessus de Féraar 104F I](SPEE-Orbite.png)

## Lancement

Extrais **tout** le ZIP, conserve le dossier **Donnees** à côté de **SPEE.html** et ouvre cette page avec un navigateur récent compatible WebGL 2. Si le navigateur empêche l’accès aux fichiers locaux, lance le serveur suivant dans le dossier décompressé puis ouvre [le jeu sur cet ordinateur](http://127.0.0.1:8000/SPEE.html).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Le navigateur associe la partie à une adresse et à un profil. Avant de changer de dossier ou de profil, utilise **Expédition complète** dans la pause générale. Le signet du survol terrestre libre est indépendant. Pour retrouver les commandes, consulte **SPEE-Guide.txt**.

## Une sortie à essayer

1. Sur l’atlas, clique sur **Vaisseau-mère** puis ouvre les routes avec **Y**. Saisis `C0DE-2A7B-104F`, ouvre la fiche et engage le transit.
2. À l’arrivée, **E** amarre et **I** entre dans la station. Suis le balisage ou sélectionne un service pour t’y rendre. **E** ouvre son terminal, **X** le referme. Cède deux unités de fer, puis commande du carbone au fret et retire la caisse. **H** guide vers la cabine, **E** remonte à bord, puis **E** libère le quai.
3. Sélectionne **Féraar 104F I**, puis presse **J**. À l’approche du monde, **N** engage la descente. Pilote avec **ZQSD** ou **WASD**, **Espace** et **C**. Sous 40 m sur une aire dégagée, utilise **E** pour poser la navette et une deuxième fois pour descendre à pied.
4. Ouvre **Faune** et relève l’état du pâturage. **G** fore le sol en surface. **B** ouvre une rampe. Avance sous la voûte, puis prolonge la galerie avec **B**. Au troisième tronçon, approche des gravats à moins de 3 m et déblaye avec **G**. Recule pour ressortir.
5. À moins de 12 m de la navette, **E** permet de remonter. **N** rejoint l’orbite, **K** revient dans le système solaire. Conserve au moins 14 points de charge pour ce trajet.

| Éboulement sur Féraar | Retour vers la navette |
| --- | --- |
| ![Éboulement](SPEE-Galerie.png) | ![Sortie de galerie](SPEE-Feraar.png) |

## Sur Terre

Dans **Registre**, choisis le site 01 et engage **T-CT-01A**. À pied, suis la flèche. **L** examine le premier indice. Active le thermique avec **T** puis examine la seconde trace. Surveille la crue et le drone. Reviens à la coque avec **R** et remonte avec **E**. **La Terre reste protégée**. Les creux de la version 14 sont conservés en lecture seule. La pause permet de charger des orthophotos, des reliefs et des tuiles de rues locales. Le fond mondial de la NASA est fourni hors ligne.

Sur les 29 autres mondes solides du système solaire, à pied, **N** ouvre une fosse et **J** ouvre ou prolonge une galerie. **N** ou **J** retire les gravats.

**SPEE-Bible.html** rassemble le chapitre 15, 87 fiches illustrées ou techniques et sept profils interactifs. **SPEE-Carte.html** présente la carte de la Terre hors ligne. **SPEE-15-suivi.xlsx** contient 28 feuilles de progression et de référence.

## Sources et limites

[Code source](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/codex/spee-15-horizons) · [Bible et fiches techniques](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/codex/spee-15-horizons/docs/spee-livraison/bible-spee-15.md)

Les distances locales suivent WGS84 sur Terre et les rayons du catalogue sur les autres mondes. Le détail des cartes varie selon les données disponibles. Six mondes solides du système solaire hors Terre utilisent des grilles issues d’observations. Les systèmes extérieurs proposent 2⁴⁸ adresses, des surfaces procédurales, une faune locale et des galeries rectilignes de 54 m au maximum. La simulation garde huit régions en mémoire. La houle est visuelle. Les crues sont des scénarios de jeu. Les épreuves du registre n’attribuent aucun rang dans la campagne principale.

Les tests du calcul WebGPU ont utilisé un adaptateur logiciel. Le tri CPU reste disponible. Les scripts compressés du dossier **Donnees** sont chargés localement. Le lanceur vérifie leur empreinte quand Web Crypto est disponible. **SHA256SUMS.txt** contient les empreintes des fichiers décompressés.

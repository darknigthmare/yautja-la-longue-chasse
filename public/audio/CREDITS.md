# Crédits audio V54

Effets et boucle du vaisseau adaptés de Kenney :

- Interface Sounds — https://kenney.nl/assets/interface-sounds
- RPG Audio — https://kenney.nl/assets/rpg-audio
- Sci-fi Sounds — https://kenney.nl/assets/sci-fi-sounds

Ces packs sont distribués sous CC0-1.0 : https://creativecommons.org/publicdomain/zero/1.0/
Les textes de licence des archives sont dans `licenses/`. Les correspondances originales, empreintes et traitements sont dans `provenance-v54.json`.

Les motifs trophy/victory/defeat sont des créations procédurales originales du projet, sans échantillons tiers. Les fichiers de ce lot ne sont pas des sons officiels Predator ou Alien vs Predator. Aucun soutien des auteurs ou ayants droit de la franchise n'est impliqué.

Le lot V54 laissait les musiques, les voix et d’autres ambiances à produire. Une écoute artistique du mix reste nécessaire ; les tests techniques ne constituent pas une approbation subjective.

## Retour du Berceau (R2‑M027)

`sfx/armor-repair/berceau.wav` est un effet original généré par `node scripts/build-cradle-return-audio.mjs`. Il combine la fermeture de la pince, la décontamination et le verrouillage final. Le délai initial laisse le Medicomp audible. Source procédurale mono en PCM 24 kHz, sans échantillon tiers.

Les pistes `music/cradle-return/MUS-15-retour.mp3` et `music/ship/MUS-02-veille.mp3` sont deux compositions instrumentales originales à partir de la bible de campagne. « Retour » suit une progression de la mineur vers do majeur sur 90 s à 64 BPM. « Vaisseau, veille » est une boucle de 180 s à 60 BPM, avec un bourdon moteur, un arpège et le rappel du motif. Les masters PCM mono 24 kHz se régénèrent avec `node scripts/build-cradle-return-audio.mjs --masters <dossier>`. Les versions intégrées sont encodées en MP3 mono à 48 kb/s avec lamejs. La recette du Berceau vérifie leurs empreintes à partir du manifeste. [Source de l’encodeur](https://github.com/zhuker/lamejs/tree/582bbba6a12f981b984d8fb9e1874499fed85675)

## Thème d’accueil et surfaces planétaires

`music/menu/mus-01.ogg` est une composition originale de trois minutes à 72 BPM en ré mineur. Le motif descendant et la texture grave suivent la fiche MUS-01 de la Bible. La synthèse stéréo est régénérable avec `scripts/generate-menu-theme-mus01.mjs`.

Les pistes `ambience/*/surface-v173.ogg` sont huit boucles originales de 18 secondes. Les paramètres de vent, de relief et de résonance sont définis par milieu dans `scripts/generate-planet-ambiences-v173.mjs`. Le programme encode en Vorbis stéréo à 24 kHz et vérifie les canaux, la durée et le raccord PCM. Les deux créations utilisent uniquement de la synthèse.

## Passation Unblooded (R2-M006)

`ambience/ceremony-brazier/embers.wav` est une boucle mono de quatre secondes. Le bruit de braise filtré et les crépitements sont synthétisés pour la scène. Le raccord recouvre les deux bordures sur un quart de seconde.

`music/ceremony-m006/mus-06-clan-ceremonie.ogg` est une composition originale de 1 min 45, en ré mineur à 76 BPM. Le motif descendant D–C–A–F passe des cuivres aux cordes. Le sommet des percussions suit la fiche MUS-06, autour de 1 min 20. La synthèse et l’encodage de référence se régénèrent avec `node scripts/generate-m006-ceremony-score.mjs --write`, avec l’encodeur Linux `@ffmpeg-installer/linux-x64@4.1.0` sur le chemin d’exécution. La recette épingle les octets de l’Opus publié et du master PCM. Quand l’encodeur choisit un autre chemin CPU, elle compare aussi les formes d’onde décodées. La lecture est raccordée à R2-M006.

## Travail au sol, canopée, combinaison et voix du clan

Les 26 effets `sfx/*/field.wav` sont des créations originales de *La Longue Chasse*. Le générateur utilise des oscillateurs et du bruit filtré. Aucune prise humaine, animale ou de film ne sert de source.

- Onze signaux accompagnent le flash du masque, le travail, la fin de l’intervention, la prise et le lâcher d’une branche, les contacts de la combinaison et son affichage interne. Dans le vide, le joueur perçoit ce que transmet la combinaison.
- Les quinze prises numérotées proposent trois variantes de chacune des cinq familles vocales. Les accents, la hauteur, le souffle et la résonance changent selon la prise. Ces sons ne constituent ni un lexique ni une voix officielle. Les cinq commandes vocales sans numéro continuent à sélectionner une prise sur le canal de l’acteur.
- Les trois claquements numérotés suivent les quatre accents du jeu définis dans `yautjaVocalTimingV285.ts`. Le visage utilise les repères uniquement pour les empreintes des trois rendus conçus avec cette horloge. Une autre prise au même emplacement garde sa courbe générique.

Le lot est en PCM mono 16 bits à 24 kHz. Les enveloppes préservent les silences et les niveaux restent sous 0,261 en crête et 0,064 en valeur efficace. Les réglages de volume, de masque et de position s’appliquent en jeu après décodage. La recette technique ne remplace pas une écoute artistique en scène.

Pour régénérer le lot dans un dossier de travail, utiliser `node --experimental-strip-types scripts/build-field-audio.mjs <dossier>`. Sans argument, la cible est `public/audio`. Le programme vérifie les fichiers identiques, refuse de remplacer un rendu modifié et appelle le générateur du manifeste. La commande `node --experimental-strip-types --test tests/field-audio.test.mjs tests/audio-pack-v54.test.mjs` compare le PCM, l’inventaire et les empreintes, puis vérifie la sélection dans le graphe simulé.

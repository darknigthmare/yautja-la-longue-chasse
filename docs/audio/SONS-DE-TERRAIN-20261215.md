# Travail au sol, canopée, combinaison et voix du clan

Les 26 effets `sfx/*/field.wav` sont des créations originales de *La Longue Chasse*. Le générateur utilise des oscillateurs et du bruit filtré. Aucune prise humaine, animale ou de film ne sert de source.

- Onze signaux accompagnent le flash du masque, le travail, la fin de l’intervention, la prise et le lâcher d’une branche, les contacts de la combinaison et son affichage interne. Dans le vide, le joueur perçoit ce que transmet la combinaison.
- Les quinze prises numérotées proposent trois variantes de chacune des cinq familles vocales. Les accents, la hauteur, le souffle et la résonance changent selon la prise. Ces sons ne constituent ni un lexique ni une voix officielle. Les cinq commandes vocales sans numéro continuent à sélectionner une prise sur le canal de l’acteur.
- Les trois claquements numérotés suivent les quatre accents du jeu définis dans `yautjaVocalTimingV285.ts`. Le visage utilise les repères uniquement pour les empreintes des trois rendus conçus avec cette horloge. Une autre prise au même emplacement garde sa courbe générique.

Le lot est en PCM mono 16 bits à 24 kHz. Les enveloppes préservent les silences et les niveaux restent sous 0,261 en crête et 0,064 en valeur efficace. Les réglages de volume, de masque et de position s’appliquent en jeu après décodage. La recette technique ne remplace pas une écoute artistique en scène.

Pour régénérer le lot dans un dossier de travail, utiliser `node --experimental-strip-types scripts/build-field-audio.mjs <dossier>`. Sans argument, la cible est `public/audio`. Le programme vérifie les fichiers identiques, refuse de remplacer un rendu modifié et appelle le générateur du manifeste. La commande `node --experimental-strip-types --test tests/field-audio.test.mjs tests/audio-pack-v54.test.mjs` compare le PCM, l’inventaire et les empreintes, puis vérifie la sélection dans le graphe simulé.

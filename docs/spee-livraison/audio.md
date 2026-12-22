# SPEE · Ambiance et signaux sonores

Le son est facultatif. L’interaction avec la commande audio débloque Web Audio. La pause, les cartes et la désactivation du son arrêtent les sources. La reprise reconstruit les ambiances depuis la situation actuelle et évite de répéter les sons ponctuels déjà joués. Si le navigateur refuse l’accès au périphérique, la simulation reste utilisable.

## Ce que l’on entend

- Dans le hangar, le moteur s’entend du côté de l’appareil. Son niveau et son filtrage dépendent de la distance en mètres. Le cockpit transmet les vibrations de la coque. En vol, leur niveau varie avec la poussée et la vitesse.
- La densité du profil atmosphérique règle le vent et les sons extérieurs. Le vide coupe ces deux voies. Les contacts transmis par les bottes, la respiration, les signaux du masque et les vibrations internes restent audibles.
- Les pas suivent la distance effectivement parcourue. Le contact avec le sol après un saut a sa propre enveloppe. Les sons occasionnels de certains biomes terrestres évoluent entre le jour et la nuit simulés.
- Les sas, l’amarrage, le largage, le treuil et la pose ont des signaux mécaniques. La vision thermique, le camouflage, le masque et les relevés ont des signaux électroniques. Les seuils de charge, de réserve et d’échauffement utilisent une voie dédiée.

## Réalisation et limites

`app/game/spee/AudioScene.ts` observe la simulation sans modifier la perception des personnages, la progression ou les sauvegardes. Il réutilise `GameSceneAudio`, le synthétiseur de scènes déjà présent dans le jeu. Les oscillateurs et le bruit filtré sont produits localement. Les signaux sont des compositions originales. Aucun enregistrement de film, morceau de musique ou échantillon vocal n’est chargé. Le manifeste des fichiers audio existants reste inchangé.

Le mode autonome crée son propre contexte Web Audio au premier déblocage. Un compresseur de dynamique protège la sortie. Sept couches continues, quatre canaux ponctuels de deux couches et une balise mono limitent le mixage à seize sources logiques. La position stéréo s’appuie sur le cap du joueur. Les navigateurs dépourvus de panoramique stéréo conservent le volume et les filtres.

Ce lot couvre une partie de la spécification [SPEE V2.7](../spee/SPEE_Audio_V27.md). Le mixage reste indicatif. Il ne modélise ni les réflexions géométriques, ni le Doppler, ni le temps de propagation, ni l’acoustique sous-marine. Les sons d’ambiance terrestre sont synthétiques. La scène ne dispose pas d’une banque de voix ou de musique.

## Contrôle effectué

Un essai Chromium du module isolé avec son contexte Web Audio a mesuré un signal non nul dans le hangar puis zéro en pause. Le contrôle a vérifié la respiration et l’arrêt des sources aériennes lors d’un départ dans le vide, l’alarme de réserve EVA, la reprise sans alerte rejouée, cent bascules d’équipement et sept ouvertures puis fermetures du contexte. Il ne mesure pas la latence du périphérique, les performances mobiles ou le rendu sur haut-parleurs physiques.

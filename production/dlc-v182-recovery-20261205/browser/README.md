# Recette navigateur — archive PHG V182, 5 décembre 2026

## Résultat

**PASS — 29 contrôles**, sur le composant réel `RecentSpriteLibraryV85`, ses styles
et les fichiers PNG physiques du raccord. **10 PNG décodés**, **9 comparaisons**
des dérivés avec leur concept source ; **5 captures inspectées**.

La galerie contient **3 168 fiches dans 79 lots**, dont **2 784 sources préférées**,
quantité inchangée. Les dix fiches V182 restent historiques/provisoires. Leurs
pixels représentent **neuf contenus distincts**, car le masque rouge et la phase
lumineuse 04 sont identiques.

- L’ouverture normale garde l’historique désactivé et place le focus sur Fermer.
- Le raccourci V182 active l’historique et ouvre dix fiches. Le résumé distingue
  un concept et neuf dérivés, signale le doublon et les limites d’équipement.
- Désactiver l’historique vide ce lot et affiche l’instruction de réactivation.
  Le réactiver restaure les dix fiches.
- Recherche, familles, groupe et remise à zéro par le raccourci sont exercés.
- Chaque PNG est décodé à ses dimensions natives et son SHA256 est comparé aux
  octets réellement servis. Identité, fichier, lien original et provenance sont
  contrôlés dans l’interface.
- Les neuf dérivés ouvrent leur concept source réel, avec dimensions, empreinte
  et lien de publication vérifiés. Les deux fichiers du doublon restent traçables.
- Le retour à LOT13 remet l’historique à faux. Sélectionner V182 par le menu Pack
  respecte ce choix, sans faire passer les études en sélection préférée.
- Les viewports **390×844** et **320×844** ne débordent pas horizontalement ;
  image et lien original sont accessibles dans le défilement réel.
- Échap ferme la galerie et rend le focus au bouton qui l’a ouverte. La réouverture
  retrouve les 2 784 sources préférées et les filtres par défaut.

**Aucune erreur JavaScript, console, HTTP ou requête interrompue.** Les **44 fichiers
sources exécutés** ont les mêmes empreintes avant et après le parcours. Le serveur
strict a servi **31 chemins d’images distincts**, dont les fichiers de la page
initiale et du retour à LOT13. Il retourne 404 pour tout fichier absent ; aucune
image ni réponse de substitution n’est utilisée.

## Reproduction

Depuis la racine du dépôt, avec les dépendances verrouillées du projet installées :

```bash
CHROMIUM_EXECUTABLE=/chemin/vers/chromium node scripts/qa-phg-v182-gallery-20261205.mjs
```

La variable `CHROMIUM_EXECUTABLE` sélectionne un Chromium disponible. La recette
consignée utilise **Chromium 153.0.8010.0**, à `/tmp/chromium`. Le script peut aussi
utiliser le navigateur Playwright installé par défaut. Le deuxième argument
positionnel permet de choisir le dossier de preuves. Aucun serveur externe ni
compte connecté n’est nécessaire.

Le banc assemble le véritable composant avec esbuild et React, puis le sert sur
une adresse locale temporaire. Il ne substitue ni les données ni les fonctions
du composant. Les images du checkout sélectif nécessaires au parcours ont été
matérialisées depuis la copie du baseline : chaque fichier a été comparé au blob
Git exact de `c452d231de2a7b9f6fc230d3723c43e55bad164e`. Le reçu
`baseline-image-materialization.json` enregistre ces 21 chemins et leurs empreintes.

## Preuves

- `report.json` : contrôles, dimensions, empreintes, références, sources exécutées,
  réponses images et erreurs observées.
- `visual-review.json` : inspection directe des cinq captures et limites de portée.
- `desktop-original-concept.png` : source principale et sa qualification historique.
- `desktop-crop-original-comparison.png` : découpe partielle et comparaison native.
- `desktop-red-mask-study.png` : étude lumineuse et mention de la phase 04 identique.
- `mobile-390-original-image.png` : source entière dans le viewport mobile.
- `mobile-320-source-details.png` : provenance et contrôles dans le viewport étroit.

## Portée

Cette recette vérifie le **raccord de consultation dans la galerie**. Elle ne
constitue pas une partie complète, un build Next/Vercel, un rig, une animation,
une nouvelle admission à l’équipement ni une validation artistique humaine de
fidélité PHG 1:1. Les captures mobiles montrent les positions de défilement
inspectées ; elles ne prétendent pas faire tenir toute une fiche sur un seul écran.

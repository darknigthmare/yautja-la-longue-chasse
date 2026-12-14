# Recette ISLES-IA-ANIM-2 (13 décembre 2026)

Commande : `node scripts/qa-isles-ia-anim-v2.mjs` (Chromium Playwright, SwiftShader, 960×540, DSF 1). Aucune erreur de page.
Les temps d'image SwiftShader ne mesurent pas la performance pour le joueur.

- `silhouettes.png` : les 14 espèces qui étaient des pavés (renard, renard arctique, chat, rat, ragondin, écureuil, lapin, tatou,
  salamandre, iguane, singe, tortue, crabe, raie), en trot, en flairage ou en suivi de piste. Défaut : à ce zoom, les petites
  espèces (rat, écureuil, crabe) restent de quelques pixels ; le décor de la scène de test (rochers, char) se mêle à la rangée.
- `telegraphe.png` : Kost (télégraphe 0,27) et Hale (0,97) armant un coup ; l'anneau grandit et s'éclaire. Défaut : avec le mélange
  additif sur l'herbe, l'anneau rouge-orangé paraît jaune.
- `couvert.png` : agent caché touché pour 20 → 7 de dégâts, agent à découvert → 20, lycéen → 0 (jamais blessé). Trois fouilleurs
  autour du même point visent trois secteurs (18°, 224°, 292°), marqueurs jaunes. Défaut : marqueurs et silhouettes sombres peu lisibles.
- `chasseur.png` : vrai module de déplacement (islesTuningV1.json) sous touches simulées, puis islesHunterMotionV1 et rig partagé :
  repos idle, marche 4,4 m/s walk, Maj 8,6 m/s run, relâche Maj walk, saut jump, réception amortie, arrêt idle, mêlée en trois temps.
  Limite : rig tracé en segments sur un canvas 2D, pas le peintre natif (ses images ne sont pas dans l'extraction).

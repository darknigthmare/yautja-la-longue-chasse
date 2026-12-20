# SPEE 9 · Terre vivante

Version de test de **SPEE · Terre vivante** sur la branche [codex/spee-9-terre-vivante](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/codex/spee-9-terre-vivante). Le Hunter Speeder reste intégré au jeu principal.

### Essayer SPEE

Télécharger [SPEE-autonome.zip](https://raw.githubusercontent.com/darknigthmare/yautja-la-longue-chasse/codex/spee-9-hors-ligne/SPEE-autonome.zip) et extraire le dossier. Ouvrir `SPEE.html` dans un navigateur WebGL 2. Si les fichiers locaux sont bloqués, lancer `python3 -m http.server 8000 --bind 127.0.0.1` dans le dossier, puis ouvrir [SPEE en local](http://127.0.0.1:8000/SPEE.html).

- **Terre entière** au départ de Monaco. **O** lance la descente. Une fois au sol, **O** rejoint le poste. À l’arrêt, **O** inscrit le relevé et déclenche l’extraction jusqu’à 408 km.
- **P** ouvre le plan de vol. **Finnmark** vise le passage prévu des huit rennes à l’heure du jeu. **L** scanne une trace ou un animal. **K** ouvre le carnet.
- **SPEE-Bible.html** contient le [chapitre 9](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/6065bc36f530aa51b8e5d900492dcede4e9e883a/docs/spee-livraison/bible-spee-9.md), 57 fiches, 21 illustrations et sept profils interactifs. **SPEE-Carte.html** réunit l’atlas terrestre et une migration simulée de 28,19 km.

### Intégration et contrôles

[SPEE-Hunter-Speeder.zip](https://raw.githubusercontent.com/darknigthmare/yautja-la-longue-chasse/codex/spee-9-hors-ligne/SPEE-Hunter-Speeder.zip) contient les correctifs alternatifs pour les bases `87a2ef2d` et `6f2d6d73`, les fiches, les extraits OSM et les résultats de validation. Sur la branche publiée, la compilation Next.js et les 463 tests passent. Les contrôles Chromium portent sur les commandes, la sauvegarde et le retour au hangar, avec rendu logiciel.

Les distances sont à l’échelle WGS84. La résolution du relief et les détails urbains varient selon les sources. Sept repères urbains sont embarqués. Les imports locaux HGT et de tuiles vectorielles ont été testés. Les services facultatifs Mapzen et OpenFreeMap sont désactivés au départ et restent à valider sur réseau ouvert. La fluidité sur GPU physique et mobile réel reste à mesurer.

Données urbaines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Les crédits et les conditions propres aux autres données sont dans la bible et le jeu.

Les deux empreintes SHA-256 sont dans [SHA256SUMS.txt](SHA256SUMS.txt).

# SPEE 12 · Du hangar à l’hypersaut

[Télécharger le jeu autonome](https://raw.githubusercontent.com/darknigthmare/yautja-la-longue-chasse/refs/heads/codex/spee-12-hors-ligne/SPEE-autonome.zip) · [Code du jeu complet](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/codex/spee-12-pilotage) · [Chapitre 12](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/codex/spee-12-pilotage/docs/spee-livraison/bible-spee-12.md)

![Vaisseau-mère en hypersaut vers la Terre](SPEE-Hypersaut.png)

## Premier vol

Décompresse **SPEE-autonome.zip** puis ouvre **SPEE.html** dans un navigateur récent compatible WebGL 2. Le guide de démarrage, la bible illustrée de 66 fiches, la carte mondiale et deux extraits GeoJSON sont inclus. Si le navigateur bloque la sauvegarde locale, lance `python3 -m http.server 8000 --bind 127.0.0.1` dans le dossier décompressé et ouvre http://127.0.0.1:8000/SPEE.html.

- **Vaisseau-mère** donne la main au pilote. Sélectionne la Lune et appuie sur **J**. Tu peux modifier la trajectoire, couper le saut avec **J** ou freiner avec **X**. **B** active l’impulsion et **V** alterne les deux vues.
- **E** sur la passerelle rejoint le hangar en orbite locale. Avance jusqu’au siège et appuie deux fois sur **E**. La navette quitte le sas et tu pilotes dès la sortie.
- **P** ouvre la carte terrestre. Marque une cible pour la suivre à la main. **C** descend et **Espace** remonte. Le pilotage reste actif à 120 km. **R** demande le guidage et **H** appelle le retour au sas en orbite locale.
- **L** lance la prospection en orbite terrestre et **G** active le faisceau. **U** ouvre l’atelier au hangar ou sur Terre. Les ressources et installations sont conservées dans le profil du navigateur.

| Approche de Saturne | Vol manuel sur Terre |
|---|---|
| ![Le Clan Ship face aux anneaux](SPEE-Saturne.png) | ![Navette en vol atmosphérique](SPEE-Atmosphere.png) |

![Prospection et défense en orbite](SPEE-Prospection.png)

## Ressources et portée

Les distances sont physiques. Les vitesses d’impulsion et de saut sont fictives. Les 35 astres sont visitables en vol, 30 ont une surface accessible. Les 29 terrains hors Terre sont locaux et procéduraux. Le détail de la Terre dépend des données disponibles. Les options de tuiles en ligne sont désactivées par défaut.

Le fichier **SPEE-Hunter-Speeder.zip** contient les correctifs, les fiches et les résultats de validation du code [786e6320](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/786e63204c6e67e61356f31f62720f203fab25e5). Pour retrouver le Hunter Speeder, utilise le jeu complet. **SPEE-autonome.zip** lance directement SPEE.

Les empreintes SHA-256 sont dans [SHA256SUMS.txt](SHA256SUMS.txt). Les sources et licences figurent dans les documents distribués avec le jeu.

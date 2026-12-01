# La liste de nettoyage terrestre

La fiche T-UI-05 actualise les traces pendant le contrat et conserve leur état au débrief. Le joueur peut extraire la prise avec des traces encore présentes. Le jeu lit les appareils des dangers du contrat, les blessures effectivement reçues et la prise effectivement prélevée.

| Trace | Où elle apparaît | Quand elle disparaît |
| --- | --- | --- |
| Appareil actif | Neuf caméras, réseaux ou relais répartis entre Kimberley, les Everglades, le Congo, le Namib, l’Altiplano et Norilsk. Le repère indique le point de coupure. | L’action de terrain qui désactive son signal aboutit. Les caméras de quai et de fret de Kimberley partagent le même serveur. |
| Sang du chasseur | Une perte de vie en combat de chasse ou une blessure infligée par la patrouille armée d’ARGOS marque la case. Plusieurs blessures au même endroit laissent une seule flaque. | Revenir sur la case et utiliser une dose de dissolvant. Une nouvelle blessure peut y laisser une nouvelle trace. |
| Corps exposé | Le prélèvement d’une prise dotée d’un trophée laisse une trace sur la case du combat. Une adversaire épargnée repart vivante. | Utiliser une dose sur place. Le trophée scellé reste disponible pour l’extraction. |
| Technologie retenue | La liste d’ARGOS suit déjà les pièces abandonnées dans ses casiers. | Le retour de récupération comptabilise les pièces ramenées. |

Deux doses sont disponibles par sortie. Le nettoyage prend un tour de simulation et les dangers du terrain continuent d’agir. Ces deux valeurs sont des réglages du prototype. Le terrain et le débrief lisent le même état. Le journal reconstruit les traces à partir des actions de la sortie. Le choix de cacher un corps dans le décor et le décompte de traces dans l’honneur restent à réaliser.

Les quatre sprites représentent l’appareil, le corps, le sang fluorescent et la fiole de dissolvant bleu. Ils reprennent le cadre et le métal du signe de technologie V210. Les formes sources et les WebP transparents mesurent 128 × 128 pixels.

[Gameplay Terre, §12.1–12.3](../../campagne/TERRE_GAMEPLAY_MISSIONS_20261121.md) · [Production Terre, T-PRP-18](../../campagne/TERRE_PRODUCTION_COMPLETE_20261121.md) · [Maîtres SVG](../../../art-source/v212/earth-traces) · [Sprites du jeu](../../../public/game/interface/v212/earth-traces)

## Contrôles

En Chromium, le banc ouvre le composant du terrain de production à portée de la patrouille de Norilsk, au tour précédant son passage. Attendre déclenche la blessure. La liste passe à quatre entrées, puis à trois après utilisation d’une dose. Les trois caméras restent actives et une dose demeure dans la fiole. Le même parcours a été exercé sur ordinateur et sur mobile.

[Vue à 390 pixels](norilsk-390.png) · [Vue à 1 280 pixels](norilsk-1280.png) · [Tests du nettoyage, des appareils et de la relecture](../../../tests/earth-field-traces.test.mjs)

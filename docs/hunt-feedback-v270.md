# Dépeçage, trophées, sang, biomasque et médicomp — V270

## Résultat et périmètre

Cette livraison améliore les gestes de chasse existants dans le moteur Canvas et la capture vocale de la banque Congo. Elle repose sur la branche `feat/yautja-face-stealth-audio-20261207`, commit `0c41709e384a198e4083f3bf564b17630d9d6bcc`. Les scènes de contrôle utilisent les fonctions de production, leurs états réels et leurs images chargées. Elles ne constituent pas une partie complète de campagne ni une validation artistique humaine.

### Dépeçage et suspension

Un nouveau corps humain écorché est visible au sol après le dépeçage, puis tête en bas lorsque la suspension réussit. La montée suit la progression du rite. Le câble reste attaché à l'œillet des chevilles et au support réel de la carte ; son point fixe ne se déplace pas avec le corps. Le balancement s'amortit avec le temps de simulation. Une courte phase d'écoulement accompagne la suspension fraîche.

Le support conserve sa capacité, sa hauteur et ses règles de collision. Les dégâts, la perte d'appui, la portée et les obstacles continuent d'interrompre le travail. Si le support disparaît, le câble disparaît et le même corps revient au sol. Le mode mouvements réduits supprime le balancement. Le mode violence réduite emploie une silhouette sobre et évite de charger les deux nouveaux éléments anatomiques détaillés.

Le nouveau sprite est réservé aux humains biologiques. Les Yautja et la faune gardent une présentation distincte, encore procédurale pour la suspension : cette livraison n'introduit pas une nouvelle planche de carcasse pour chaque espèce.

### Extraction du crâne et de la colonne

Le nouveau geste **Prélever le crâne et la colonne** apparaît dans le menu anatomique de quatre adversaires humains combattants explicitement catalogués : `colonial-marine`, `colonial-sniper`, `oseris-iv--vey-jungle-marine` et `common--colonial-patrol`. La proie doit être digne et non protégée. L'outil, les mains libres, l'appui stable, la portée et la place dans le sac sont vérifiés par le même système de récolte que les autres pièces.

L'incision est suivie d'une levée du bras. La tête humaine possède sa propre image et son propre point cervical ; la colonne est une couche indépendante, découpée au rendu en huit segments joints. L'attache suit la main calculée du personnage. Pendant le retrait, les vertèbres encore dans le corps restent masquées par le sol. Après confirmation, la tête est retirée de la présentation du cadavre, y compris lorsqu'il est suspendu ultérieurement.

Le geste dure 4,2 secondes avant le ralentissement dû à l'usure. La prise **Crâne et colonne** occupe 2,4 kg et 3 volumes, avec le calcul de qualité des pièces osseuses. Elle rejoint le stock anatomique et le dépôt existants. Un seul spécimen et un seul reçu d'outil sont créés ; un callback de retour répété ne répète ni honneur ni usure. Les anciens trophées d'équipement gardent leur identité.

Cette distinction corrige un piège du catalogue V18 : certaines plaques et certains boucliers possèdent historiquement un `partId: skull`. Cette métadonnée ne leur ajoute plus une colonne ni les nouveaux effets de découpe humaine. Le véritable trophée du Cryostalker possède également un raccord articulé conservant sa propre texture. Les trois crânes réunis de l'Hydre et la pièce osseuse en éventail du Léviathan gardent leurs silhouettes dédiées ; une colonne fictive ne leur est pas ajoutée.

### Sang et fluorescence

Les impacts sur le joueur produisent désormais le même sang Yautja vert fluorescent que les adversaires de cette espèce. Les humains ont un sang rouge, les synthétiques un fluide blanc, les Xénomorphes un fluide acide distinct et les autres familles leurs profils propres. Seul le sang Yautja émet le halo bioluminescent. Ce halo ne le transforme pas en signature technologique du biomasque.

Les émissions sont déclenchées par les impacts et les gestes de simulation. Repeindre la scène ne crée aucun sang. Les gouttes tombent sur les plateformes ou le sol réellement présents, produisent des taches temporaires, puis expirent. Le budget est limité à 240 particules et 56 taches. La chaleur diminue avec l'âge du fluide et reste indépendante de la fluorescence. La pause immobilise le système ; les particules transitoires ne sont pas ajoutées aux sauvegardes.

### Capture sonore du biomasque

La banque vocale Congo affiche une bande rouge avec glyphes, repères, trace sonore et balayage. Les phases distinguent acquisition, capture, analyse et mémorisation. L'amplitude provient du PCM décodé des MP3 déjà présents, et la position suit le temps réel de leur lecture. Aucun microphone n'est utilisé.

Le raccord part d'un ordre d'enregistrement effectivement accepté et sauvegardé. Une sauvegarde refusée n'anime pas de capture réussie. La fréquence B déroule ses deux phrases, et la relecture possède son propre état de restitution. Pause du jeu, onglet masqué, reprise explicite, volume muet et mouvements réduits sont gérés. En cas de média indisponible, la transcription et les voix déjà validées restent accessibles, avec une trace vide et un état d'indisponibilité.

Ce raccord concerne le système de mimicry déjà actif dans Congo ; il ne crée pas une mécanique d'enregistrement universelle dans les autres cartes.

### Médicomp et réaction douloureuse

La présentation déroule ouverture du kit, tiroir, prise de la pince, positionnement sur la cuisse, fermeture douloureuse, reprise du souffle et rangement. Le corps se baisse, le bras rejoint la blessure, puis le torse et les mandibules réagissent au moment de la douleur. Le kit et la pince sont dessinés en couches vectorielles sur le personnage articulé.

Le geste est recalculé après adaptation aux proportions des personnages personnalisés. Les pieds restent plantés ; les membres ne sont pas étirés pour atteindre la cuisse. L'arme et le trophée tenu sont rangés pendant le soin puis restaurés. Les compagnons ne copient pas l'état de soin du joueur.

Un cri `yautja-pain`, le signal facial de douleur et un bruit perceptible par l'IA sont déclenchés une seule fois à un marqueur de la phase payée. Une pause, une interruption ou une reprise ne répète pas ce marqueur ni la consommation du médicomp. Le bruit de douleur porte à 420 unités avec une intensité de .68, choix de gameplay explicite. Le soin conserve sa durée historique (.65 s de préparation et 1.25 s d'application), son gain de 46 % de santé maximale et sa consommation d'une charge. La douleur n'inflige pas de dégâts supplémentaires.

## Vérification de la livraison

| Contrôle | Résultat et limite |
| --- | --- |
| Tests Node ciblés consolidés | **145 réussis, 0 échec, 0 ignoré** sur 12 fichiers couvrant modules, runtime natif, anatomie, catalogue, sauvegardes, médicomp, voix Congo et compatibilité Isles. |
| TypeScript strict ciblé | **18 fichiers vérifiés, 0 diagnostic**, dépendances réelles résolues. Ce n'est pas un `tsc` global ni un build de production. |
| ESLint des fichiers modifiés | **0 erreur** ; le warning historique `next/no-img-element` demeure sur les vignettes vocales. |
| QA Chromium chasse | **11 contrôles réussis**, 54 ressources chargées, aucune ressource nécessaire manquante, aucune erreur JavaScript. Scènes contrôlées employant simulation et rendu natifs. |
| QA Chromium biomasque | **8 contrôles réussis**, aucune erreur JavaScript ni ressource nécessaire manquante. Le média absent est une panne volontairement injectée. |
| Revue des images | Poses du médicomp, attache du câble, nouvelle tête humaine, jonction cervicale, retrait persistant de la tête, quatre fluides et affichage mobile inspectés. Les poses fixes ne certifient pas une animation cinématographique. |

Les résultats sont conservés dans [`production/hunt-feedback-v270`](../production/hunt-feedback-v270/). Le rapport navigateur de chasse enregistre les sommes des sources et des images utilisées ; celui du biomasque détaille ses contrôles et les erreurs observées. Le contrôle TypeScript consigne la portée et les sommes des 18 fichiers. Le rapport consolidé indique les commandes exécutées et les limites.

## Références, provenance et limites

Les deux pages fournies par l'utilisateur, [page 35](https://movie-screencaps.com/predator-1987/page/35) et [page 36](https://movie-screencaps.com/predator-1987/page/36), n'ont pas pu être récupérées. L'image jointe de 199 × 108 pixels confirme une direction visuelle du biomasque, mais ne permet pas de mesurer une animation exacte. Aucun résultat n'est présenté comme une reproduction plan par plan.

Les références primaires consultées pour les choix de présentation comprennent la [description de l'accessoire chirurgical original](https://entertainment.ha.com/itm/movie-tv-memorabilia/original-predator-surgical-tool-from-predator/a/997077-955.s), l'[entretien avec le superviseur sonore David Stone](https://designingsound.org/2010/08/06/predator-1987-exclusive-interview-with-david-stone/) et la [présentation du travail de MPC sur The Predator](https://www.mpcvfx.com/en/filmography/predator/). Cette dernière porte sur le film ultérieur et renseigne l'effet tête/colonne et le sang vert ; elle n'est pas présentée comme une source du médicomp de 1987.

Le nouveau corps et le nouveau crâne sont des créations générées, documentées dans [`asset-provenance.json`](../production/hunt-feedback-v270/asset-provenance.json) et [`art-prompts.md`](../production/hunt-feedback-v270/art-prompts.md). Les sons utilisent le système du jeu, sans reprise prétendue de la bande originale du film. Les temps, amplitudes, valeurs de bruit et articulations constituent une adaptation jouable.

Pour les contrats détaillés : [rites et sang](hunt-rituals-blood-v270.md), [capture vocale](biomask-audio-capture-v270.md), [animation du médicomp](hunt-medicomp-animation-v270.md).

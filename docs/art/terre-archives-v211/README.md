# Terre · Archives et dons

Le premier relevé ancien extrait ouvre le Registre des Anciens. Le feuillet de Nouvelle-Guinée ouvre le lecteur du Patient. Le terminal et la paroi gardent chacun leurs deux vues. Sept sorties supplémentaires donnent accès aux autres pièces du Patient. Le joueur peut consulter les emplacements de sa collection au clavier, à la souris et sur écran tactile.

| Fiche | Visuels et comportement |
| --- | --- |
| T-UI-12 · Registre des Anciens | Les vingt illustrations du §3 se consultent depuis le lecteur. L’index ouvre les dix-huit chasses historiques au retour de leurs relevés, la première marque d’Alang au retour de son dépôt et la fiche géographique de Norilsk dès l’ouverture du registre. [Collection des dix-neuf marques](#collection-des-dix-neuf-marques) |
| T-UI-13 · Dossier du Patient | Le terminal et son écran proviennent de la même illustration. L’extraction de T-CT-09C avec le feuillet consigne la copie dans le lecteur. Les sept chemises restent scellées jusqu’au retour de leur copie. Chaque feuillet rapporté ouvre sa pièce illustrée et sa transcription. La dernière extraction abaisse l’Indice de 10, avec un plancher de zéro. |
| T-UI-07 · Don au guerrier | Les cinq objets humains de T-PRP-20 disposent de photographies individuelles. À Norilsk, le joueur peut ouvrir leur catalogue au moment où le duel propose le gage, dans les deux variantes de T-CT-19A. La sauvegarde consigne l’issue du duel. Depuis la V212, les plaques de Dray peuvent être remises à Mira lorsqu’elles proviennent d’une époque antérieure. Les quatre autres objets sont consultables dans le catalogue. [Provenance et transfert des plaques](../terre-gage-v212/README.md) |

[Planche illustrée des vingt sites](registre-20-sites.webp) · [Écran du Mustang](lecteur-mustang.webp) · [Dossier du Patient](lecteur-patient.webp) · [Consultation sur mobile](lecteur-mobile.webp) · [Choix de Norilsk](don-norilsk.webp)

## Provenance des visuels

Les identifiants, lieux, objets et deux exceptions du Registre suivent le tableau de la bible de level design. Les graphismes des gravures et les détails de fabrication des objets sont des interprétations pour *La Longue Chasse*. Chaque chasse retrouvée doit conserver sa propre preuve de terrain. Les conditions de l’arme ancienne et de la réduction finale d’Indice de T-AN-32 figurent dans la bible de production.

[Level design Terre, §3](../../campagne/TERRE_MONDE_LEVEL_DESIGN_20261122.md) · [Fiches de mission T-CT-09C et T-CT-15B](../../campagne/TERRE_FICHES_MISSIONS_20261122.md) · [Production Terre, T-PRP-20 et T-AN-30/32](../../campagne/TERRE_PRODUCTION_COMPLETE_20261121.md) · [Terrain de chasse, §17](../../campagne/TERRE_TERRAIN_DE_CHASSE_20261121.md) · [Fiches visuelles T-PRP-20 et T-PRP-24](../../campagne/TERRE_PROMPTS_IMAGE_20261122.md)

Les captures montrent les composants React du jeu sous Chromium. Les deux archives ont été obtenues en rejouant des commandes acceptées par le simulateur de contrat. Pour le don, les trois ouvertures du duel de Norilsk ont été jouées jusqu’à la reddition de Mira. Les vérifications en largeur 1 130 et 390 pixels couvrent l’ouverture clavier, les vues de détail, les 20 sites, les huit emplacements, les cinq gages et le chargement des images.

[Table des vingt sites](../../../app/game/earthArchiveSitesV211.json) · [Rasters de production](../../../art-source/v211/terre) · [Ressources du jeu](../../../public/game/interface/v211/terre) · [Tests d’archives](../../../tests/earth-archives-v211.test.mjs)


## Dossier du Patient · huit feuillets

La bible fixe huit vols sur huit sites (T-AN-32), le lecteur (T-UI-13), la remise d’Indice et le terminal de Nouvelle-Guinée (T-CT-09C). Les sept nouveaux points de collecte, les légendes et les photographies de pièces sont des créations pour *La Longue Chasse*. Ils reprennent l’histoire interne d’ARGOS au §5 du document de level design. Les événements suivis appartiennent à cet univers de jeu. Les lieux du tableau indiquent où se trouve la **copie**, sans attribuer à ces sites le premier contact ou la première photographie.

| Feuillet | Site de collecte | Pièce | Terrain/époque |
| --- | --- | --- | --- |
| 01 | Nouvelle-Guinée | Feuillet du terminal ARGOS | T-CT-09C · E3 |
| 02 | Congo | Dossier de couverture de Varga | T-CT-07C · E3 |
| 03 | Altiplano | Premier prélèvement d’Echeverría | T-CT-16C · E3 |
| 04 | Bornéo | Relevé de piste de Mensah | T-CT-08C · E3 |
| 05 | Pantanal | Tirage d’Aiguille conservé par Varga | T-CT-03C · E3 |
| 06 | Everglades | Constat d’un scellé rompu, dossier OWLF | T-CT-05C · E4 |
| 07 | Alang | Offre de rachat de Weyland-Yutani | T-CT-14A · variante de collecte E3 |
| 08 | Norilsk | Cote des archives centrales d’Okonjo | T-CT-19A · E4 |

Après la mission de Nouvelle-Guinée, les sept sorties apparaissent dans les régions du registre. Le joueur y repère une relève en vision mouvement, copie une page dans l’intervalle de veille et la rapporte au dépôt. Une retraite laisse le feuillet scellé. Les rapports des parties antérieures ouvrent toujours la première page. La baisse d’Indice conserve l’exposition maximale pour la condition historique de la chasse au puma.

[Catalogue et terrains de collecte](../../../app/game/systems/earthPatientDossier.ts) · [Sept photographies de pièces](../../../public/game/interface/patient-argos) · [Contrôles de collecte, récompense et import de sauvegarde](../../../tests/earth-patient-dossier.test.mjs)

Le parcours Chromium a ouvert chaque feuillet au clavier à 390 et 1 100 pixels. Un journal contenant seulement la copie de la mine affiche une pièce consultable et sept chemises scellées. Les deux états utilisés proviennent d’ordres exécutés par le simulateur de terrain.

[Lecteur sur ordinateur](patient-huit-feuillets-1100.webp) · [Lecteur sur mobile](patient-huit-feuillets-390.webp)

La [planche photographique originale](../../../art-source/v212/terre/patient-plaque-photographique.png) mesure 1 024 × 1 536 pixels. Elle contient deux colonnes et quatre rangées. La première case a servi de recherche de ton pour le terminal. Les sept suivantes donnent, dans l’ordre de lecture, les pages 02 à 08. Chaque case de 512 × 384 est recadrée de deux pixels par bord puis exportée à 508 × 380 en WebP. La page 01 réutilise le feuillet et le terminal V211 comme dans les premières parties.

## Collection des dix-neuf marques

Le §3 de la bible de level design nomme dix-huit chasses passées. À Alang, le joueur laisse la première marque sur le site. Norilsk est un site récent sans chasse ancienne. Le compteur distingue les **19 marques** des **20 sites**. La remise de l’arme ancienne et l’inscription de l’Ancien demandent vingt marques dans T-AN-30. Les sources actuelles laissent donc cette récompense en attente.

Le registre des contrats propose dix-huit sorties de terrain qui reprennent les cartes et le rang du site. Chaque sortie conduit à l’objet ou au lieu décrit au §3. Le masque dans le pergélisol demande l’époque E4. La dix-neuvième entrée utilise la mission T-CT-15B du Mustang et son objectif « gravures », y compris dans une ancienne sauvegarde. Le détour de terrain, le nom des repères intermédiaires et leur position sur la carte sont des adaptations pour le jeu. Les identifiants T-AN-30-XX désignent les étapes jouables du fil T-AN-30.

À la marque, le joueur voit la planche du site. Il peut rapporter le sabre des Everglades ou le laisser et en garder le relevé. Dans la cale du Namib, le relevé porte sur le trophée yautja. La montre humaine près de lui est une provenance proposée pour le don. Le retour au dépôt scelle le relevé. Un repli volontaire permet de repartir. Le lecteur garde les planches fermées jusqu’à l’extraction et préserve les deux vues du Mustang.

Les deux captures sous Chromium présentent les composants du jeu et des rapports obtenus en jouant les sorties. Sur mobile, Alang est la première entrée de cette partie. Sur grand écran, les dix-neuf marques ont été consignées.

[Alang sur mobile](registre-alang-390.webp) · [Index après les dix-neuf marques](registre-complet-1100.webp) · [Parcours et choix](../../../app/game/systems/earthAncientRegister.ts) · [Tests de collecte, d’import et de reprise](../../../tests/earth-ancient-register.test.mjs)

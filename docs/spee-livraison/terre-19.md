# SPEE 19 · De la rue au dernier étage

## Prendre de la hauteur

Après le débarquement, active le masque avec **M** si nécessaire. Dans un quartier chargé, il indique la distance et le cap de la porte praticable la plus proche dans un rayon de 60 m. Un cadre turquoise signale le passage. Avance avec **ZQSD** ou **WASD** jusqu’aux marches. Au palier, décale-toi vers la volée voisine et repars en sens inverse. L’affichage donne le niveau courant, rez-de-chaussée compris.

**R** retrace le parcours vers la navette. **H** exige une colonne dégagée pour le treuil. Sors à découvert avant l’appel. La reprise sur une marche vérifie le niveau disponible. Si les données locales ont disparu, la navette reprend en vol de sécurité. La Terre reste indestructible.

Les marches, paliers, trémies, garde-corps, cloisons et ouvertures suivent un plan commun au rendu et aux appuis. Les volumes utilisent des enveloppes géographiques et des hauteurs OSM. Les plans et entrées sont fictifs, conformément aux principes de simulation de la bible Terre. Les formes hors tolérance, cours, surélévations, coupures de tuiles détectées et seuils trop pentus restent fermés. Une enveloppe admissible offre de deux à six niveaux, avec des marches de 18,2 cm au maximum.

Sur cinq districts intégrés, le relevé local a trouvé **97 enveloppes admissibles sur 14 698**. Sept sur la Riviera, treize à New York, deux à Singapour, quarante-huit à Vaduz et vingt-sept à Baltimore. Un parcours numérique depuis la rue jusqu’au palier suivant a réussi dans chacun de ces cinq districts. Ces chiffres ne mesurent ni la couverture mondiale ni la conformité des intérieurs réels.

## Ponts et circulation

L’import XML, les tuiles MVT et le script d’extraction conservent les sens uniques et les attributs géométriques de pont disponibles. Une altitude de tablier `ele` cohérente avec les rives est prioritaire. À défaut, `bridge:clearance` donne un dégagement qui s’ajoute à la surface sous le milieu de l’ouvrage et à 36 cm de dalle. La restriction routière `maxheight` ne définit aucune altitude. Les ouvrages sans valeur exploitable gardent un profil estimé. Les approches interpolées relient les deux rives, y compris sur les voies à plusieurs segments.

Sous 360 m, jusqu’à 36 véhicules simulés suivent la voirie résidente du quartier proche. Le graphe utilise au plus douze cellules et 640 segments. Un croisement visuel sans sommet commun ne crée aucune connexion. Les véhicules suivent la pente du tablier, freinent devant le pilote ou la navette et repartent quand la voie se dégage. La simulation reste locale, sans flux routier en direct, dégâts, véhicules pilotables ni persistance de la flotte. Une seule géométrie instanciée sert au groupe. Les données cartographiques proviennent notamment de [© contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), sous ODbL.

## Relevés photogrammétriques

Les [relevés PLY locaux](ciel-et-terrain.md#ajouter-ses-relevés-photogrammétriques) bénéficient d’une anticipation maximale de 2,5 s ou 1 100 m suivant la vitesse, le cap et la descente. Après les demandes courantes, le décodeur prépare un fichier supplémentaire. Ce maillage et son index de collisions restent invisibles et inactifs jusqu’à la demande effective du niveau de détail. Les limites communes restent fixées à cinq sites actifs, huit fichiers résidents, 20 Mio et une lecture à la fois. Aucun catalogue mondial de relevés n’est fourni.

## Contrôles

Les tests `spee-earth-levels` couvrent un aller-retour sur trois niveaux, la sauvegarde dans l’escalier, le refus du treuil à couvert, la perte du relevé, les hauteurs de tablier et l’arrêt de la circulation à un passage piéton. `spee-scans` vérifie la promotion du relevé préchargé sans nouvelle lecture et sans doubler les contacts. `spee-earth-uhd` vérifie sous Chromium le mouvement des instances et le rendu des couches de la scène.

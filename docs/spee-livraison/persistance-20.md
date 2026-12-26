# SPEE 20 · Mémoire des mondes

## Revenir sur ses traces

Après un forage sur une exoplanète, note le système et le monde. Reparcours l’orbite, visite un autre système et pose-toi. La première descente range les travaux et habitats précédents dans la sauvegarde. Un simple passage en orbite, une visée ou un saut annulé laisse les sols en place. La Terre reste protégée.

Dans **Pause**, ouvre **Sauvegardes SPEE**, puis **Mémoire des mondes**. Le sélecteur indique le système résident et les systèmes en réserve. Le même relevé apparaît dans l’aperçu d’un fichier à importer. Ouvre-le avant de créer une copie. **Forages** donne le nombre et la profondeur cumulée. **Accès souterrains** compte les entrées, y compris les deux extrémités d’une liaison. **Filiations** contient le nombre de traces héréditaires et la plus haute génération observée. La jauge mesure seulement le stockage des pages en réserve.

## Ce qui change pendant la visite d’un autre système

Le temps est celui de la simulation des habitats. Fermer le jeu ne fait pas vieillir les animaux. À la descente suivante, le moteur calcule la différence entre les horloges. La repousse du sol est intégrée sur 600 secondes au plus par reprise. Les parcelles tiennent compte de la nourriture et du stress. L’âge couvre la durée entière. Une succession dépend de la présence de congénères et, pour les prédateurs, de proies. Une parcelle stérile ou un animal isolé peut perdre sa lignée.

Huit régions actives et douze régions dormantes peuvent conserver des individus détaillés dans le système résident. Lorsqu’un habitat passe au résumé, le sol mémorise jusqu’à deux descendants représentatifs, avec graine, parent, génération, régime alimentaire, parcelle et âge. Une longue absence utilise une estimation déterministe des générations. Ce résumé ne conserve ni chaque animal ni un arbre généalogique complet.

## Limites de conservation

| Donnée | Plafond ou comportement |
| --- | --- |
| Mission active | 512 Kio hors réserve interstellaire |
| Systèmes en réserve | 192 pages et 6 Mio cumulés, la première limite atteinte s’applique |
| Terrain extrasolaire | 128 forages et 16 accès par système, répartis entre ses mondes |
| Fichier d’expédition | 14 Mio au maximum pour le paquet complet |
| Système solaire humain | Les modifications hors Terre conservent leur circuit de sauvegarde existant |
| Matériel de bord | Les avaries du registre local restent distinctes de la mission portable |

Quand le rangement est impossible, le jeu refuse le changement de sol. Aucun système ancien n’est supprimé pour libérer sa place. L’espace disque accordé par le navigateur peut être inférieur au plafond du jeu. Exporte régulièrement une copie vers un support indépendant.

## Contrôles de reprise

Une page comprend une version, un système, un générateur et les données de surface. Une page étrangère, tronquée, dupliquée ou produite par une version incompatible est rejetée. Les accès reliés d’une ancienne partie restent associés après séparation par système. Les objets de rendu et les commandes de chasse restent hors de ces pages.

Le test de transport cumule 1 280 forages et 20 accès sur dix systèmes, exporte la mission, relit la copie et réactive chaque page. Les autres cas couvrent une absence simulée de trente jours, un changement annulé, les sauvegardes anciennes et la reprise à pied. La référence de conception est le [chapitre de persistance](../spee/SPEE_Persistance.md). La reprise interstellaire universelle reste un chantier ouvert.

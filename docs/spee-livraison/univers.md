# SPEE 14 · Adresses stellaires et routes directes

## Explorer et partager

1. En vol libre, ouvrir les **Routes interstellaires** avec **Y**. Quitter d’abord le quai, une visite intérieure ou une sortie au sol.
2. Saisir `C0DE-2A7B-104F`, puis choisir **Ouvrir** ou appuyer sur **Entrée**. La carte présente Féraar 104F et son relais orbital. Douze caractères hexadécimaux suffisent, avec ou sans tirets.
3. **Explorer** propose une nouvelle adresse. **Copier** place l’adresse normalisée dans le presse-papiers. Si le navigateur refuse l’accès, le champ est sélectionné pour la copie manuelle.
4. Vérifier le point d’arrivée et la charge avant **Engager le transit**. Ouvrir une adresse ne dépense aucune énergie. Le transit consomme 22 points pour le vaisseau mère ou 28 pour la navette.
5. À l’arrivée, sélectionner un corps local et utiliser **J** pour le rejoindre. En vol libre, **Y** permet de repartir directement vers un autre système. Le registre conserve les huit dernières adresses procédurales et affiche séparément le système d’une commande active.

Le pilote peut inverser la traversée interstellaire avec **J** ou **K**. La position et la vitesse relatives à l’origine du trajet sont restituées au retour. Le temps simulé continue et le coût reste engagé. Après l’arrivée, **K** ramène au point de départ solaire initial pour 14 points, même après plusieurs transferts. Une sortie en orbite locale retrouve le même poste de pilotage. Un départ héliocentrique conserve le décalage par rapport au monde qui se déplace pendant l’expédition.

## Génération et échelles

`frontier.ts` définit le générateur `frontier-v1`. Une adresse identifie une cellule de 16 bits sur chacun des trois axes, soit **281 474 976 710 656 adresses possibles**. Cette grille est finie. Le pas est de huit années-lumière, avec un décalage déterministe par axe à l’intérieur de la cellule. La distance entre deux systèmes procéduraux est exprimée en années-lumière dans le registre. Les positions des 18 systèmes du catalogue d’origine restent schématiques et ne servent pas à inventer leur distance astronomique.

Les échantillons dépendent de l’adresse et du champ à générer. Un changement d’ordre de visite ne déplace ni les orbites ni les quais. L’identifiant stable de Féraar est `sys-c0de2a7b104f`. Sa première planète porte le suffixe `-b00` et le relais `-b20`. L’adresse fait foi quand deux noms se ressemblent.

Chaque cellule produit une étoile simple ou une paire, trois à six planètes, des lunes, parfois une ceinture ou une anomalie et, selon l’adresse, un relais. Le trafic local reconstruit sa patrouille et ses éventuels transports, éclaireurs, remorqueurs et navettes à partir des mêmes données. Les présences et les orbites sont fictives. Elles ne modifient pas les personnages ou les événements de la campagne.

Distances et rayons locaux sont exprimés en mètres, masses en kilogrammes et périodes en secondes. Les orbites elliptiques suivent la loi de Kepler avec un parent pour chaque lune et chaque station. Une paire d’étoiles orbite autour du barycentre. Les températures d’équilibre sont des estimations pour le choix du biome. Il n’y a pas de calcul gravitationnel à N corps. Les traversées interstellaires de six ou sept secondes sont une convention de jeu. Le schéma du registre comprime les distances.

## Pilotage et visibilité

Lors d’un saut local, une planète peut masquer sa lune ou son relais. Le calcul du couloir vérifie d’abord les segments de départ, de traversée et d’approche. En cas d’obstacle, il essaie au plus deux amplitudes, seize orientations et deux approches par orientation. La correction au manche reste possible. L’interception de sécurité continue de contrôler chaque déplacement face aux corps mobiles.

`StarView` charge les modèles d’un seul système à la fois et partage trois sphères entre les planètes et les lunes. Les maillages ont 24 × 16, 48 × 32 ou 96 × 64 segments. Le diamètre projeté commande le niveau de détail. Les seuils de montée sont 64 et 340 pixels, ceux de descente 50 et 280 pixels pour éviter les oscillations. Les tests de visibilité orbitale ont lieu sur le processeur avant chaque passe WebGL. Ils tiennent compte du champ de vision, des anneaux et des éclipses totales. Une éclipse partielle laisse les deux corps visibles. Un anneau transparent ne masque jamais une autre planète à lui seul.

## Sauvegarde et limites

- Le cache du catalogue retient huit systèmes générés. Les autres sont recréés sur demande. Les 18 systèmes initiaux et leurs 92 destinations restent accessibles par leurs identifiants historiques.
- Un seul état d’origine est conservé pendant un transfert réversible. L’arrivée le libère. La sauvegarde refuse les chaînes d’origines, les objets étrangers et les transferts incohérents.
- Les relevés et livraisons du catalogue initial restent permanents. Le registre conserve séparément 64 relevés et 64 livraisons procédurales. Les plus anciens sortent de la liste quand elle est pleine. L’échantillon d’une commande active est protégé. Une station sortie de l’historique peut proposer une nouvelle commande.
- Le retour sur une adresse reconstitue le système. Les patrouilles n’ont pas de simulation autonome persistante quand le joueur en est absent.

## Vérification

Depuis la racine du dépôt, exécuter `node --experimental-strip-types --test --test-isolation=none tests/spee-frontier-routes.test.mjs tests/spee-starflight.test.mjs tests/spee-frontiers.test.mjs`.

Les essais couvrent un échantillon de 1 024 adresses, les périodes et les distances orbitales, les deux coques, l’inversion après sauvegarde, le retour solaire, la reprise des contrats, la rétention bornée, les changements de niveau de détail et les éclipses. Pour vérifier visuellement le raccord, charger Féraar, observer le relais, sélectionner Féraar 104F I, engager **J**, puis ouvrir **Y** pour préparer le prochain départ.

# Vocalisations et PHG — continuation V279

10 décembre 2026. Suite du lot V278 de la PR #312, à partir de
`145ab27bdcbde05a74589a08af264ba67c287207`.

## Neutralisation physique par les lames

Le moteur de mêlée cherchait uniquement des ennemis et le boss. Un appareil
visible dans la trajectoire des lames ne pouvait pas être touché. Les leurres,
pièges de capture et capteurs de mouvement actifs partagent désormais leur
corps de contact entre les projectiles et les attaques de mêlée ordinaires.

La neutralisation exige une intersection pendant les frames actives de la
frappe. Elle respecte le sens du personnage, les murs, les couverts et le
nombre de contacts autorisé par cette attaque. Un appareil et une proie
partagent ce nombre de contacts : le dispositif ne donne pas une frappe
supplémentaire. Une exécution ou une projection verrouillée sur une proie ne
peut pas être redirigée vers un gadget. Les appareils ne procurent pas de
rebond aérien, de réaction de blessure ou de récompense d’exécution.

La position réelle compte. Une frappe debout ne détruit pas automatiquement
un petit appareil au sol sous sa trajectoire ; son masque n’est pas agrandi.
Un leurre fixé à hauteur du corps peut être atteint par les lames. Sa
neutralisation supprime l’émetteur, l’effet d’équipement et les sons en attente,
sans rembourser la charge et sans supprimer le cadavre. La sauvegarde et la
reprise conservent cette neutralisation ainsi que le contact déjà consommé.

## Protection au lancement limitée à l’origine du projectile

La courte protection de sortie du projectile ignorait auparavant tous les
dispositifs pendant 0,14 seconde. Un Combistick pouvait donc traverser un
appareil exposé devant le chasseur.

L’origine réelle du tir est désormais enregistrée au lancement. Seul un
appareil contenant cette origine bénéficie de la protection de sortie ; les
autres gardent leur collision, même pendant cette fenêtre. Un dispositif
volant qui rencontre le projectile à la deuxième frame ne devient pas
protégé. Le retour du Smart Disc n’utilise pas cette exemption.

Les checkpoints copient cette origine sans partager l’objet vivant, valident
ses coordonnées et acceptent les anciens projectiles qui ne possèdent pas
ce champ. Ils ne leur inventent pas une origine historique. Les murs et
acteurs conservent leur ordre de collision. Un Combistick intercepté reste un
seul objet physique récupérable ; la charge du dispositif demeure dépensée.

Les notes officielles IllFonic
[2.0](https://forum.predator.illfonic.com/t/patch-2-0-part-i/13475) et
[2.05](https://forum.predator.illfonic.com/t/patch-notes-2-05/14947) documentent
respectivement la destruction des Bear Traps avant activation et les contacts
de mêlée avec des objets du monde. Les masques 2D et la neutralisation commune
des trois appareils restent des adaptations de **La Longue Chasse** ; aucune
valeur officielle de résistance PHG n’est inventée.

## Fin réelle des enregistrements et des vocalisations

Les trois captures Congo réservent huit secondes dans la simulation. Les
fichiers natifs décodés mesurent environ 4,655, 3,831 et 4,011 secondes. La
préécoute gardait donc son état « lecture » après la fin réelle du son. Le
premier clic suivant l’arrêtait seulement ; un second clic était nécessaire
pour relancer le même extrait.

Le canal audio expose maintenant la présence de ses sources réellement
vivantes. La préécoute libère son canal à leur fin et revient au repos. Elle
actualise aussi cet état avant d’interpréter un nouveau clic, y compris si
l’événement de fin arrive entre deux frames de rendu. Un seul clic relance
l’extrait terminé ; cliquer pendant une lecture active l’arrête toujours.

Les reçus des vocalisations Yautja suivent également leurs couches audio.
Une couche différée garde le reçu vivant, mais le dernier arrêt l’expire.
La priorité d’un rugissement terminé ne bloque plus une nouvelle voix. Le
visage peut revenir au repos sans reconstruire un ancien événement vocal.

Une interruption du contexte audio observée par le canal annule les sources
qui lui appartiennent. La reprise du contexte ne ressuscite plus un son dont
le reçu est déjà invalidé. La preuve utilise un vrai `AudioContext`, sa
suspension/reprise et la mesure PCM par `AnalyserNode`.

Les durées de simulation des pièges, la cadence des répétitions, les prises,
les enveloppes et les identifiants déjà consommés ne sont pas remplacés.
Les anciens adaptateurs dépourvus de l’information de lecture effective
gardent leur limite temporelle bornée.

## Qualification

Les reproductions avant correction, les essais après correction et leurs
empreintes sont conservés dans
[`production/phg-mimicry-arsenal-20261210/v279/`](../../production/phg-mimicry-arsenal-20261210/v279/).
Les scripts Web Audio sont exécutables depuis le dépôt et raccordés au
workflow existant, avec les mêmes trois MP3 natifs.

| Contrôle final local | Résultat et portée |
| --- | --- |
| Lanceur PHG complet | **250/250**, zéro échec, annulation ou test ignoré ; 223,399 secondes |
| Nouvelles régressions | **23 cas** : 12 contacts/sauvegardes, 11 cycle audio/visage ; inclus dans les 250 |
| Recette native de chasse | **18/18**, 249 ressources servies, zéro manque, zéro erreur JavaScript collectée |
| Trois MP3 et reçu du cliquetis sous Chromium | **7/7**, après 0/7 sur la version antérieure |
| Suspension/reprise d’un vrai contexte audio | **8/8**, avec silence PCM après interruption pour l’enregistrement de calibration et le rugissement synthétique |
| TypeScript strict | **Zéro diagnostic**, cinq modules de production et leur graphe de 1 532 fichiers |
| Lint | **Réussi**, seuil zéro avertissement, treize fichiers modifiés ou nouveaux |
| Revues indépendantes de code | Aucun défaut bloquant relevé ; limites de couverture conservées dans chaque reçu |

La recette de chasse monte le vrai `HuntCanvas`, son fournisseur audio et le
callback d’écriture de campagne. Elle ajoute la fin naturelle de préécoute
et une neutralisation de leurre sur cadavre par la vraie touche de mêlée.
Ses rencontres restent contrôlées : elles ne valent pas parcours complet de
campagne ou essai d’une manette physique.

Le [reçu de qualification](../../production/phg-mimicry-arsenal-20261210/v279/qualification.json)
relie les résultats aux octets effectivement exécutés. Les 6 570 entrées
matérialisées surveillées avant et après le lanceur complet sont identiques.
Après ce lanceur, seule l’assertion du pilote de navigateur a été renforcée
pour exiger l’arrêt sonore **avant** la pause ; la recette finale 18/18 exécute
ce pilote renforcé. Les modules de production et les tests unitaires sont
restés inchangés.

Les premiers essais incomplets sont conservés : cinq manifestes JSON de
compilation manquaient dans le checkout local et le parcours navigateur élargi
demandait onze ressources originales supplémentaires. Tous ces fichiers ont
été rétablis depuis Git. La liste de préparation du navigateur compte
désormais 252 chemins bornés ; le contrôle de toute ressource manquante reste
actif. Ces essais incomplets ne sont pas comptés parmi les réussites finales.
Les résultats CI distants doivent être lus sur leur commit exact, séparément
de ce reçu local.

## Références et limites visuelles

Les trois rendus de production de l’Elder Sword ont pu être inspectés. Ils
établissent plusieurs corrections précises, notamment la suppression des
glyphes inventés et la poignée en tissu beige. L’édition d’image demandée a
cependant été refusée automatiquement ; aucun sprite corrigé n’est livré.
L’[audit artistique V279](phg-art-v279-20261210.md) contient les observations,
les références et le reçu du refus. Les cinq images V275 restent explicitement
non certifiées 1:1.

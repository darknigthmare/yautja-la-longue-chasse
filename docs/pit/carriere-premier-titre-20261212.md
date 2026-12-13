# THE PIT · Gardien du seuil

**Carrière de la campagne, règlement 1.** Cette étape de SYS14-R4-01, 02, 03, 04, 05 et 12 concerne le parcours existant. Les autres modes de THE PIT conservent leurs propres résultats et règles. La série de six duels PIT14-A reste distincte.

## Parcours à essayer

1. Depuis la cité ou un vaisseau, ouvrir THE PIT puis **Carrière d’arène**. Vérifier la tenue du chasseur, l’adversaire et l’arène. Choisir **Inscrire les participants**, vérifier la liste du cercle et confirmer avec **Entrer dans l’arène**. Le profil de duel conserve ses règles V147.
2. Remporter le duel contre Sekh. Revenir à la carrière. Le relais annonce les trois adversaires et leurs arènes. Les points de vie du chasseur passent d’un duel au suivant. Une défaite ou une sortie interrompt le relais, sans reprendre la victoire déjà acquise contre Sekh.
3. Vaincre le champion. Les trois épreuves remportées donnent le titre **Gardien du seuil**. Les dix points d’honneur sont portés au solde hors classement rituel. Aucun droit nouveau n’est transmis au tribunal ni aux rites.
4. Sortir depuis le verdict. Le bouton suit le lieu d’entrée géré par GameClient. Depuis l’accès du menu principal, il ramène au menu. Revenir après chargement et rejouer le champion depuis le tableau. La répétition garde le titre et ne verse aucun point supplémentaire.
5. En cas d’écriture refusée, réessayer depuis le verdict. Échap ou B demande une confirmation avant de renoncer. La fermeture forcée du jeu peut perdre un résultat encore en mémoire. Après rechargement, seuls les résultats confirmés font foi.

## Inscription et disponibilité

La réservation concerne le chasseur personnel et les incarnations du cercle de sa campagne. Chaque adversaire doit être distinct et les contenus de l’épreuve disponibles. Le navigateur réserve la place de J1 entre onglets de même origine avec Web Locks. Sans cette API, l’exclusion reste locale à la page. Aucun PNJ du monde ne quitte son poste.

L’inscription et chaque entrée relisent la sauvegarde principale et le journal de chasse. Une campagne remplacée, une progression différente ou une sauvegarde inaccessible bloquent le départ. Une activité de terrain, un secours en cours ou une blessure non stabilisée imposent de régler le retour ou les soins. Un membre stabilisé reste admis. La Fosse ne débite ni équipement ni soin.

Après le premier duel du relais, essayer **Se retirer…** ou Échap. **Garder les places** préserve les points de vie. **Confirmer le retrait** ramène à la fiche du relais sans toucher à la victoire contre Sekh. Si le départ est refusé, corriger la cause et réessayer depuis la même fiche. Les places restent réservées jusqu’à la fin, au retrait ou à la fermeture de cette séance, y compris pendant une sauvegarde en attente. Un rechargement abandonne les manches non réglées.

## Autorité et contrôles

Le compteur V1 de la campagne désigne la première épreuve encore ouverte. Le writer vérifie la progression d’une seule épreuve, l’honneur attendu et le registre recalculé depuis le propriétaire durable. Un ancien titre sans reçu garde sa valeur historique. Sa relecture ne déclenche aucun rattrapage. Une nouvelle récompense a un reçu par titre, indépendant de la fenêtre des 1 024 résultats du mode local.

```sh
node --test tests/pit-campaign-career.test.mjs tests/honor-sources-v169.test.mjs tests/campaign-coop-rewards.test.mjs
node scripts/qa-pit-career-v1.mjs
```

Le test du premier titre emploie les cinq adversaires enregistrés et des fins de manche préparées avec le moteur natif. Les tests de stockage exercent la relecture, les refus et les anciennes sauvegardes. Une partie complète au clavier ou à la manette et une revue artistique restent à qualifier. Le départ est celui de l’interface de campagne. La recette Chromium utilise le contrôleur réel, des verdicts préparés et un hôte de test. Elle vérifie aussi le refus d’une deuxième inscription, le changement de propriétaire, le retrait et la reprise après une lecture impossible. La marche physique depuis un vestiaire, la réservation d’individus historiques et le dépôt d’équipement restent ouverts.

## Relecture culturelle

- Référence du projet [SYS-14 R4](../campagne/approfondissement-systemique-20261207/SYS14-CARRIERE-RIVALITES-RETOUR-R4-20261208.md).
- Le chasseur voit les adversaires inscrits et les résultats confirmés de sa propre carrière.
- Le titre sportif est une règle originale du cercle de campagne.
- Le joueur entre, enchaîne trois adversaires en relais, affronte le champion et choisit sa sortie.
- Une défaite n’inflige ni blessure de campagne ni sanction de clan.

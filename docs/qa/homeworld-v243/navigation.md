# V243 — Vérification des longues liaisons naturelles

Le départ natif des Forges à pied, `(47650, 31670)`, vers l’entrée élite du Désert
de Verre, `(75383.298036, 57405.123639)`, était refusé par le wrapper de guidage
V242. Son message signalait un bâtiment ou un transport, alors que le dernier
segment ne rencontrait aucun obstacle.

Ce segment suit `v237-approach-glass-desert-district-6`, de `(69600, 54400)` à
l’entrée, sur **6517,461 unités**. Le planificateur V237 le vérifie par petits
balayages. Le wrapper passait ensuite tout le segment à la collision native en un
seul appel ; une liaison naturelle dépassant la limite de **1024 échantillons de
4 unités** était refusée par précaution. Les chaussées construites ne présentent
pas le même cas, car leur corridor convexe peut être reconnu directement.

La correction reste dans `homeworldInstanceAwareNavigationV242.ts`. Elle vérifie
les portions d’au plus **512 unités**, avec les collisions natives dans les deux
sens, lors de la composition de l’itinéraire et de son avancement. Le budget de
**512 portions par requête** est partagé entre tous les segments de la composition.
Son épuisement donne un refus explicite invitant à choisir un repère intermédiaire.
La polyline, les terrains, les empreintes des bâtiments, les transports garés et
la simulation des commandes ne changent pas.

`tests/homeworld-instance-aware-navigation-v243.test.mjs` couvre le raccord exact,
l’avancement sur le corridor long, le refus d’un segment long qui traverse un
véritable piédroit de la capitale, ainsi que la conservation de trois résultats
proches ou existants. L’empreinte de ces trois couples itinéraire/progression a
été calculée directement depuis le source V242 du commit
`a0e77c02ed21a599507cff53513590557b055197` :

```text
31177a552a1390cc41c8178e54902b60f83cfd9d9602f91246146299dd329610
```

La vérification ciblée s’exécute avec l’ancienne suite :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-instance-aware-navigation-v242.test.mjs tests/homeworld-instance-aware-navigation-v243.test.mjs
```

Ces contrôles portent sur le guidage et les balayages de collision. Le parcours
complet avec les commandes de déplacement et le règlement de campagne est suivi
séparément dans la vérification d’intégration V243.

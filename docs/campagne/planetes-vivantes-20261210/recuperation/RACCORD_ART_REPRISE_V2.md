# Raccord artistique à reprendre — sources préparées hors hôte

**10 décembre 2026. Brouillons non intégrés ; aucun parcours navigateur attesté.**

Le lot contient un composant SVG, son style et un registre explicite de 26 corps :
20 nouveaux portraits, quatre portraits de nouvelles planètes tirés de l’atlas initial
et deux auxiliaires. Les seize anciennes planètes de reconnaissance et les huit
chasses historiques gardent leurs portraits existants.

## Fichiers cibles après récupération

- `app/game/PlanetaryBodySpriteV1.tsx`
- `app/game/PlanetaryBodySpriteV1.module.css`
- `app/game/systems/planetaryArtV1.ts`
- `public/game/planetary-v1/atlas-production-recovery-v2.json`
- Les quatre PNG listés dans ce manifeste.

Les présentes sources sont conservées comme texte de reprise. Les copier à ces
emplacements seulement lors du raccord vérifié. Elles ne constituent pas une
modification active de `GalaxyMapPanel.tsx`.

## Rendu des portraits et maintien des interactions

Importer le composant depuis `./PlanetaryBodySpriteV1`. À chacun des usages de
portrait de corps déjà identifiés dans `GalaxyMapPanel.tsx` — marqueur, fiche et
corps voisin — conserver le bouton, ses coordonnées, ses attributs de sélection,
ses commandes et ses événements. Remplacer seulement le contenu visuel par :

```tsx
<PlanetaryBodySpriteV1
  bodyId={body.id}
  label={body.name}
  fallback={
    <img
      src={galaxyBodyVisualPath(body)}
      alt={body.name}
    />
  }
/>
```

Pour une image décorative à l’intérieur d’un bouton déjà nommé, omettre `label`
et garder le fallback avec `alt="" aria-hidden="true"`. Ce composant n'attribue
aucun scan, aucune découverte et aucun accès au sol.

Le fallback est conservé si l'identifiant ne figure pas dans le registre ou si
le PNG ne se charge pas. Aucune correspondance par biome, couleur ou nom approchant
ne peut attribuer le portrait d'un autre monde.

Les styles historiques qui ciblent seulement `img` ne s'appliquent pas au nouveau
`span > svg` : vérifier les dimensions du contenant, puis transmettre `className`
ou `style` selon le contexte réel. Aucun changement de disposition n'est déduit
d'une lecture partielle du fichier.

## Alpha et cadrage

Les images sources conservent leurs pixels. Des franges externes colorées ont
été observées ; leur absence n'est pas certifiée. La propriété optionnelle
`ellipse` accepte quatre valeurs normalisées :

```ts
{
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
}
```

Ces valeurs doivent être calibrées visuellement sur le sujet. Aucun masque n'est
appliqué par défaut. Un masque invalide est ignoré ; la géante annelée conserve
toujours sa cellule complète pour protéger ses anneaux. Une cellule d'atlas n'est
pas une boîte de collision, une géographie scientifique ni une validation humaine.

## Données d'approche à transmettre au dossier

Le parent a demandé l'extension suivante dans `GalaxyMapPanelProps` :

```tsx
export interface PlanetaryDossierApproachV1 {
  position: { x: number; y: number };
  aspect: number;
  selectedShipId: string;
  displayedSystemId: string | null;
}

renderPlanetaryDossier?: (
  body: GalaxyBodyNode,
  approach: PlanetaryDossierApproachV1,
) => ReactNode;
```

Au lieu où le corps de prévisualisation est effectivement rendu, préparer
l'approche avec les valeurs courantes du panneau :

```tsx
const dossierApproach =
  Number.isFinite(stageAspect) && stageAspect > 0
    ? {
        position: {
          x: flight.position.x / stageAspect,
          y: flight.position.y,
        },
        aspect: stageAspect,
        selectedShipId,
        displayedSystemId: selection.system?.id ?? null,
      }
    : null;
```

Puis appeler le callback seulement lorsque les coordonnées peuvent être décrites :

```tsx
{previewBody && dossierApproach
  ? renderPlanetaryDossier?.(previewBody, dossierApproach)
  : null}
```

Ce fragment est une instruction de raccord, pas un diff exécuté. Vérifier la
portée et l'unité de ces variables dans le fichier récupéré avant son insertion.
L'hôte doit contrôler au clic le système réel de la campagne, la coque acquise,
le scan reçu, la position orbitale actuelle, la proximité et l'absence de voyage
ou de scène incompatible. Une information affichée ne suffit pas à autoriser
le départ.

## Vérification requise

Relire le typage et les imports, les coordonnées de cellules, les limites
d'alpha et les chemins réels. Inspecter les 26 sujets à la taille du marqueur
et de la fiche. Vérifier qu'un portrait historique reste inchangé, qu'une erreur
d'image fournit le fallback et que la géante garde ses anneaux. Le déplacement
orbital, le focus, les clics, les scans et le départ réel conservent leurs tests
propres. Un rendu isolé ne vaut pas une preuve de navigation ou de reconnaissance.

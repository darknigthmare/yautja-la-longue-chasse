import { findBiomaskEdition } from "../biomaskEditions.ts";
import measurements from "./fpsBiomaskShapeDataV1.json" with { type: "json" };

// Visual vocabulary only. A model never selects a sensor, a range, an
// acquisition signal or a gameplay multiplier.
type Mark = readonly [number, number, number, number];
const optics = {
  jungle: [],
  city: [[-9, -5, -6, -6], [-6, -6, -4, -3], [4, -3, 6, -6], [6, -6, 9, -5], [-2, 8, 0, 5], [0, 5, 2, 8]],
  scar: [],
  celtic: [[-9, -3, -9, 3], [9, -3, 9, 3], [-9, -3, -5, -7], [9, -3, 5, -7], [-9, 3, -5, 7], [9, 3, 5, 7], [0, 6, 0, 9]],
  chopper: [[-8, -8, -8, 2], [-8, 6, -4, 6], [8, 8, 8, -2], [8, -6, 4, -6], [-3, -5, -3, -8], [3, 5, 3, 8]],
  wolf: [[-10, -5, -5, -2], [-8, -8, -5, -5], [10, -5, 5, -2], [8, -8, 5, -5], [-4, 5, -1, 8], [4, 5, 1, 8]],
  feral: [],
  boar: [[-10, -4, -7, 5], [-7, 5, -4, 2], [10, -4, 7, 5], [7, 5, 4, 2], [0, -9, 0, -5]],
  snake: [[-8, -2, -4, -6], [-4, -6, 2, -6], [8, 2, 4, 6], [4, 6, -2, 6], [-9, 4, -6, 4], [9, -4, 6, -4]],
  falconer: [[-11, -4, -5, -1], [11, -4, 5, -1], [-9, 1, -4, 4], [9, 1, 4, 4], [0, 5, 0, 8]],
  berserker: [[-10, 0, -7, 7], [-7, 7, -4, 4], [10, 0, 7, 7], [7, 7, 4, 4], [-5, -6, -2, -8], [5, -6, 2, -8]],
  fugitive: [[-10, 0, -6, 0], [10, 0, 6, 0], [-4, -5, 0, -8], [0, -8, 4, -5], [-4, 5, 0, 8], [0, 8, 4, 5]],
  dek: [[-9, -4, -6, -4], [-6, -4, -6, 4], [9, -4, 6, -4], [6, -4, 6, 4], [-3, 6, 0, 9], [0, 9, 3, 6]],
  enforcer: [[0, -11, 0, -4], [-9, -2, -5, -2], [9, -2, 5, -2], [-9, 2, -5, 2], [9, 2, 5, 2], [0, 5, 0, 8]],
} as const satisfies Record<string, readonly Mark[]>;

// Vitality and energy stay on their familiar red and cyan edges. The light
// of the shell is carried by the fine strokes, legend and optical guides.
const colours = {
  ember: ["#ffad94", "#fda489", "#ff4537", "#ff2236", "#00ecfa"],
  copper: ["#ffd7a6", "#ffa76d", "#ff8243", "#ff3829", "#20edf2"],
  bone: ["#ffe1a0", "#ffbc72", "#ffb448", "#ff542e", "#20edc8"],
  ice: ["#c2faff", "#78e8f4", "#76f8ff", "#ff314f", "#33dcff"],
  silver: ["#e6f0ff", "#a9c8ee", "#b6ddff", "#ff4853", "#45ebff"],
  amber: ["#fff3b1", "#ffcc67", "#ffcf49", "#ff4730", "#31e5dc"],
  jade: ["#cdffe1", "#81eaba", "#68ffc0", "#ff4f45", "#32ffdc"],
  violet: ["#f3dbff", "#d4b0fe", "#dd9fff", "#ff3d66", "#57deff"],
  crimson: ["#ffbeb6", "#ff8e86", "#ff6359", "#ff1339", "#3eeafa"],
} as const;
type Tone = keyof typeof colours;
type Optic = keyof typeof optics;
type Style = readonly [Optic, Tone];

const originals = new Map<string, Style>([
  ["jungle", ["jungle","ember"]], ["city", ["city","copper"]], ["scar", ["scar","ember"]],
  ["celtic", ["celtic","ice"]], ["chopper", ["chopper","amber"]], ["wolf", ["wolf","silver"]],
  ["feral", ["feral","bone"]], ["boar", ["boar","copper"]], ["snake", ["snake","jade"]],
  ["falconer", ["falconer","ice"]], ["berserker", ["berserker","crimson"]],
  ["fugitive", ["fugitive","violet"]], ["dek", ["dek","amber"]], ["enforcer", ["enforcer","silver"]],
  ["elder", ["city","amber"]], ["clan-voile-argent", ["snake","silver"]],
  ["clan-cuivre-remparts", ["celtic","copper"]], ["clan-entrelacs-forge", ["scar","ice"]],
  ["clan-os-grave", ["boar","bone"]], ["clan-cendre-balafree", ["chopper","crimson"]],
  ["clan-arete-acier", ["enforcer","ice"]], ["clan-veilleur-cendres", ["wolf","copper"]],
  ["clan-carapace-sombre", ["berserker","ember"]], ["clan-filigrane-cuivre", ["fugitive","copper"]],
  ["clan-patine-dunes", ["dek","jade"]], ["clan-gardien-ivoire", ["falconer","bone"]],
  ["concept-v133-requiem", ["wolf","amber"]], ["concept-v133-nova", ["falconer","crimson"]],
  ["concept-v133-instinct", ["boar","ice"]], ["concept-v133-glypic", ["snake","copper"]],
  ["concept-v133-tyrant", ["berserker","violet"]], ["concept-v133-warlord", ["celtic","crimson"]],
  ["concept-v133-paroxysm", ["chopper","silver"]],
]);
const editions = new Map<string, Style>([
  ["film-film-avpr-2007-biomask-wolf-usure-et-degats-du-casque", ["wolf","ember"]],
  ["film-film-badlands-2025-biomask-kwei-casque-et-silhouette", ["dek","bone"]],
  ["film-film-kok-2025-biomask-chasseur-feodal-masque", ["enforcer","amber"]],
  ["film-film-kok-2025-biomask-chasseur-viking-masque", ["boar","silver"]],
  ["film-film-predators-2010-biomask-tracker-silhouette-de-masque", ["boar","crimson"]],
  ["film-film-prey-2022-biomask-feral-masque-en-materiaux-organiques", ["feral","bone"]],
  ["film-grendel-king-warlord", ["berserker","amber"]],
  ["legacy-game-2010-avp-wolf", ["wolf","silver"]], ["comics-ahab", ["chopper","amber"]],
  ["comics-big-mama", ["snake","crimson"]], ["phg-biomask-phgoni-oni", ["berserker","crimson"]],
]);
const archiveCuts = new Set(["oldschool","archive-b",...Array.from({length:6},(_,i)=>`cicatrice-0${i+1}-source`)]);
// Six scar studies share their entire outer silhouette. Keep their visible
// diagonal, lateral, fractured, burnt, impact and crossed marks distinct.
const scarCuts:readonly (readonly Mark[])[]=[
  [[5,2,9,7],[11,2,15,7],[17,2,21,7]],
  [[3,4,10,4],[12,4,22,6]],
  [[9,2,13,5],[11,5,13,9],[13,5,20,5]],
  [[4,3,7,9],[8,3,10,6],[12,4,18,4]],
  [[6,3,9,3],[6,7,9,7],[15,5,18,5],[15,9,18,9]],
  [[7,2,19,9],[19,2,7,9]],
];
const scars=new Map<string,readonly Mark[]>(scarCuts.flatMap((cut,i)=>["jeu","source"].map(name=>[`cicatrice-0${i+1}-${name}`,cut] as const)));

/** Match the illustrated proportions and tint for each other edition, without
 * guessing lore from names. Thin crowns, broad mandibles and asymmetric ridges
 * give visibly different guide forms even inside the same collection. */
function illustratedStyle(m: readonly number[], archived:boolean):Style {
  const crown=m[1]-m[0], temples=m[5]-m[4], jaw=m[9]-m[8], chin=m[11]-m[10];
  const drift=(m[0]+m[1]-m[10]-m[11])*.5;
  const optic:Optic = crown<90?"enforcer":drift>17?"chopper":drift< -17?"snake":
    jaw>temples*.95?"boar":chin<temples*.36?"falconer":jaw<temples*.63?"dek":
      crown>temples*.91?"celtic":chin>temples*.63?"berserker":m[12]<3?"city":
        m[12]===3?"scar":m[12]===5?"fugitive":m[12]===6?"snake":m[12]===7?"wolf":"jungle";
  const red=m[13],blue=m[14];
  const tone:Tone = red< -5?"jade":blue>7?(red>4?"violet":"ice"):red>22?(blue> -5?"crimson":"copper"):
    blue< -18?(red>8?"bone":"amber"):red>9?"ember":archived?"ice":"silver";
  return [optic,tone];
}

function profile(id:string,m:readonly number[]){
  const edition=findBiomaskEdition(id);
  const archived=!!edition&&archiveCuts.has(edition.edition);
  const [optic,tone]=originals.get(id)??(edition&&editions.get(edition.id))??illustratedStyle(m,archived);
  const [ink,dim,sight,red,cyan]=colours[tone];
  const x=m.slice(0,12).map(v=>v*.1);
  const band=10+m[12]*.85;
  // The actual twelve edge samples form interrupted strokes, never letters.
  const contour:Mark[]=[
    [x[0],2,x[2],8], [x[1],2,x[3],8], [x[4],12,x[6],19], [x[5],12,x[7],19],
    [x[8],23,x[10],31], [x[9],23,x[11],31],
    [7,band,11,band+2], [19,band,15,band+2],
  ];
  // Editions with the same silhouette keep the difference in their finish.
  // Warm and cold pigments change opposite slopes of the crest.
  const warm=3*Math.tanh(m[13]/24),cold=3*Math.tanh(m[14]/24);
  const crest=edition&&scars.get(edition.edition);
  const seal:Mark[]=archived?
    [...(crest??[[9,2,9+warm,7],[17,2,17+cold,7]] as const),[10,23,16,23]]:
    [...(crest??[[8,2,13+warm,5],[18,2,13+cold,5]] as const),[13,21,13,28]];
  const alternate:Mark[]=[...contour,...seal];
  return {
    id,optic,tone,archived,alternate,
    palette:{ink,dim,sight,red,cyan,alert:"#ffe49a"},
    guides:optics[optic] as readonly Mark[],
    // Width of the two outer cheek ornaments. Keep all strokes well inside
    // the existing side gutter and the centre of the moving guide empty.
    cheek:(x[7]-x[6])/22,
    aperture:[.86+(x[5]-x[4])*.011,.92+(x[11]-x[10])*.011],
  } as const;
}

export type FpsBiomaskProfileV1=ReturnType<typeof profile>;
const profiles=new Map<string,FpsBiomaskProfileV1>();
const shapes:Readonly<Record<string,readonly number[]>>=measurements;

/** Strict catalogue keys only. Unknown identities keep the old default study. */
export function fpsBiomaskProfileV1(maskId?:string|null):FpsBiomaskProfileV1{
  const id=typeof maskId==="string"&&Object.hasOwn(shapes,maskId)?maskId:"jungle";
  const known=profiles.get(id);
  if(known)return known;
  const result=profile(id,shapes[id]);
  profiles.set(id,result);
  return result;
}

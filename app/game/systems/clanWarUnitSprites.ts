import data from "../data/clanWarUnitSprites.json";

export type ClanWarUnitFacing = "left" | "right";
export interface ClanWarUnitSpriteSource {
 id:string;unitId:string;label:string;facing:ClanWarUnitFacing;
 src:string;sha256:string;sheetSize:[number,number];
 sourceRect:[number,number,number,number];bounds:[number,number,number,number];
 groundPivot:[number,number];bibleRow:number;
}
export const CLAN_WAR_UNIT_SPRITES = data as unknown as {
 schema:string;sourceCommit:string;sourceManifest:string;sourceManifestBlob:string;
 bibleSha256:string;referenceBodyHeight:number;pose:"single-static-pose";
 mirrored:false;pixelEditingPerformed:false;humanArtValidated:false;canonCertified:false;
 entries:ClanWarUnitSpriteSource[];
};
const sources=new Map(CLAN_WAR_UNIT_SPRITES.entries.map(source=>[
 source.unitId+":"+source.facing,source,
]));

/** W3 identifiers only. The older RTS-U catalogue and private unit replacements
 * must not silently inherit another person's artwork or generated provenance. */
export function clanWarUnitSpriteSource(
 unitId:string,facing:ClanWarUnitFacing,expectedSourceLabel?:string,
){
 const source=sources.get(unitId+":"+facing);
 return source&&(expectedSourceLabel===undefined||source.label===expectedSourceLabel)?source:null;
}

/** All cells share the authored 480px standing reference. Crouched or striding
 * poses keep their original proportions instead of being stretched to stand.
 * The suggested alpha-bottom pivot is a render anchor, never a collision size. */
export function clanWarUnitSpriteGeometry(
 source:ClanWarUnitSpriteSource,bodyHeight=72,
){
 const nominal=Number.isFinite(bodyHeight)?Math.max(12,Math.min(192,bodyHeight)):72;
 const scale=nominal/CLAN_WAR_UNIT_SPRITES.referenceBodyHeight;
 return {
  scale,width:source.sourceRect[2]*scale,height:source.sourceRect[3]*scale,
  anchorX:source.groundPivot[0]*scale,anchorY:source.groundPivot[1]*scale,
  visibleWidth:(source.bounds[2]-source.bounds[0])*scale,
  visibleHeight:(source.bounds[3]-source.bounds[1])*scale,
 };
}

/** Native basalt measured inside the unchanged V81 canyon source.
 * Original source alpha is preserved over an opaque stone-coloured support.
 * The decorative skyline and arches never define structural coverage. Mirroring this glyph-free rock crop joins equal
 * boundary pixels while retaining one uniform native scale. */
export const HOMEWORLD_FOUNDATION_STONE_CROP_V90 = {
 x:720,y:400,width:120,height:160,
} as const;
export function homeworldFoundationStonePaintV90(source:{sourceWidth:number;sourceHeight:number}){
 const crop=HOMEWORLD_FOUNDATION_STONE_CROP_V90,scale=1050/source.sourceWidth;
 return{crop,scale,width:crop.width*scale,height:crop.height*scale};
}

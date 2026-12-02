import source from "../data/clanWarFieldArt.json";

/** Exact authored image cells for original W3 designs; no canonical approval inferred. */
export interface ClanWarFieldArt {
 id:string;sourceDesignId:string;kind:"props"|"structures";label:string;src:string;path:string;
 sha256:string;width:number;height:number;sourceRect:readonly number[];pivot:readonly number[];
 visibleBounds:readonly number[];frames:number;animated:boolean;
}
const entries=source.entries as ClanWarFieldArt[];
const byId=new Map(entries.map(entry=>[entry.id,entry]));
export const CLAN_WAR_FIELD_ART=entries as readonly ClanWarFieldArt[];
export function clanWarFieldArt(id:string,kind?:"props"|"structures"):ClanWarFieldArt|null{
 const entry=byId.get(id);
 return entry&&(!kind||entry.kind===kind)?entry:null;
}
export function nativeFieldSpriteUrl(id:string):string{
 const entry=clanWarFieldArt(id,"props");
 if(!entry)throw new RangeError("Unknown native field prop");
 return entry.src;
}

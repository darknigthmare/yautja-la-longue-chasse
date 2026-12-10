import manifest from './source-art-20261202.json';

export interface MobilitySourceArt {
 readonly id:string;readonly index:number;readonly name:string;readonly src:string|null;
 readonly sourcePath:string;readonly sourceBlob:string;readonly sha256:string;readonly bytes:number;
 readonly width:number;readonly height:number;readonly eligible:boolean;readonly alreadyPublic:boolean;
 readonly sourceNotes:string;readonly excludedReason:string|null;
 readonly usage:'catalogue-preview'|'source-correction-required';
 readonly motionStatus:'single-pose-static';readonly artValidated:false;readonly canonValidated:false;
}
/** Native source identity is independent from acquisition, control and persistence. */
export const MOBILITY_SOURCE_ART:readonly MobilitySourceArt[]=manifest.entries as readonly MobilitySourceArt[];
const byId=new Map(MOBILITY_SOURCE_ART.map(art=>[art.id,art]));
export function mobilitySourceArtRecord(id:string):MobilitySourceArt|null{
 return byId.get(id)??null;
}
export function mobilitySourceArt(id:string):(MobilitySourceArt&{src:string})|null{
 const art=mobilitySourceArtRecord(id);
 return art?.eligible&&art.src?art as MobilitySourceArt&{src:string}:null;
}
export function mobilitySourceDimensionsMatch(art:MobilitySourceArt,width:number,height:number):boolean{
 return width===art.width&&height===art.height;
}

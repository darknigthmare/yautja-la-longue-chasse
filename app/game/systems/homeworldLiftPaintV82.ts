import type {HomeworldConnectorV77,HomeworldLevelV77,HomeworldTransitV77} from './homeworldWorldV77';
import type {HomeworldConnectorNativeGeometryV82,HomeworldConnectorNativeLayoutV82} from './homeworldConnectorSupportsV82';

/** In the upper-floor view the pavement is the foreground of the shaft.
 * Its native flat landing supplies the visible front edge. The machinery
 * below that edge belongs underneath the terrace, not on top of its paving.
 * Passenger travel exposes both endpoint planes and keeps the complete shaft.
 * This only clips paint: native pixels, physical sockets and saves stay intact. */
export function homeworldLiftPaintWindowV82(
 connector:HomeworldConnectorV77,levelId:HomeworldLevelV77,transit:HomeworldTransitV77|null,
 art:HomeworldConnectorNativeGeometryV82,layout:HomeworldConnectorNativeLayoutV82,
):{readonly bottom:number}|null{
 if(connector.kind!=='lift'||transit?.connectorId===connector.id)return null;
 // upper/lower in native geometry refer to projected landings. Determine the
 // upper endpoint from those same projected sockets, not the current cabin.
 const fromIsUpper=layout.from.x===layout.upper.x&&layout.from.y===layout.upper.y;
 const upperLevel=fromIsUpper?connector.from.levelId:connector.to.levelId;
 if(levelId!==upperLevel||!art.upperSupportPixels?.length)return null;
 const front=Math.max(...art.upperSupportPixels.map(point=>point.y));
 if(!Number.isFinite(front)||front<art.upperSocket.y||front>art.sourceHeight)return null;
 return{bottom:layout.top+front*layout.scale};
}

/** Apply one world-space occlusion edge to independent native sources. An
 * absent cabin stays below the terrace; an empty call emerges continuously
 * through the same edge. Per-image percentages would make their floors drift. */
export function homeworldLiftPaintClipV82(
 window:{readonly bottom:number}|null,box:{readonly top:number;readonly height:number},
):{readonly visible:boolean;readonly clipPath:string|undefined}{
 if(!window)return{visible:true,clipPath:undefined};
 if(box.top>=window.bottom)return{visible:false,clipPath:undefined};
 const hidden=Math.max(0,box.top+box.height-window.bottom);
 return{visible:true,clipPath:hidden>0?`inset(0px 0px ${hidden}px 0px)`:undefined};
}

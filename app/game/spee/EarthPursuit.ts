import * as T from 'three';
import type {PlanetFrame} from './planetFrame';
import {geoToENU} from './geo';
import {tangent} from './planetGrid';
import {inverseGeo,type LatLon} from './planetGeodesy';
import {castAt,type FieldScene} from './earthCast';
import type {DutyRecord} from './earthLedger';
import {marshOf,waterline} from './earthShallows';
import {EarthCamp} from './EarthCamp';
import {EarthCompany,type StageFrame} from './EarthCompany';

/** A stable tangent chart for gait, footprints and the deck of the camp.
 * Only the matrix from here to the camera tangent changes when the pilot moves. */
export function sortieFrame(pad:LatLon,view:PlanetFrame):StageFrame{
  const origin=tangent(pad.lat,pad.lon);
  const local=(at:LatLon)=>{
    const {east,north}=geoToENU({...at,altitude:0},{...pad,altitude:0});
    return {x:east,z:-north};
  };
  const project=(at:LatLon)=>{
    const p=local(at),v=origin.project(p.x,p.z);
    return new T.Vector3(v.x,v.y,v.z);
  };
  return {origin,pilot:local(view),view,project};
}

export class EarthPursuit{
  readonly root=new T.Group();
  private company?:EarthCompany;
  private camp?:EarthCamp;
  private site='';
  constructor(){
    this.root.name='Piste terrestre';
    this.root.matrixAutoUpdate=false;
    this.root.visible=false;
  }
  illuminate(day:number){this.camp?.illuminate(day);}
  update(view:PlanetFrame,site:FieldScene|undefined,r:DutyRecord){
    this.root.visible=false;
    const key=site?[site.c.id,site.g.pad.lat,site.g.pad.lon,site.g.heading,site.op?.kind].join('/'):'';
    if(key!==this.site)this.disposeStage();
    if(!site)return;
    const distance=view.agl>900?Infinity:inverseGeo(site.g.pad,view).metres;
    if(distance>800){this.disposeStage();return;}
    if(view.passage||distance>390||view.agl>390)return;
    this.site=key;
    if(!this.company){this.company=new EarthCompany();this.root.add(this.company.root);}
    if(!this.camp){this.camp=new EarthCamp(site,r);this.root.add(this.camp.root);}
    const stage=sortieFrame(site.g.pad,view);
    this.root.matrix.multiplyMatrices(tangent(view.lat,view.lon).inverse,stage.origin.matrix);
    this.root.matrixWorldNeedsUpdate=true;
    this.root.visible=true;
    const members=castAt(site,r);
    const sheet=marshOf(site);
    if(sheet)stage.flood={sheet,level:waterline(sheet,site)};
    this.company.update(members,stage);
    this.camp.update(stage,site,r);
  }
  private disposeStage(){
    this.camp?.dispose();this.camp=undefined;
    this.company?.dispose();this.company=undefined;
    this.site='';
  }
  dispose(){
    this.disposeStage();
    this.root.removeFromParent();
  }
}

import * as T from 'three';
import type {Weather} from './weather.ts';
import type {Chart} from './planetGrid.ts';
import type { PlanetFrame } from './planetFrame.ts';

/** Fog for the last kilometres of air, shared by local geometry and the limb. */
export function planetHaze(frame:PlanetFrame,sun:T.Vector3,w?:Weather) {
  const daylight=T.MathUtils.smoothstep(sun.y,-.145,.24);
  const sunset=Math.exp(-Math.abs(sun.y+.008)*11);
  const color=frame.thermal?new T.Color(0x1e4358):
    new T.Color(0x101e39).lerp(new T.Color(0xaccfe4),daylight).lerp(new T.Color(0xe59577),.63*sunset);
  // A thinning atmosphere lets distant mountains emerge during the climb.
  const height=Math.max(0,frame.altitude);
  const low=1-T.MathUtils.smoothstep(height,2300,7600);
  let density=1/(29_000+height*(3+height/2300));
  if(w&&low>0){
    // Weather.visibility is a meteorological range. Convert the 2% contrast
    // envelope to the density coefficient of Three's exponential-squared fog.
    const blend=low*(frame.thermal?.32:1);
    density=Math.max(density,1.978/w.visibility*blend);
    if(!frame.thermal){
      color.multiplyScalar(1-.48*w.precipitation*low);
      color.lerp(new T.Color(0xcd9955),w.dust*low*daylight*.68);
      color.addScalar(w.lightning*low*.26);
    }
  }
  return {color,density};
}

/** The integrated sky already contains extinction. Apply this short-range
 * addition only to geometry passing through the same local water droplets. */
export function cloudMist(clearDensity:number,immersion:number){
  return Math.hypot(clearDensity,immersion*.00108);
}

// Linear diffuse reflectances for the lower hemisphere. The sea returns
// little diffuse light even when the surface shader has a strong glint.
const reflection={
  ocean:new T.Color(.024,.068,.108),forest:new T.Color(.084,.185,.073),
  wetland:new T.Color(.081,.158,.104),desert:new T.Color(.521,.347,.181),
  ice:new T.Color(.76,.853,.885),mountain:new T.Color(.236,.247,.25),
  grass:new T.Color(.171,.258,.099),
};
const axes=[[1,0],[-1,0],[0,1],[0,-1]];

export class EarthLightProbe {
  private center=new T.Vector3();
  private previous=new T.Vector3(Infinity,0,0);
  private ground=new T.Color();
  private sample=new T.Color();
  private open=1;
  private horizon=1;
  private span=0;
  readonly bounce=new T.Color();
  readonly sky=new T.Color();
  readonly groundLight=new T.Color();
  readonly stats={samples:0,openness:1};

  invalidate(){this.span=0;}

  update(chart:Chart,f:PlanetFrame,sun:T.Vector3,day:number,shade:number,front:T.Vector4){
    const agl=Math.max(0,f.agl),floor=f.altitude-agl;
    const influence=1-T.MathUtils.smoothstep(agl,280,6200);
    this.stats.samples=0;
    if(influence>0&&!f.thermal){
      const span=T.MathUtils.clamp(22+agl*.42,22,510);
      const d=this.center.setFromMatrixPosition(chart.matrix).distanceToSquared(this.previous);
      const first=this.span===0||d>(span*2)**2;
      if(first||d>(span*.22)**2||Math.abs(span-this.span)>span*.25){
        this.previous.copy(this.center);
        this.span=span;
        this.horizon=1;
        this.sample.setRGB(0,0,0);
        // Trace four local elevation angles. No raycasts or GPU readback.
        for(const [x,z] of axes){
          const q=chart.project(x*span,z*span);
          const rise=Math.max(0,q.height-floor-agl);
          this.horizon-=.25*rise/Math.hypot(rise,span);
          this.sample.add(reflection[q.biome]);
        }
        this.stats.samples=4;
        this.sample.multiplyScalar(.25);
      }
      const blend=first?1:1-Math.exp(-8*f.dt);
      this.ground.lerp(this.sample,blend);
      this.open+=(this.horizon-this.open)*blend;
    }else{
      this.invalidate();
    }
    const local=f.thermal?0:influence;
    const sky=this.stats.openness=1-(1-this.open)*local;
    const dusk=Math.exp(-Math.abs(sun.y+.008)*11);
    const diffuse=day*(.34*sky+.78*Math.max(0,sun.y)*(1-.68*shade));
    const flash=f.thermal?0:front.z;
    this.bounce.copy(this.ground).multiplyScalar(local*(diffuse+.015+flash*.18));
    this.bounce.g*=1-.24*dusk;
    this.bounce.b*=1-.44*dusk;
    this.sky.setRGB(.71+.23*dusk,.89-.24*dusk,1-.42*dusk)
      .multiplyScalar((.54+.46*sky)*(1-.22*front.y)+flash*.43);
    const g=this.groundLight.setHex(0x645c57).multiplyScalar(1-.76*local);
    g.r+=.68*this.bounce.r;
    g.g+=.68*this.bounce.g;
    g.b+=.68*this.bounce.b;
  }
}

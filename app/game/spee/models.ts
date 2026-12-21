/** Original survey-craft and scout silhouettes for the experimental expedition.
 * Lengths in metres. -Z is forward, +Y is up. No dependency on legacy rigs. */
import * as T from 'three';
import {WELL_Z} from './planetFrame';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type XYZ = [number, number, number];
const { PI, sin, cos } = Math;
const steel = 0x617584, bronze = 0xbb8153, dark = 0x233440, black = 0x0f1921;
const ice = 0x80f8ff, amber = 0xffae59;

/** Batch parts per rigid joint, with a second unlit draw for instrument lights.
 * Materials and geometries belong exclusively to the returned graph. */
export class Panels {
  private solid: T.BufferGeometry[] = [];
  private lights: T.BufferGeometry[] = [];

  add(shape: T.BufferGeometry, color: number, x: number, y: number, z: number, lit = false) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    if (geo !== shape) shape.dispose();
    geo.deleteAttribute('uv');
    geo.translate(x, y, z);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    const tint = new T.Color(color);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    (lit ? this.lights : this.solid).push(geo);
  }

  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number, lit = false) {
    this.add(new T.BoxGeometry(w, h, d), color, x, y, z, lit);
  }

  beam(color: number, a: XYZ, b: XYZ, width: number, lit = false) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const span = end.clone().sub(start);
    const middle = start.lerp(end, .5);
    const geo = new T.BoxGeometry(width, width, span.length());
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), span.normalize()));
    this.add(geo, color, middle.x, middle.y, middle.z, lit);
  }

  // Octagonal cross sections, specified from the nose towards the stern.
  shell(color: number, sections: [z: number, x: number, y: number, rx: number, ry: number][]) {
    const vertices: number[] = [];
    const rings = sections.map(([z, x, y, rx, ry]) =>
      Array.from({length: 8}, (_, k) => {
        const a = (k + .5) * PI / 4;
        return [x + cos(a) * rx, y + sin(a) * ry, z];
      }));
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i - 1], b = rings[i];
      for (let j = 0; j < 8; j++) {
        const k = (j + 1) % 8;
        vertices.push(...a[j], ...a[k], ...b[k], ...a[j], ...b[k], ...b[j]);
      }
    }
    const front = rings[0], back = rings[rings.length - 1];
    for (let i = 1; i < 7; i++) vertices.push(...front[0], ...front[i + 1], ...front[i], ...back[0], ...back[i], ...back[i + 1]);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    this.add(geo, color, 0, 0, 0);
  }

  build(name: string) {
    const root = new T.Group();
    root.name = name;
    for (const parts of [this.solid, this.lights]) {
      if (!parts.length) continue;
      const mesh = new T.Mesh(mergeGeometries(parts), parts === this.lights
        ? new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
        : new T.MeshStandardMaterial({ vertexColors: true, roughness: .48, metalness: .32 }));
      parts.forEach(part => part.dispose());
      root.add(mesh);
    }
    return root;
  }
}

// The Earth retrieval variant opens two real deck leaves. The walkable
// compartment and closed sill retain the dimensions of the hangar vehicle.
export function createShip(recoveryBay=false): T.Group {
  const hull = new Panels(), gear = new Panels(), ramp = new Panels(), backrest=new Panels(),cushion=new Panels();
  const hatch = new T.Group(), rotors = new T.Group();
  hatch.name='aft-hatch';
  rotors.name='in-flight';
  const leaves:T.Group[]=[];
  if(recoveryBay) {
    const fore=WELL_Z-.98,aft=WELL_Z+.98;
    hull.shell(dark, [[-7, 0, 1.65, .28, .12], [-3.6, 0, 1.23, 2.32, .65], [-1.4, 0, .8, 2.4, .21],[fore,0,.8,2.18,.21]]);
    hull.shell(dark, [[aft,0,.8,2.004,.21],[4,0,.8,1.93,.21]]);
    hull.box(steel,0,.96,(fore-1.4)/2,3,.08,fore+1.4);
    hull.box(steel,0,.96,(aft+4)/2,3,.08,4-aft);
    for(const s of [-1,1]){
      hull.box(dark,s*1.391,.8,WELL_Z,1.146,.382,1.96);
      hull.box(steel,s*1.16,.96,WELL_Z,.68,.08,1.96);
      const leaf=new Panels();
      leaf.box(dark,s*.41,.8,WELL_Z,.82,.38,1.96);
      leaf.box(steel,s*.41,.96,WELL_Z,.82,.08,1.96);
      for(let j=0;j<7;j++){
        leaf.box(black,s*.403,1.005,WELL_Z+(j-3)*.255,.675,.01,.198);
        leaf.box(j%2?amber:ice,s*.758,1.008,WELL_Z+(j-3)*.255,.043,.015,.153,true);
        leaf.box(bronze,s*.749,.596,WELL_Z+(j-3)*.255,.074,.044,.18);
      }
      leaves.push(leaf.build('belly-door'+s));
    }
  }else{
    hull.shell(dark, [[-7, 0, 1.65, .28, .12], [-3.6, 0, 1.23, 2.32, .65], [-1.4, 0, .8, 2.4, .21], [4, 0, .8, 1.93, .21]]);
    hull.box(steel, 0, .96, 1.3, 3, .08, 5.4);
  }
  hull.shell(steel, [[-2.8, 0, 3.89, 1.38, .08], [-.3, 0, 4.12, 1.98, .32], [3.95, 0, 3.87, 1.66, .22]]);
  hull.shell(bronze, [[-3, 0, 4, .19, .035], [0, 0, 4.35, .58, .16], [3.96, 0, 4.06, .33, .09]]);
  for (const s of [-1, 1]) {
    hull.shell(dark, [[-5.7, 1.13*s, 1.64, .25, .12], [-2.64,1.9*s,1.79,.49,.5],[-1.28, 1.89*s, 2.3, .52, 1.65],
      [2.4, 1.92*s, 2.35, .72, 1.67], [4, 1.65*s, 2.25, .48, 1.56]]);
    // Paired dorsal heat exchangers and stepped wing-root armour.
    hull.shell(bronze,[[-2.8,1.63*s,2.09,.12,.064],[-.98,1.91*s,3.8,.34,.25],
      [1.65,2.04*s,3.75,.4,.22],[4.05,1.8*s,3.12,.34,.17]]);
    for(let i=0;i<9;i++){
      const z=-.6+i*.38;
      hull.beam(steel,[.68*s,4.36-z*.061,z],[1.45*s,4.16-z*.063,z+.23],.135);
      hull.beam(black,[.7*s,4.36-z*.061,z+.158],[1.42*s,4.15-z*.063,z+.38],.093);
      hull.box(i%3?steel:ice,s*1.76,1.57+i*.155,4.03,.37,.075,.09,i%3===0);
    }
    hull.beam(bronze,[s*1.01,2.02,-4.41],[s*.54,1.95,-6.29],.101);
    hull.beam(steel,[s*1.86,3.32,3.94],[s*2.02,2.23,4.1],.18);
    hull.beam(black,[s*1.33,1.07,4],[s*2.25,1.59,4.1],.23);
    hull.beam(steel,[s*1.37,3.75,4.13],[s*1.79,3.33,4.1],.19);
    // Swept pylons and twin segmented vector thrusters.
    hull.shell(steel, [[-4.9, 1.44*s, 1.6, .29, .12], [.6, 2.88*s, 1.45, 1.86, .65], [3.8, 2.88*s, 1.48, 1.17, .27]]);
    hull.shell(bronze, [[-5.22, 1.57*s, 1.9, .18, .06], [1.4, 3.93*s, 2, 1.07, .22], [3.88, 4.8*s, 2.96, .14, .23]]);
    hull.shell(black, [[-2.75, 2.71*s, 2, .53, .58], [.4, 3.35*s, 2, 1.11, 1.11], [4.67, 3.35*s, 2, .93, .86]]);
    // Vectored lift outlets. Deployment places the jet roots on the lower lips.
    for (const z of [.3, 3.3]) {
      hull.add(new T.CylinderGeometry(.31, .46, .28, 12), steel, s*3.35, 1.32, z);
      hull.add(new T.CylinderGeometry(.38, .39, .06, 12), black, s*3.35, 1.17, z);
    }
    for (let i = 0; i < 4; i++) {
      const z = .1 + i;
      hull.shell(i === 3 ? bronze : steel, [[z, 3.35*s, 2.25, 1.04, .94], [z + .9, 3.35*s, 2.34, .98, .75]]);
      hull.beam(steel, [s*1.65, 3.56, z], [s*2.85, 2.8, z + .48], .22);
    }
    hull.beam(bronze, [s*2.55, 2.77, .12], [s*3.1, 4.57, 4.28], .28);
    hull.beam(ice, [s*2.69, 3.05, 1.12], [s*3.14, 4.4, 4.3], .048, true);
    for (const [radius, color, depth] of [[.85, bronze, 4.67], [.75, dark, 4.73], [.57, ice, 4.78], [.45, black, 4.82], [.29, 0x419caf, 4.87],[.18,ice,4.91]]) {
      hull.add(new T.CylinderGeometry(radius, radius, .12, 32).rotateX(PI / 2), color, s*3.35, 2, depth, color === ice);
    }
    for(let i=0;i<18;i++) {
      const a=i*PI/9;
      const x=s*3.35+.725*sin(a), y=2+.725*cos(a);
      hull.add(new T.BoxGeometry(.185,.23,.58).rotateZ(-a),i%3?steel:bronze,x,y,4.64);
      hull.add(new T.BoxGeometry(.079,.148,.02).rotateZ(-a),black,x,y,4.938);
      hull.beam(i%3?steel:ice,[s*3.35+.31*sin(a),2+.31*cos(a),4.898],
        [s*3.35+.45*sin(a+.18),2+.45*cos(a+.18),4.896],.036,i%3===0);
    }
    for (const z of [-2.32, 2.82]) {
      gear.box(black, 2.17*s, .08, z, .84, .16, 1.3);
      gear.box(steel, 2.17*s, .175, z, .63, .065, .91);
      for (const dz of [-.24,.24]) {
        hull.add(new T.CylinderGeometry(.145,.145,.69,10), dark, s*2.17,1.135,z+dz);
        hull.add(new T.CylinderGeometry(.158,.158,.09,10), bronze,s*2.17,.838,z+dz);
        gear.add(new T.CylinderGeometry(.087,.087,.85,10),0xadbdc7,s*2.17,.63,z+dz);
      }
      gear.box(bronze,s*2.17,.146,z+.6,.62,.066,.094);
    }
    const leaf=new Panels();
    leaf.box(dark,s*.597,2.33,3.95,1.194,2.65,.15);
    for(let i=0;i<5;i++) leaf.box(i%2?steel:0x42545d,s*.574,1.29+i*.511,4.039,1.04,.488,.052);
    leaf.beam(black,[s*.125,1.35,4.09],[s*.934,3.42,4.09],.108);
    leaf.beam(bronze,[s*.1,1.59,4.117],[s*.815,3.42,4.117],.043);
    leaf.box(black,s*.057,2.315,4.07,.08,2.57,.062);
    leaf.box(ice,s*.058,2.23,4.105,.023,.82,.02,true);
    leaf.box(amber,s*.54,3.274,4.104,.48,.042,.022,true);
    hatch.add(leaf.build('hatch-leaf'+s));
    const rotor=new Panels();
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      rotor.beam(i%3?0x223337:0x85eaff,[.295*sin(a),.295*cos(a),0],
        [.528*sin(a+.36),.528*cos(a+.36),.044],.061);
    }
    const fan=rotor.build('reactor'+s);
    fan.position.set(3.35*s,2,4.953);
    rotors.add(fan);
    // Rear opening, deck lights and transparent canopy frame.
    hull.beam(bronze, [s*1.29, .93, 4.02], [s*1.29, 3.8, 4.02], .23);
    hull.beam(amber, [s*1.29, 1.14, 4.15], [s*1.29, 3.33, 4.15], .045, true);
    hull.box(ice, s*.91, 1.013, 1.93, .04, .018, 4.1, true);
    hull.beam(steel, [s*1.55, 3.89, -2.74], [s*1.31, 1.59, -5.68], .2);
    hull.beam(black,[s*1.46,3.91,-2.62],[s*.89,3.39,-1.29],.13);
    hull.beam(steel,[s*.89,3.39,-1.29],[s*1.15,2.01,-1.17],.134);
    hull.beam(bronze,[s*.78,3.41,-1.28],[s*1.04,2.07,-1.15],.046);
    hull.beam(ice,[s*.83,3.15,-1.26],[s*.926,2.66,-1.21],.013,true);
    hull.beam(steel,[s*.4,3.49,-1.32],[s*.89,3.39,-1.29],.11);
    hull.beam(amber,[s*.37,3.475,-1.28],[s*.8,3.391,-1.25],.012,true);
    hull.box(black,s*.931,2.199,-1.27,.345,.359,.244);
    for(let j=0;j<5;j++){
      hull.box(steel,s*.931,2.083+.052*j,-1.143,.256,.024,.016);
      hull.box(j===4?amber:ice,s*.931,2.083+.052*j,-1.13,.028+j*.035,.015,.008,true);
    }
    hull.beam(ice, [s*1.07, 3.63, -1.32], [s*1.07, 3.63, 3.97], .04, true);
    for (let i = 0; i < 3; i++) {
      const z = .6 + 1.22*i;
      hull.box(steel, s*1.29, 2.26, z, .15, 2.47, .12);
      hull.beam(bronze, [s*1.29, 3.4, z], [s*.94, 3.78, z], .15);
      hull.box(ice, s*1.21, 2.74, z, .024, .62, .05, true);
    }
    ramp.beam(bronze, [1.13*s, 1.02, 4], [1.13*s, .04, 7], .09);
    ramp.beam(ice, [.95*s, 1.023, 4], [.95*s, .023, 7], .036, true);
    hull.box(dark, .71*s, 1.51, -.81, .34, 1.02, 1.43);
    for (let i = 0; i < 6; i++) hull.box(i % 3 ? amber : ice, .71*s, 2.03, -1.3 + i*.18, .22, .02, .08, true);
    hull.box(bronze, .54*s, 1.68, .01, .13, .52, .6);
    backrest.box(steel, s*.405, 2.02, .497, .09, 1.09, .12);
    backrest.beam(bronze, [s*.028, 2.09, .52], [s*.29, 2.34, .52], .067);
    backrest.beam(ice, [s*.028, 2.09, .56], [s*.29, 2.34, .56], .019, true);
    for (let j = 0; j < 5; j++) {
      hull.box(steel, s*1.27, 1.52, .75 + .47*j, .18, .59, .39);
      hull.box(black, s*1.17, 1.52, .75 + .47*j, .05, .42, .27);
      hull.box(j ? amber : ice, s*1.14, 1.56, .75 + .47*j, .033, .045, .15, true);
    }
  }
  hull.box(bronze, 0, 3.75, 4.01, 2.7, .23, .18);
  hull.box(black,0,3.52,-1.34,.9,.16,.207);
  for(let i=-6;i<=6;i++) hull.box(i%4?steel:amber,.059*i,3.457,-1.23,.038,.033,.02,i%4===0);
  for(let i=0;i<6;i++) {
    if(recoveryBay&&i<5)continue;
    hull.box(steel,0,1.004,1.21+i*.49,1.65,.008,.451);
    hull.box(black,0,1.01,1.21+i*.49,.488,.007,.332);
  }
  cushion.box(black, 0, 1.29, 0, .98, .58, .84);
  cushion.box(steel, 0, 1.46, 0, 1.04, .3, .97);
  backrest.box(black, 0, 2.04, .38, .94, 1.24, .24);
  backrest.box(bronze, 0, 2.64, .38, .83, .14, .29);
  hull.box(dark, 0, 1.67, -1.7, 2.98, .77, .73);
  for (let i = -10; i <= 10; i++) {
    hull.box(ice, .12*i, 1.98 + .03*cos(i), -1.31, .073, .12 + .04*cos(i), .02, true);
  }
  // Incline and edge strips use the same 1-in-3 grade as hangarFloor.
  const grade = Math.atan(1 / 3);
  ramp.add(new T.BoxGeometry(2.26, .08, Math.sqrt(10)).rotateX(grade), steel, 0, .46, 5.5);
  for (let i = 1; i < 12; i++) ramp.box(dark, 0, 1.016 - i/12, 4 + .25*i, 1.77, .027, .09);
  const slide=ramp.build('boarding-ramp');
  for(const mesh of slide.children) (mesh as T.Mesh).geometry.translate(0,-1,-4);

  const ship = hull.build('survey-craft');
  const canopy = new T.Mesh(new T.PlaneGeometry(3, 3.7), new T.MeshStandardMaterial({
    color: 0x568b9f, transparent: true, opacity: .09, roughness: .19, side: T.DoubleSide,
  }));
  canopy.position.set(0, 2.78, -4.18);
  canopy.rotation.x = Math.atan(3/2.3);
  ship.add(gear.build('landing-gear'),slide,rotors,hatch,canopy,backrest.build('pilot-backrest'),cushion.build('pilot-cushion'),...leaves);
  setShipFlying(ship, false);
  return ship;
}

export function landingConfiguration(clearance:number) {
  const down=(low:number,high:number)=>1-T.MathUtils.smoothstep(clearance,low,high);
  return {gear:down(7,25),ramp:down(.015,2.6),door:down(.015,.95)};
}

// Visual attitude follows the horizontal velocity in the pilot's frame. The
// simulation remains the sole owner of position, heading and collision tests.
export class FlightPose {
  private last=-Infinity;
  private forward=0;
  private lateral=0;
  pitch=0;
  roll=0;
  rotor=0;
  drive=0;
  brake=0;
  speed=0;

  sample(time:number,yaw:number,vx:number,vz:number,clearance:number) {
    const elapsed=time-this.last;
    this.last=time;
    const dt=elapsed>=0&&elapsed<.4?elapsed:Infinity;
    const blend=1-Math.exp(-9*dt);
    const forward=vx*sin(yaw)-vz*cos(yaw), side=vx*cos(yaw)+vz*sin(yaw);
    this.forward+=(forward-this.forward)*blend;
    this.lateral+=(side-this.lateral)*blend;
    const bank=T.MathUtils.smoothstep(clearance,3,28);
    this.speed=Math.min(1,Math.hypot(this.forward,this.lateral)/38);
    this.pitch=T.MathUtils.clamp(-.0036*this.forward,-.145,.145)*bank;
    this.roll=T.MathUtils.clamp(-.006*this.lateral,-.23,.23)*bank;
    this.drive=T.MathUtils.clamp(this.forward/38,-1,1);
    this.brake=T.MathUtils.clamp((Math.hypot(this.forward,this.lateral)-Math.hypot(vx,vz))/18,0,1);
    this.rotor=Number.isFinite(dt)?(this.rotor+dt*(1.9+this.speed*9))%(2*PI):time*1.9%(2*PI);
  }
}

export function setShipFlying(ship: T.Group, flying: boolean, hatchOpen = false, cruise = true,
  configuration=landingConfiguration(flying?26:0), rotorAngle=0) {
  const legs=ship.getObjectByName('landing-gear')!;
  legs.visible=configuration.gear>0;
  legs.position.y=.87*(1-configuration.gear);
  const ramp=ship.getObjectByName('boarding-ramp')!;
  ramp.visible=configuration.ramp>0;
  // Slide horizontally out of its cassette before lowering the free end.
  const slide=T.MathUtils.smoothstep(configuration.ramp,0,.62);
  const tilt=T.MathUtils.smoothstep(configuration.ramp,.62,1);
  ramp.position.set(0,.884+.116*tilt,4-Math.sqrt(10)*(1-slide));
  ramp.rotation.x=-Math.atan(1/3)*(1-tilt);
  const hatch=ship.getObjectByName('aft-hatch')!;
  hatch.visible=!hatchOpen&&configuration.door<1;
  const fans=ship.getObjectByName('in-flight')!;
  fans.visible=flying&&cruise;
  for(let i=0;i<2;i++){
    hatch.children[i].position.x=(i===0?-1:1)*1.207*configuration.door;
    fans.children[i].rotation.z=(i===0?-1:1)*rotorAngle;
  }
}

// Pressure garment over the same articulated survey rig. The helmet seals
// onto a fixed neck ring. The rear life support unit leaves the lift lug free.
const ceramic = 0xd8ded9, enamel = 0xff8440;
function pressureSuit(b: Panels) {
  b.add(new T.DodecahedronGeometry(1).scale(.375, .35, .252), ceramic, 0, .468, 0);
  b.box(dark, 0, .48, -.206, .31, .224, .114);
  b.box(ice, 0, .53, -.267, .208, .028, .016, true);
  b.add(new T.CylinderGeometry(.228, .212, .14, 14), black, 0, .75, 0);
  b.add(new T.CylinderGeometry(.237, .246, .068, 14), enamel, 0, .73, 0);
  b.add(new T.SphereGeometry(1, 16, 10).scale(.261, .274, .276), ceramic, 0, 1, -.016);
  // Two nested spherical segments form the insulated visor seal and sun filter.
  for (const [radius, gap, color] of [[.28, .34, dark], [.29, .49, 0x996028]]) {
    b.add(new T.SphereGeometry(radius, 12, 6, PI+gap, PI-2*gap, .56+gap, PI-1.12-2*gap),
      color, 0, 1, -.028);
  }
  b.add(new T.SphereGeometry(.294, 10, 1, PI+.63, .78, 1.14, .053), 0xf2bc74, 0, 1, -.028);
  b.box(black, 0, 1.197, -.224, .235, .084, .103);
  b.box(0xe4fdff, 0, 1.197, -.279, .193, .042, .016, true);
  b.box(dark, 0, .409, .235, .47, .61, .184);
  b.box(ceramic, 0, .425, .317, .38, .534, .076);
  for (const s of [-1, 1]) {
    b.add(new T.CylinderGeometry(.106, .106, .073, 10).rotateZ(PI/2), steel, s*.244, 1, -.005);
    b.add(new T.CylinderGeometry(.053, .053, .014, 10).rotateZ(PI/2), ice, s*.283, 1, -.005, true);
    b.beam(black, [s*.205, .88, .041], [s*.218, .69, .209], .063);
    b.beam(enamel, [s*.072, .359, -.179], [s*.264, .649, -.116], .101);
    b.add(new T.CapsuleGeometry(.071, .346, 3, 8), steel, s*.216, .439, .275);
    for (const y of [.302, .571]) b.add(new T.CylinderGeometry(.076, .076, .056, 8), enamel, s*.216, y, .275);
    b.box(ice, s*.219, .434, .345, .031, .178, .01, true);
    b.beam(ceramic, [s*.031, .796, .116], [s*.162, .622, .235], .05);
  }
  for (let i=0; i<4; i++) b.box(dark, 0, .442 + .055*i, .356, .217, .031, .012);
  b.box(black, 0, .16, .322, .381, .124, .148);
}

export function showSamples(actor: T.Group, count: number) {
  if (actor.userData.samples === count) return;
  actor.userData.samples = count;
  for (let i=0; i<3; i++) actor.getObjectByName('eva-sample-' + i)!.visible = i < count;
}

function scoutArmour(waist: Panels, head = waist, visor = waist) {
  const shell = 0x72838a;
  waist.add(new T.DodecahedronGeometry(1).scale(.36, .34, .23), dark, 0, .49, 0);
  waist.box(black, 0, .47, .19, .39, .48, .16);
  for (let i = 0; i < 4; i++) waist.box(i === 3 ? bronze : shell, 0, .35 + .095*i, .27, .33 + i*.027, .077, .08);
  waist.box(ice, 0, .505, .32, .03, .32, .02, true);
  waist.add(new T.CylinderGeometry(.13, .16, .23, 8), black, 0, .79, 0);
  head.add(new T.IcosahedronGeometry(1,1).scale(.216, .225, .213), bronze, 0, .98, -.02);
  head.add(new T.SphereGeometry(1,16,6,0,PI*2,0,PI*.49).scale(.223,.138,.235),steel,0,1.077,-.014);
  head.add(new T.TorusGeometry(.221,.022,5,20).rotateX(PI/2),dark,0,1.08,-.013);
  waist.add(new T.TorusGeometry(.105,.025,5,12),bronze,0,.433,.349);
  waist.add(new T.CylinderGeometry(.082,.082,.043,12).rotateX(PI/2),black,0,.433,.346);
  waist.add(new T.CylinderGeometry(.047,.047,.021,8).rotateX(PI/2),ice,0,.433,.368,true);
  visor.shell(steel, [[-.29, 0, .87, .078, .094], [-.19, 0, .96, .18, .19], [.03, 0, .97, .21, .225]]);
  for (const s of [-1, 1]) {
    visor.beam(ice, [s*.016, .97, -.24], [s*.14, 1.01, -.2], .036, true);
    head.beam(bronze,[s*.04,1.08,-.2],[s*.07,1.209,-.031],.034);
    head.beam(bronze,[s*.07,1.209,-.031],[s*.098,1.092,.194],.034);
    visor.beam(black,[s*.051,.903,-.262],[s*.184,.927,-.113],.035);
    waist.beam(steel,[s*.04,.201,.226],[s*.31,.31,.162],.077);
    waist.beam(bronze,[s*.27,.228,.182],[s*.285,.612,.128],.063);
    waist.box(dark,s*.243,.091,.119,.122,.163,.211);
    waist.box(bronze,s*.243,.108,.223,.118,.074,.022);
    waist.box(ice,s*.243,.119,.235,.048,.01,.006,true);
    for (let i = 0; i < 4; i++) {
      const x=s*(.038+i*.064);
      const hose=new T.CatmullRomCurve3([
        new T.Vector3(x,1.02,.08),
        new T.Vector3(x*1.12,.905,.215),
        new T.Vector3(x*1.15,.783,.26),
        new T.Vector3(x*1.37,.615+i*.052,.344),
        new T.Vector3(x*1.42,.335+i*.083,.419),
      ]);
      waist.add(new T.TubeGeometry(hose,10,.031,6,false),i%2?0x171e27:black,0,0,0);
      for (const t of [.22,.59,.9]) {
        const p=hose.getPoint(t);
        const band=new T.CylinderGeometry(.035,.035,.034,8);
        band.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),hose.getTangent(t)));
        waist.add(band,t===.59?bronze:steel,p.x,p.y,p.z);
      }
    }
    waist.beam(bronze, [s*.04, .36, -.17], [s*.3, .64, -.12], .12);
  }
}

// A masked field scout carrying survey instruments. Pivots at hips, knees,
// shoulders and elbows keep the same skeleton when the cloak is engaged.
export function createHunter(eva = false, kit?:{
  head:Panels;visor:Panels;harness:(body:Panels)=>void;fit:(side:number,hand:Panels,shin:Panels,boot:Panels)=>void;
}): T.Group {
  const waist = new Panels(), suit = eva ? 0x55646a : 0x473e35;
  waist.shell(suit, [[-.21, 0, .13, .16, .15], [0, 0, .19, .28, .29], [.19, 0, .17, .15, .16]]);
  waist.box(bronze, 0, .075, 0, .5, .11, .38);
  if (eva) pressureSuit(waist);
  else {
    scoutArmour(waist,kit?.head,kit?.visor);
    kit?.harness(waist);
  }
  const actor = new T.Group(), body = waist.build('scout');
  actor.add(body);
  if (eva) {
    actor.name = 'eva-scout';
    for (let i=0; i<3; i++) {
      const sample = new Panels();
      sample.box([0x48dfed, 0xe5b562, 0xcd95ff][i], (i-1)*.113, .16, .402, .084, .064, .018, true);
      body.add(sample.build('eva-sample-' + i));
    }
    showSamples(actor, 0);
  }
  for (const s of [-1, 1]) {
    const thigh = new Panels(), shin = new Panels(), boot = new Panels(), arm = new Panels(), hand = new Panels();
    if (eva) {
      thigh.add(new T.CylinderGeometry(.147, .126, .28, 8), ceramic, 0, -.19, 0);
      shin.add(new T.CylinderGeometry(.135, .111, .239, 8), ceramic, 0, -.198, 0);
      shin.add(new T.CylinderGeometry(.126, .121, .067, 8), enamel, 0, -.322, 0);
      boot.box(dark, 0, -.031, -.039, .218, .086, .378);
      arm.add(new T.DodecahedronGeometry(1).scale(.207, .171, .222), ceramic, 0, -.054, 0);
      arm.add(new T.CylinderGeometry(.123, .114, .064, 8), enamel, 0, -.211, 0);
      hand.add(new T.CylinderGeometry(.138, .109, .219, 8), ceramic, 0, -.156, 0);
      hand.add(new T.CylinderGeometry(.113, .102, .077, 8), dark, 0, -.268, 0);
    } else {
      for(let j=0;j<3;j++){
        const y=-j*.071;
        arm.shell(j===1?bronze:steel,[[-.215,s*.048,y-.04,.088,.035],
          [.01,s*.073,y+.03,.167-j*.016,.088],[.226,s*.102,y-.064,.095,.028]]);
        arm.beam(j===1?ice:dark,[s*.021,y,.197],[s*.142,y-.045,.203],.018,j===1);
        shin.add(new T.CylinderGeometry(.104,.109,.032,8),j===1?bronze:steel,0,-.249-.043*j,0);
      }
      thigh.add(new T.CylinderGeometry(.149,.132,.076,8),dark,0,-.177,0);
      thigh.box(steel,s*.12,-.2,.087,.07,.19,.103);
      hand.box(bronze,s*.063,-.155,.081,.128,.249,.116);
      for(let j=0;j<4;j++) {
        hand.box(j===1&&s===-1?ice:dark,s*.063,-.07-.046*j,.145,.096,.018,.024,j===1&&s===-1);
        hand.box(steel,s*.062,-.35,(j-1.5)*.043,.05,.139,.032);
      }
      boot.box(steel,0,.022,.121,.189,.089,.057);
    }
    thigh.add(new T.CylinderGeometry(.144, .1, .45, 7), suit, 0, -.2, 0);
    thigh.box(steel, s*.104, -.25, -.026, .085, .27, .21);
    shin.add(new T.CylinderGeometry(.119, .076, .435, 7), dark, 0, -.21, 0);
    shin.add(new T.DodecahedronGeometry(.125), bronze, 0, -.014, -.044);
    shin.box(steel, 0, -.229, -.084, .144, .27, .087);
    boot.box(black, 0, 0, -.049, .197, .15, .34);
    boot.box(steel, 0, .04, -.142, .198, .09, .177);
    arm.add(new T.CylinderGeometry(.116, .079, .363, 7), suit, 0, -.179, 0);
    arm.add(new T.DodecahedronGeometry(1).scale(.193, .15, .21), s < 0 ? bronze : steel, 0, -.055, 0);
    hand.add(new T.CylinderGeometry(.124, .085, .32, 8), steel, 0, -.14, 0);
    hand.box(black, 0, -.353, 0, .135, .18, .16);
    if (s < 0) hand.box(ice, -.107, -.114, 0, .041, .095, .123, true);
    if(!eva) kit?.fit(s,hand,shin,boot);
    const leg = thigh.build('hip' + s), calf = shin.build('knee' + s), foot = boot.build('ankle' + s);
    const shoulder = arm.build('shoulder' + s), forearm = hand.build('elbow' + s);
    leg.position.set(s*.16, 0, 0);
    calf.position.y = -.45;
    foot.position.y = -.44;
    shoulder.position.set(s*.35, .641, 0);
    shoulder.rotation.z = s*.124;
    forearm.position.y = -.37;
    leg.add(calf);
    calf.add(foot);
    shoulder.add(forearm);
    body.add(leg, shoulder);
  }
  animateHunter(actor, 0, false, false);
  return actor;
}

export function animateHunter(group: T.Group, time: number, moving: boolean, cloaked: boolean) {
  const phase = time * 10, step = moving ? sin(phase) : 0;
  const body = group.children[0];
  // Keep the planted boot level, with the pelvis supported by the straight leg.
  body.position.y = .075 + .89*cos(.49*step);
  body.rotation.y = .075 * step;
  body.rotation.x = moving ? -.09 : -.02 + .014*sin(3*time);
  for (const s of [-1, 1]) {
    const bend = moving ? .8 * Math.max(0, s*cos(phase)) : 0;
    body.getObjectByName('hip' + s)!.rotation.set(s*.49*step + bend*.5 - body.rotation.x, 0, 0);
    body.getObjectByName('knee' + s)!.rotation.x = -bend;
    body.getObjectByName('ankle' + s)!.rotation.x = -s*.49*step + bend*.5;
    body.getObjectByName('shoulder' + s)!.rotation.set(-.52*s*step, 0, s*.124);
    body.getObjectByName('elbow' + s)!.rotation.x = moving ? .55 : .22;
  }
  if (group.userData.cloaked !== cloaked) {
    group.userData.cloaked = cloaked;
    body.traverse(part => {
      if (!(part instanceof T.Mesh)) return;
      const m = part.material;
      m.transparent = cloaked;
      m.opacity = cloaked ? .16 : 1;
      m.depthWrite = !cloaked;
      m.needsUpdate = true;
    });
  }
}

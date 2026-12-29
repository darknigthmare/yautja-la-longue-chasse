/** Local coordinates in metres. The centre of the paired barrels is on
 * x=0, bow towards -Z. Carrier reference = the skiff's cradle. */
export type FoeShip = 'conque' | 'carene' | 'reserve' | 'argent' | 'harponneur' | 'ecu';
type XYZ = [number, number, number];
export const cannonMouths: Record<string, XYZ> = {
  'classic-predator-spaceship': [.98, 1.27, -4.72], 'wolf-ship': [.82, 1.58, -3],
  'feral-spaceship': [1.3, .72, -4.2], 'kwei-ship': [3.42, 2.3, -5.3],
  carrier: [26, 13.8, -12.5],
};
/** Each jacket is centred at (x,y,z). Its last collar extends 5% of the
 * tube length past the forward end. Keep the visual and the socket together. */
export const batteries:Record<FoeShip,[XYZ,number,number]>={
  conque: [[2.2,-1.5,-11.6],3.4,.34],
  carene: [[4.2,-.2,-10],3.2,.4],
  reserve: [[2.7,-1.9,-9.4],3,.34],
  argent: [[3.4,-2.2,-10.6],3.4,.4],
  harponneur: [[3.6,-1.7,-8],3.4,.36],
  ecu: [[3.4,-1.9,-13],3.8,.46],
};
export function fleetSockets(id:FoeShip):XYZ[]{
  const [[x,y,z],length]=batteries[id],front=z-length*.55;
  return [[x,y,front],[-x,y,front]];
}
export function shotSocket(id:string):XYZ {
  if(Object.hasOwn(batteries,id))return fleetSockets(id as FoeShip)[0];
  return cannonMouths[id]??cannonMouths['classic-predator-spaceship'];
}

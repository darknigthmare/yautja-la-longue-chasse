import {units} from './spaceDrive';

const key='spee.flight-units';
let metric=true;
try{ if(typeof localStorage!=='undefined')metric=localStorage.getItem(key)!=='clan'; }catch{}
export const showMetres=()=>metric;
export function changeScale(){
  metric=!metric;
  try{localStorage.setItem(key,metric?'si':'clan');}catch{}
  return metric;
}
const one=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1});
const whole=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0});
export function distanceLabel(m:number,si=metric){
  if(!si)return units(m);
  const a=Math.abs(m);
  if(!Number.isFinite(a))return '—';
  if(a<9999.5)return (a<100?one:whole).format(m)+' m';
  if(a<9.995e8)return (a<999950?one:whole).format(m/1000)+' km';
  return one.format(m/1e9)+' M km';
}

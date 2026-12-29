import {herdFiles, herdUrl, trafficSheets} from '../app/game/spee/earthModels.ts';
import humans from '../app/game/data/humanBodiesV1.json' with {type:'json'};
import decor from '../app/game/data/decorKitV1.json' with {type:'json'};
import arena from '../app/game/spee/data/exoArena.json' with {type:'json'};

export const models=[
  ...herdFiles.map(herdUrl),
  ...Object.values(trafficSheets).map(name=>decor.base+name+'.glb'),
  ...new Set([...humans.civil,humans.preysModel,...Object.values(humans.preys).map(p=>p.body),
    ...arena.hall.captives.map(p=>p.body).filter(Boolean)].map(name=>humans.base+name+'.glb')),
];

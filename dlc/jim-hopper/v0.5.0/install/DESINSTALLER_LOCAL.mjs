import { existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
const root=resolve(process.argv[2]||'.');
const target=resolve(root,'private-dlc','gameplay','predator-hopper-1987');
if(existsSync(target)) rmSync(target,{recursive:true,force:true});
console.log('PREDATOR HOPPER désinstallé localement : '+target);

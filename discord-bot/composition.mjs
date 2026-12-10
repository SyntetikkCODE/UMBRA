import {PREDEFINED_ROLES,roleLabel} from '../src/roles.mjs';
const normalize=value=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
const aliases=new Map(PREDEFINED_ROLES.map(role=>[normalize(roleLabel(role)),role]));
for(const [label,role]of [['infanterie','Infanterie'],['entryfrag','Infanterie'],['builder','Builders'],['pilot','Pilote'],['sniper','Sniper'],['medecin','Medic']])aliases.set(label,role);
export function parseComposition(value){
 if(typeof value!=='string'||value.length>1500)throw new Error('Composition trop longue.');
 const roles=[];
 for(const [index,line]of value.split(/\r?\n/).entries()){
  const text=line.trim().replace(/^[-•]\s*/, '');if(!text)continue;
  const match=/^(.+?)\s+(\d+)$/.exec(text),role=match&&aliases.get(normalize(match[1])),count=match&&Number(match[2]);
  if(!role||!Number.isSafeInteger(count)||count<1)throw new Error('Ligne '+(index+1)+' : indique un rôle et une quantité, par exemple « Builders 5 ».');
  if(count+roles.length>15)throw new Error('15 places maximum en plus du chef.');
  roles.push(...Array(count).fill(role));
 }
 return roles;
}
export function formatComposition(roles){
 const counts=new Map();for(const role of roles)counts.set(role,(counts.get(role)||0)+1);
 return [...counts].map(([role,count])=>roleLabel(role)+' '+count).join('\n');
}

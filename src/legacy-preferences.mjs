// Copy old preference keys before any view or voice client reads them.
const oldServers=['https://lotus-order.fr/umbra-api','https://umbra.lotus-order.fr/umbra-api','https://hexagone.lotus-order.fr/umbra-api'];
export function migratePreferences(storage){
 const entries=Object.keys(storage).map(key=>[key,storage.getItem(key)]);
 for(const [key,value] of entries){let next=key.replace(/^umbra(?=[:-])/i,'hex');for(const server of oldServers)next=next.replaceAll(server,'https://hexagone.lotus-order.fr/api');if(next!==key&&storage.getItem(next)===null)storage.setItem(next,value);}
}

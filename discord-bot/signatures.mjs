import {createPublicKey,verify} from 'node:crypto';
export function verifyInteraction(publicKey,signature,timestamp,body,now=Date.now()){
 if(typeof publicKey!=='string'||!/^[a-f\d]{64}$/i.test(publicKey)||typeof signature!=='string'||!/^[a-f\d]{128}$/i.test(signature)||typeof timestamp!=='string'||!/^\d{10,12}$/.test(timestamp)||!Buffer.isBuffer(body)||body.length>65536)return false;
 if(Math.abs(now-Number(timestamp)*1000)>300000)return false;
 try{const key=createPublicKey({key:Buffer.concat([Buffer.from('302a300506032b6570032100','hex'),Buffer.from(publicKey,'hex')]),format:'der',type:'spki'});return verify(null,Buffer.concat([Buffer.from(timestamp),body]),key,Buffer.from(signature,'hex'));}catch{return false;}
}

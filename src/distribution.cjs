const fs=require('node:fs'),path=require('node:path');
const validProductId=value=>typeof value==='string'&&/^[A-Z0-9]{12}$/.test(value);
function readDistribution({isPackaged=false,windowsStore=process.windowsStore===true,resourcesPath=process.resourcesPath}={}){
 let marker=null;
 if(isPackaged&&resourcesPath)try{const file=path.join(resourcesPath,'store-distribution.json');if(fs.statSync(file).size<=4096)marker=JSON.parse(fs.readFileSync(file,'utf8'));}catch{}
 const configured=marker?.schema===1&&marker.channel==='microsoft-store';
 return windowsStore||configured?{channel:'microsoft-store',preview:configured&&marker.preview===true,productId:validProductId(marker?.productId)?marker.productId:null}:{channel:'direct'};
}
function storeUrl(productId){return validProductId(productId)?'ms-windows-store://pdp/?ProductId='+productId:'ms-windows-store://downloadsandupdates';}
module.exports={readDistribution,storeUrl,validProductId};

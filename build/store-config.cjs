const path=require('node:path'),fs=require('node:fs/promises');
const {validProductId}=require('../src/distribution.cjs');
const previewIdentity={identityName:'HEXAGONE.PackagingPreview',publisher:'CN=HEXAGONE Packaging Preview',publisherDisplayName:'HEXAGONE — préparation locale',productId:null};
const xml=value=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function validateIdentity(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['identityName','publisher','publisherDisplayName','productId'].includes(k)))throw new Error('Identité Store invalide. Utilise store/identity.example.json.');
 if(typeof value.identityName!=='string'||!/^[A-Za-z0-9][A-Za-z0-9.-]{2,49}$/.test(value.identityName)||/preview|example|yourname|copy/i.test(value.identityName))throw new Error('Recopie Package/Identity/Name depuis Partner Center.');
 if(typeof value.publisher!=='string'||!/^CN=[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value.publisher))throw new Error('Recopie Package/Identity/Publisher depuis Partner Center.');
 if(typeof value.publisherDisplayName!=='string'||!value.publisherDisplayName.trim()||value.publisherDisplayName.length>256||/[\u0000-\u001f]/.test(value.publisherDisplayName))throw new Error('Recopie Package/Properties/PublisherDisplayName depuis Partner Center.');
 if(!validProductId(value.productId))throw new Error('Recopie le Store ID (12 lettres/chiffres) depuis Partner Center.');
 return {...value};
}
function storeConfig({root=path.resolve(__dirname,'..'),identity,preview=false}={}){
 const id=preview?previewIdentity:validateIdentity(identity),output=path.join(root,'store-dist',preview?'preview':'submission');
 return {extends:path.join(root,'electron-builder.json'),directories:{output},publish:null,forceCodeSigning:false,toolsets:{winCodeSign:'1.1.0'},win:{target:[{target:'appx',arch:['x64']}]},appx:{applicationId:'Hexagone',identityName:id.identityName,publisher:id.publisher,publisherDisplayName:xml(id.publisherDisplayName),displayName:'HEXAGONE',backgroundColor:'#101010',languages:['fr-FR'],minVersion:'10.0.19041.0',maxVersionTested:'10.0.26100.0',capabilities:['internetClient','microphone','webcam','runFullTrust'],addAutoLaunchExtension:false,electronUpdaterAware:false,setBuildNumber:false,artifactName:'HEXAGONE-Store'+(preview?'-PREVIEW':'')+'-${version}-${arch}.msix'},afterPack:async context=>{await fs.writeFile(path.join(context.appOutDir,'resources/store-distribution.json'),JSON.stringify({schema:1,channel:'microsoft-store',preview,productId:id.productId},null,2)+'\n');}};
}
module.exports={validateIdentity,storeConfig,previewIdentity};

export const defaultPanelEmbed = Object.freeze({enabled:false,title:'',color:'#487ce0',imageUrl:''});

function trailingImage(text){
 const lastBreak=text.lastIndexOf('\n');
 const lastLine=text.slice(lastBreak+1).trim();
 try{
  const url=new URL(lastLine);
  if(url.protocol==='https:'&&!url.username&&!url.password&&/\.(?:png|jpe?g|gif|webp|avif)$/i.test(url.pathname)){
   return {url:url.href,description:text.slice(0,lastBreak+1).trimEnd()};
  }
 }catch{}
 return null;
}

export function ticketPanelMessage(config){
 const embed=config.panelEmbed??defaultPanelEmbed;
 const buttons=[{label:'Ouvrir un ticket',style:1}];
 const text=config.panelText.trim();
 if(!embed.enabled)return {content:text,buttons};
 const trailing=trailingImage(text);
 return {
  content:'',
  title:embed.title,
  description:trailing?.description??text,
  color:embed.color,
  imageUrl:embed.imageUrl||(trailing?.url??''),
  buttons
 };
}

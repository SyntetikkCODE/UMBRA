import {searchKey} from './player-search.mjs';

export const SETTINGS_GROUPS=[
 ['audio','Voix & vidéo',[['voice','mic','Voix'],['transmission','headset','Transmission & écoute'],['video','camera','Caméra & partage'],['sounds','radio','Sons & notifications'],['diagnostics','info','Diagnostic vocal']]],
 ['interface','Interface',[['overlay','screen','Overlay en jeu'],['shortcuts','settings','Raccourcis d’actions']]],
 ['account','Compte',[['account','users','Mon compte']]],
 ['application','Application',[['application','grid','Général'],['network','radio','Serveur de la team'],['updates','download','Mises à jour'],['backups','download','Sauvegardes'],['patchnotes','info','Notes de mise à jour']]],
 ['admin','Administration',[['members','users','Membres']]]
];
export const settingsGroups=admin=>SETTINGS_GROUPS.filter(([id])=>id!=='admin'||admin);
export const settingsTabs=admin=>settingsGroups(admin).flatMap(([, ,tabs])=>tabs);



const keywords={
 voice:'micro microphone casque haut-parleur volume entrée sortie suppression bruit echo',
 transmission:'push to talk ptt sensibilité gate seuil droite gauche oreilles',
 video:'webcam écran fenêtre qualité resolution stream',
 sounds:'volume alerte ping mention',
 diagnostics:'latence ping micro réception',
 overlay:'position angle déplacement jeu',
 shortcuts:'touche clavier souris manette mute',
 account:'connexion profil pseudo discord déconnexion',
 application:'arborescence salons présentation guide',
 network:'code invitation adresse connexion',
 updates:'installation installateur version',
 backups:'importer exporter',
 patchnotes:'historique changements versions',
 members:'admin joueurs permissions mot de passe suppression'
};
export function searchSettings(admin,query){
 const words=searchKey(query).split(/\s+/).filter(Boolean);
 if(!words.length)return settingsGroups(admin);
 return settingsGroups(admin).map(([id,label,tabs])=>[id,label,tabs.filter(([tab,,title])=>{
  const searchable=searchKey([label,title,keywords[tab]].join(' '));
  return words.every(word=>searchable.includes(word));
 })]).filter(([, ,tabs])=>tabs.length);
}

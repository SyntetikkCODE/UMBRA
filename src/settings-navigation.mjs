export const SETTINGS_GROUPS=[
 ['audio','Voix & vidéo',[['voice','mic','Voix'],['transmission','headset','Transmission & écoute'],['video','camera','Caméra & partage'],['sounds','radio','Sons & notifications'],['diagnostics','info','Diagnostic vocal']]],
 ['interface','Interface',[['overlay','screen','Overlay en jeu'],['shortcuts','settings','Raccourcis d’actions']]],
 ['account','Compte',[['account','users','Mon compte']]],
 ['application','Application',[['application','grid','Général'],['network','radio','Serveur de la team'],['updates','download','Mises à jour'],['backups','download','Sauvegardes'],['patchnotes','info','Notes de mise à jour']]],
 ['admin','Administration',[['members','users','Membres']]]
];
export const settingsGroups=admin=>SETTINGS_GROUPS.filter(([id])=>id!=='admin'||admin);
export const settingsTabs=admin=>settingsGroups(admin).flatMap(([, ,tabs])=>tabs);

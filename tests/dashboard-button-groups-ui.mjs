import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {fixture} from './dashboard-fixture.mjs';
import {ID} from './community-fixture.mjs';

const closers=[];
const s=await fixture({after:fn=>closers.push(fn)},{withCommunity:true});
let browser;
try{
 s.community.settings.messages.enabled=true;
 browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage({viewport:{width:1600,height:1000}});
 page.setDefaultTimeout(7500);
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(s.origin+'/bot/#messages');
 await page.locator('[name=name]').fill('TestAdmin');
 await page.locator('[name=password]').fill('isolated-password');
 await page.locator('.login-submit').click();
 await page.locator('.nav-link[href="#messages"]').click();
 await page.getByText('Nouveau message',{exact:true}).click();
 await page.locator('[data-path="items.0.channelId"]').selectOption(ID.text);
 const modal=page.locator('.message-button-dialog[open]');
 const preview=page.locator('[data-message-preview]');
 const rows=preview.locator('.preview-button-row');
 const add=page.getByRole('button',{name:/Ajouter un bouton/,exact:false});
 const newGroup=page.getByRole('button',{name:/Nouveau groupe/,exact:false});
 async function roleButton(label,id,style,withEmoji=false){
  await modal.getByLabel('Libellé').fill(label);
  await modal.locator('[data-button-style="'+style+'"]').click();
  await modal.locator('.multi-picker summary').click();
  await modal.locator('input[data-array="roleIds"][value="'+id+'"]').check();
  if(withEmoji){
   await modal.getByText('Choisir un emoji',{exact:true}).click();
   await modal.getByRole('searchbox',{name:'Rechercher un emoji'}).fill('étoile');
   await modal.locator('[data-standard-emoji="⭐"]').click();
  }
  await modal.getByRole('button',{name:'Appliquer',exact:true}).click();
  await modal.waitFor({state:'hidden'});
 }
 await newGroup.click();
 await roleButton('Infanterie',ID.userRole,4,true);
 await add.click();
 await roleButton('Medic',ID.tempRole,3);
 await newGroup.click();
 await modal.getByLabel('Libellé').fill('Guide');
 await modal.getByLabel('Action').selectOption('link');
 assert.equal(await modal.locator('[data-button-style]').count(),0);
 await modal.getByLabel('Lien HTTPS').fill('https://example.test/guide');
 await modal.getByRole('button',{name:'Appliquer',exact:true}).click();
 assert.deepEqual(await rows.allTextContents(),['⭐InfanterieMedic','Guide ↗']);
 await page.getByRole('button',{name:'Modifier Medic',exact:true}).click();
 await modal.getByLabel('Libellé').fill('Ne pas conserver');
 await modal.getByRole('button',{name:'Annuler',exact:true}).click();
 assert.deepEqual(await rows.allTextContents(),['⭐InfanterieMedic','Guide ↗']);
 await page.getByRole('button',{name:'Modifier Medic',exact:true}).click();
 await modal.getByLabel('Groupe',{exact:true}).selectOption('1');
 await modal.getByRole('button',{name:'Appliquer',exact:true}).click();
 await page.locator('[data-button-layout="group-up"][data-group="1"]').click();
 await page.locator('[data-button-layout="button-left"][data-group="0"][data-position="1"]').click();
 assert.deepEqual(await rows.allTextContents(),['MedicGuide ↗','⭐Infanterie']);
 await page.locator('[data-module-form=messages] button.primary').click();
 await page.getByText('Réglages enregistrés.',{exact:true}).first().waitFor();
 await page.getByRole('button',{name:'Publier sur Discord',exact:true}).click();
 await page.getByText('Action effectuée.',{exact:true}).waitFor();
 const item=s.community.settings.messages.items[0];
 assert.deepEqual(item.buttonRows,[2,1]);
 assert.deepEqual(item.buttons.map(b=>b.label),['Medic','Guide','Infanterie']);
 await page.reload();
 await page.locator('[data-message-preview] .preview-button-row').first().waitFor();
 assert.deepEqual(await rows.allTextContents(),['MedicGuide ↗','⭐Infanterie']);
 assert.deepEqual(errors,[]);
 console.log('Button groups UI PASS: role and link editors, colors, emoji, cancel, move, reorder, publish and reload.');
}finally{
 await browser?.close();
 for(const close of closers.reverse())await close();
}

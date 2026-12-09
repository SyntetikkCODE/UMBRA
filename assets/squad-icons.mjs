import {roleIcons} from './role-icons.mjs';
// Reuse player-role artwork; stored IDs remain compatible with existing squads.
const role=(name,kind)=>roleIcons[name].replace('class="icon ','class="icon squad-icon squad-icon-'+kind+' ');
const svg=(name,body)=>`<svg class="icon squad-icon squad-icon-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
export const squadIcons={
 shield:role('Builders','fob'),
 squad:role('Driver','tank'),
 box:role('Pilote','pilot'),
 deputy:svg('deputy','<path d="m6 11 6-5 6 5M6 17l6-5 6 5"/>')
};

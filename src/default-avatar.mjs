import {icons} from '../assets/icons.mjs';

// Account IDs already contain randomness. Hashing them keeps the same colour
// across pages, devices and profile-name changes without storing extra data.
export function avatarTone(id){
 let hash=2166136261;
 for(const character of String(id??'')){hash=Math.imul(hash^character.codePointAt(0),16777619);}
 return (hash>>>0)%10;
}
export function defaultAvatar(id){return `<span class="default-avatar avatar-tone-${avatarTone(id)}" aria-hidden="true">${icons.users}</span>`;}

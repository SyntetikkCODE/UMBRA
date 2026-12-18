import {patchHTML} from './assets/dom-patch.mjs';
import {escapeHTML as escape, previewEmoji} from './preview.mjs';

const categories = [
  ['server', 'Serveur'],
  ['Smileys & Emotion', 'Smileys'],
  ['People & Body', 'Personnes'],
  ['Animals & Nature', 'Animaux et nature'],
  ['Food & Drink', 'Boissons et aliments'],
  ['Travel & Places', 'Voyages'],
  ['Activities', 'Activités'],
  ['Objects', 'Objets'],
  ['Symbols', 'Symboles'],
  ['Flags', 'Drapeaux']
];
const pageSize = 96;
const normalize = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  .replaceAll('œ','oe').replaceAll('æ','ae').replace(/[_:-]/g,' ');
let catalogPromise;
const loadStandardEmoji = () => catalogPromise ??= import('./emoji-data.mjs').then(({default: groups}) =>
  groups.map(([group, entries]) => [group, entries.map(([glyph, name, keywords]) =>
    ({glyph, name, search: normalize(name+' '+keywords), group}))])
).catch(error => {
  catalogPromise = undefined;
  throw error;
});

export function createEmojiPicker({read,write,getCatalog,notify,render}){
  const states = new WeakMap();
  let active;
  function field(section,path,label,append=false){
    const value = append ? '' : read(section,path);
    const selected = value ? previewEmoji(value,getCatalog()) : '';
    return `<div class="emoji-field">
      <details class="emoji-picker" data-dom-key="emoji-${section}-${path}" data-emoji-section="${section}" data-emoji-path="${path}" ${append?'data-emoji-append':''}>
        <summary><span>${escape(label)}</span>${selected?`<span class="emoji-selected">${selected}</span>`:''}</summary>
        <div class="emoji-picker-panel">
          <input type="search" class="emoji-search" aria-label="Rechercher un emoji" placeholder="Rechercher un emoji…">
          <div class="emoji-categories" aria-label="Catégories d’emojis"></div>
          <div class="emoji-results"></div>
        </div>
      </details>
      ${value?`<button type="button" class="button secondary compact emoji-clear" data-emoji-clear="${path}" data-emoji-section="${section}">Retirer l’emoji</button>`:''}
    </div>`;
  }
  function refresh(picker){
    const state = states.get(picker);
    if(!state || !picker.open || !picker.isConnected)return;
    const catalog = getCatalog();
    const search = picker.querySelector('.emoji-search');
    const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    const searching = words.length > 0;
    patchHTML(picker.querySelector('.emoji-categories'), categories.map(([id,label]) =>
      `<button type="button" data-emoji-category="${id}" aria-pressed="${!searching&&state.category===id}">${label}</button>`
    ).join(''));
    const server = (catalog?.emojis || []).map(emoji =>
      ({...emoji, search:normalize(emoji.name), group:'server'}));
    let items;
    if(searching){
      items = [...server, ...(state.standard || []).flatMap(([,entries])=>entries)].filter(emoji => {
        if(emoji.glyph && search.value.trim()===emoji.glyph)return true;
        return words.every(word=>emoji.search.includes(word));
      });
    }else{
      items = state.category==='server' ? server : state.standard?.find(([key])=>key===state.category)?.[1] || [];
    }
    const visible = items.slice(0,state.limit);
    const message = state.error ? 'Emojis standard indisponibles. Ferme et rouvre le sélecteur pour réessayer.' :
      !state.standard && (searching || state.category!=='server') ? 'Chargement des emojis…' :
      searching ? 'Aucun emoji trouvé.' : 'Aucun emoji dans cette catégorie.';
    patchHTML(picker.querySelector('.emoji-results'),
      (visible.length ? '<div class="emoji-grid">'+visible.map(emoji => {
        const name = escape(emoji.name);
        return emoji.group==='server'
          ? `<button type="button" data-server-emoji="${escape(emoji.id)}" title=":${name}:" aria-label="${name} (serveur)">${previewEmoji(emoji.id,catalog)}</button>`
          : `<button type="button" data-standard-emoji="${escape(emoji.glyph)}" title="${name}" aria-label="${name}">${escape(emoji.glyph)}</button>`;
      }).join('')+'</div>' : `<p class="muted" role="status">${message}</p>`) +
      (items.length > visible.length ? `<button type="button" class="button secondary compact" data-emoji-more>Afficher plus (${items.length-visible.length})</button>` : ''));
  }
  document.addEventListener('toggle',async event=>{
    const picker=event.target;
    if(!picker.matches?.('.emoji-picker')||!picker.open)return;
    if(active && active!==picker)active.open=false;
    active=picker;
    const state=states.get(picker)||{
      category:'Smileys & Emotion',
      limit:pageSize
    };
    state.error=false;
    states.set(picker,state);
    refresh(picker);
    try{state.standard=await loadStandardEmoji();}
    catch{state.error=true;}
    refresh(picker);
  },true);
  document.addEventListener('hex:render',()=>{
    if(active?.isConnected && active.open)refresh(active);
  });
  document.addEventListener('input',event=>{
    if(!event.target.matches('.emoji-search'))return;
    const picker=event.target.closest('.emoji-picker'),state=states.get(picker);
    if(state){state.limit=pageSize;refresh(picker);}
  });
  document.addEventListener('keydown',event=>{
    if(!event.target.matches('.emoji-search'))return;
    if(event.key==='Enter')event.preventDefault();
    if(event.key==='Escape'){
      const picker=event.target.closest('.emoji-picker');
      picker.open=false;
      picker.querySelector('summary').focus();
    }
  });
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-emoji-category],[data-emoji-more],[data-server-emoji],[data-standard-emoji],[data-emoji-clear]');
    if(!button)return;
    if(button.hasAttribute('data-emoji-clear')){
      const summary=button.parentElement.querySelector('summary');
      write(button.dataset.emojiSection,button.dataset.emojiClear,'');
      render();
      summary?.focus();
      return;
    }
    const picker=button.closest('.emoji-picker'),state=states.get(picker);
    if(!state)return;
    if(button.dataset.emojiCategory){
      state.category=button.dataset.emojiCategory;
      state.limit=pageSize;
      picker.querySelector('.emoji-search').value='';
      refresh(picker);
      return;
    }
    if(button.hasAttribute('data-emoji-more')){
      state.limit+=pageSize;
      refresh(picker);
      return;
    }
    const {emojiSection:section,emojiPath:path}=picker.dataset;
    const serverEmoji=getCatalog()?.emojis?.find(emoji=>emoji.id===button.dataset.serverEmoji);
    let insert=serverEmoji?.id || button.dataset.standardEmoji;
    if(!insert)return;
    if(!picker.hasAttribute('data-emoji-append')){
      write(section,path,insert);
      picker.open=false;
      render();
      picker.querySelector('summary')?.focus();
      return;
    }
    if(serverEmoji)insert='<'+(serverEmoji.animated?'a':'')+':'+serverEmoji.name+':'+serverEmoji.id+'>';
    const target=picker.closest('form').querySelector(`[data-section="${section}"][data-path="${path}"]`);
    const value=read(section,path)||'';
    const start=target.selectionStart??value.length,end=target.selectionEnd??start;
    const next=value.slice(0,start)+insert+value.slice(end);
    if(target.maxLength>=0 && next.length>target.maxLength){
      notify('Le texte dépasse la longueur autorisée.',true);
      return;
    }
    write(section,path,next);
    target.value=next;
    picker.open=false;
    render();
    target.focus({preventScroll:true});
    target.setSelectionRange(start+insert.length,start+insert.length);
  });
  return field;
}

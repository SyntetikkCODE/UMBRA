import {messageButtonRows} from './message-button-rows.mjs';
import {MarkdownIt} from './assets/chat-vendor.mjs';

export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);

export function safeImage(value, origin = globalThis.location?.origin) {
  try {
    const url = new URL(value);
    return !url.username && !url.password && (url.protocol === 'https:' ||
      url.protocol === 'http:' && url.origin === origin) ? url.href : '';
  } catch {
    return '';
  }
}

export function accent(color) {
  const value = typeof color === 'number' ? (color > 0 && color <= 0xffffff ? '#' + color.toString(16).padStart(6,'0') : '') : color;
  return /^#[a-f\d]{6}$/i.test(value ?? '') ? ' data-preview-accent="' + value + '"' : '';
}

const snowflake = /^\d{16,22}$/;
const channelURL = /^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/channels\/(\d{16,22})\/(\d{16,22})(?:\/\d{16,22})?\/?(?:\?[^\s]*)?$/i;
const findChannel = (catalog, guildId, id) => catalog?.guild?.id === guildId && catalog.channels.find(channel => channel.id === id);
const link = (href,label,classes='') => '<a class="' + classes + '" href="' + escapeHTML(href) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(label) + '</a>';

export function previewEmoji(value, catalog) {
  const notation = /^<(a?):([\w-]{1,32}):(\d{16,22})>$/.exec(value ?? '');
  const id = notation?.[3] || value;
  if (!snowflake.test(id ?? '')) return escapeHTML(value);
  const known = catalog?.emojis?.find(emoji => emoji.id === id);
  const name = known?.name || notation?.[2] || 'emoji';
  const ext = (known?.animated ?? !!notation?.[1]) ? 'gif' : 'png';
  return '<img class="preview-emoji" src="https://cdn.discordapp.com/emojis/' + id + '.' + ext + '" alt=":' + escapeHTML(name) + ':" title=":' + escapeHTML(name) + ':">';
}

const markdown = new MarkdownIt({html:false,linkify:true,breaks:true});
markdown.disable(['table','hr','lheading','reference','code']);
markdown.inline.ruler.at('text', (state,silent) => {
  let end = state.pos;
  while (end < state.posMax && !/[\n\\`*_\[\]!<&~|@]/.test(state.src[end])) end++;
  if (end === state.pos) return false;
  if (!silent) state.pending += state.src.slice(state.pos,end);
  state.pos = end;
  return true;
});
markdown.inline.ruler.before('autolink','discord_token',(state,silent) => {
  if (state.src[state.pos] !== '<') return false;
  const match = /^(?:<([#@]|@&|@!)(\d{16,22})>|<(a?):([\w-]{1,32}):(\d{16,22})>)/.exec(state.src.slice(state.pos,state.posMax));
  if (!match) return false;
  if (!silent) state.push('discord_token','',0).meta = match;
  state.pos += match[0].length;
  return true;
});
markdown.renderer.rules.discord_token = (tokens,index,options,{catalog}) => {
  const [raw,kind,id] = tokens[index].meta;
  if (!kind) return previewEmoji(raw,catalog);
  if (kind === '#' && snowflake.test(catalog?.guild?.id ?? '')) {
    const channel = findChannel(catalog,catalog.guild.id,id);
    return link('https://discord.com/channels/' + catalog.guild.id + '/' + id, '# ' + (channel?.name || 'salon'), 'preview-mention');
  }
  const role = kind === '@&' ? catalog?.roles?.find(role => role.id === id) : null;
  return '<span class="preview-mention"' + accent(role?.color) + '>@' + escapeHTML(role?.name || (kind === '@&' ? 'rôle' : 'membre')) + '</span>';
};
markdown.inline.ruler.before('emphasis','discord_spoiler',(state,silent) => {
  if (!state.src.startsWith('||',state.pos)) return false;
  const end = state.src.indexOf('||',state.pos + 2);
  if (end <= state.pos + 2 || end + 2 > state.posMax) return false;
  if (!silent) state.push('discord_spoiler','',0).content = state.src.slice(state.pos + 2,end);
  state.pos = end + 2;
  return true;
});
markdown.renderer.rules.discord_spoiler = (tokens,index) => '<span class="preview-spoiler" tabindex="0">' + escapeHTML(tokens[index].content) + '</span>';
for (const side of ['open','close']) {
  markdown.renderer.rules['strong_'+side] = (tokens,index) =>
    (side === 'open' ? '<' : '</') + (tokens[index].markup === '__' ? 'u>' : 'strong>');
}
markdown.renderer.rules.image = (tokens,index) => {
  // Discord does not support Markdown image embeds; show the link.
  const token = tokens[index];
  const url = safeImage(token.attrGet('src'));
  return url ? link(url,token.content || url) : escapeHTML(token.content);
};
markdown.renderer.rules.link_open = (tokens,index,options,{catalog},renderer) => {
  const token = tokens[index];
  token.attrSet('target','_blank');
  token.attrSet('rel','noopener noreferrer');
  const match = channelURL.exec(token.attrGet('href') || '');
  const channel = match && findChannel(catalog,match[1],match[2]);
  if (channel) {
    token.attrSet('class','preview-mention');
    if (['auto','linkify'].includes(token.info) && tokens[index+1]?.type === 'text' && tokens[index+2]?.type === 'link_close') {
      tokens[index+1].content = '# ' + channel.name;
    }
  }
  return renderer.renderToken(tokens,index,options);
};
export const richTitle=(value,catalog)=>markdown.renderInline(String(value??''),{catalog});
export function richText(value,catalog,{imageLinks=false}={}){
 const text=String(value ?? '');
 const html=markdown.render(text,{catalog});
 if(!imageLinks)return html;
 const images=new Set(text.split(/\r?\n/).map(line=>line.trim()).filter(line=>{
  const url=safeImage(line);
  return url&&(/\.(?:png|jpe?g|gif|webp|avif)$/i.test(new URL(url).pathname)||/\/bot\/media\//.test(new URL(url).pathname));
 }));
 return html+[...images].slice(0,4).map(url=>previewImage(url)).join('');
}

export function previewImage(url, className = 'preview-image') {
  const src = safeImage(url);
  return src ? '<img class="' + className + '" src="' + escapeHTML(src) + '" alt="Image du message" referrerpolicy="no-referrer">' : '';
}

export function previewButton(button,catalog){
 const style = button.action === 'link' ? 5 : Number(button.style) || 2;
 return '<span class="preview-discord-button" data-tone="' + style + '">' +
   previewEmoji(button.emoji,catalog) + escapeHTML(button.label || 'Bouton') + (style === 5 ? ' ↗' : '') + '</span>';
}

export function previewButtons(buttons,catalog,buttonRows){
 return messageButtonRows({buttons,buttonRows}).map(row =>
   '<div class="preview-button-row">'+row.map(button=>previewButton(button,catalog)).join('')+'</div>'
 ).join('');
}

export const previewAuthor = '<div class="preview-author"><img src="assets/logo.png" alt="" width="28" height="28"><strong>HEXAGONE</strong><span>APP</span></div>';

export function wholeMessage(message, catalog) {
  const hasEmbed = [message.title,message.description,message.imageUrl,message.thumbnailUrl,message.footer].some(Boolean);
  return previewAuthor +
    (message.content ? '<div class="preview-rich">' + richText(message.content,catalog,{imageLinks:true}) + '</div>' : '') +
    (hasEmbed ? '<div class="preview-embed"' + accent(message.color) + '>' +
      previewImage(message.thumbnailUrl,'preview-thumbnail') +
      (message.title ? '<div class="preview-rich preview-title">' + richText(message.title,catalog) + '</div>' : '') +
      (message.description ? '<div class="preview-rich">' + richText(message.description,catalog) + '</div>' : '') +
      previewImage(message.imageUrl) + (message.footer ? '<small>' + escapeHTML(message.footer) + '</small>' : '') + '</div>' : '') +
    previewButtons(message.buttons || [],catalog,message.buttonRows);
}

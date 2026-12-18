export const MAX_BUTTON_ROWS = 5;
export const MAX_BUTTONS_PER_ROW = 5;

export function messageButtonRows({buttons = [], buttonRows}){
 if(buttonRows){
  let offset=0;
  return buttonRows.map(size=>{
   const row=buttons.slice(offset,offset+size);
   offset+=size;
   return row;
  });
 }
 const rows=[];
 for(let offset=0;offset<buttons.length;offset+=MAX_BUTTONS_PER_ROW){
  rows.push(buttons.slice(offset,offset+MAX_BUTTONS_PER_ROW));
 }
 return rows;
}

export function setMessageButtonRows(message, rows){
 const populated=rows.filter(row=>row.length);
 message.buttons=populated.flat();
 message.buttonRows=populated.map(row=>row.length);
}

export class SquadDrag{
 constructor(options){this.options=options;this.drag=null;
  document.addEventListener('dragstart',e=>{
   const player=e.target.closest('[data-squad-transfer-player]');
   const row=player||e.target.closest('.rail-squad[data-id],.squad-card[data-squad]');
   if(!row)return;
   const rail=row.matches('.rail-squad');
   if(!rail&&!this.options.admin())return;
   const id=player?player.dataset.squadTransferSource:rail?row.dataset.id:row.dataset.squad;
   this.drag={id,rail,playerId:player?.dataset.squadTransferPlayer};
   this.source=row;
   e.dataTransfer.effectAllowed='move';
   e.dataTransfer.setData(player?'application/x-hexagone-squad-player':rail?'application/x-hexagone-voice-order':'application/x-hexagone-squad',id);
   row.classList.add('is-squad-dragging');
   if(player)document.body.classList.add('is-player-transfer');
  });
  document.addEventListener('dragover',e=>{const target=this.target(e);if(!target){this.clearTarget();return;}e.preventDefault();e.dataTransfer.dropEffect='move';const r=target.getBoundingClientRect(),after=this.drag.rail&&e.clientY>r.top+r.height/2;if(this.marked!==target||this.after!==after){this.clearTarget();this.marked=target;this.after=after;target.classList.add(this.drag.playerId?'player-transfer-target':this.drag.rail?'voice-order-target':'operation-drop-target');if(this.drag.rail)target.classList.add('order-target',after?'order-after':'order-before');}});
  document.addEventListener('drop',async e=>{const target=this.target(e),drag=this.drag;this.drag=null;this.clear();if(!target||!drag)return;e.preventDefault();e.stopImmediatePropagation();try{if(drag.playerId){await this.options.transfer(drag.id,drag.playerId,target.dataset.squad||target.dataset.id);}else if(drag.rail){const r=target.getBoundingClientRect();this.options.reorder(drag.id,target.dataset.id,e.clientY>r.top+r.height/2);}else await this.options.assign(drag.id,target.dataset.operationGroup||null);}catch(error){this.options.error(error);}});
  document.addEventListener('dragend',()=>{this.drag=null;this.clear();});
 }
 target(e){if(!this.drag)return null;if(this.drag.playerId){const row=e.target.closest('.rail-squad[data-id],.squad-card[data-squad]'),id=row&&(row.dataset.squad||row.dataset.id);return id&&id!==this.drag.id&&this.options.admin()&&this.options.hasVacancy(id)?row:null;}if(this.drag.rail){const row=e.target.closest('.rail-squad[data-id]'),group=this.options.reorderGroup||this.options.group;return row&&row.dataset.id!==this.drag.id&&group(row.dataset.id)===group(this.drag.id)?row:null;}if(!this.options.admin())return null;const group=e.target.closest('[data-operation-group],.free-squads');return group&&!group.hasAttribute('data-operation-closed')&&this.options.group(this.drag.id)!==(group.dataset.operationGroup||null)?group:null;}
 clearTarget(){this.marked?.classList.remove('voice-order-target','operation-drop-target','player-transfer-target','order-target','order-before','order-after');this.marked=null;}
 clear(){this.clearTarget();this.source?.classList.remove('is-squad-dragging');this.source=null;document.body.classList.remove('is-player-transfer');}
}

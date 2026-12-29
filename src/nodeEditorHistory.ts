import type {Graph} from './labExperiments.ts';
export const HISTORY_LIMIT=50;
export type GraphHistory={past:Graph[];present:Graph;future:Graph[]};
export type GraphEdit=Graph|((g:Graph)=>Graph);
export const createHistory=(present:Graph):GraphHistory=>({past:[],present,future:[]});
export function commitGraph(h:GraphHistory,edit:GraphEdit):GraphHistory {
  const next=typeof edit==='function'?edit(h.present):edit;
  if(next===h.present||JSON.stringify(next)===JSON.stringify(h.present))return h;
  return {past:[...h.past,h.present].slice(-HISTORY_LIMIT),present:next,future:[]};
}
export function undoGraph(h:GraphHistory):GraphHistory {
  if(!h.past.length)return h;
  return {past:h.past.slice(0,-1),present:h.past[h.past.length-1],future:[h.present,...h.future]};
}
export function redoGraph(h:GraphHistory):GraphHistory {
  if(!h.future.length)return h;
  return {past:[...h.past,h.present].slice(-HISTORY_LIMIT),present:h.future[0],future:h.future.slice(1)};
}


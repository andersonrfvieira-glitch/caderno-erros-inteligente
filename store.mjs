import {uuid,KIND} from './core.mjs';
const DB='cei-data-v1',SCOPE='local';
// Preserve the existing IndexedDB database, store name and local key.
async function db(){return await new Promise((res,rej)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore('accounts');req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)})}
async function localGet(key){const d=await db();try{return await new Promise((res,rej)=>{let tx=d.transaction('accounts');let r=tx.objectStore('accounts').get(key);r.onsuccess=()=>res(Array.isArray(r.result)?r.result:[]);r.onerror=()=>rej(r.error)})}finally{d.close()}}
async function localSet(key,value){const d=await db();try{await new Promise((res,rej)=>{let tx=d.transaction('accounts','readwrite');tx.objectStore('accounts').put(value,key);tx.oncomplete=res;tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)})}finally{d.close()}}
export function mergeLocalCache(local,cached){
 const records=new Map(local.map(i=>[i.id,i]));
 const hasSettings=local.some(i=>!i.deleted&&i.kind==='settings');
 for(const i of cached)if(i?.id&&KIND.includes(i.kind)&&!records.has(i.id)&&!(hasSettings&&i.kind==='settings'))records.set(i.id,i);
 return [...records.values()].map(i=>({...i,dirty:false,conflict:false,remote:null}));
}
export class Store{
 constructor(){this.items=[];this.status='local';this.error='';this.onchange=()=>{};this.writeQueue=Promise.resolve();}
 async init(){
  this.items=await localGet(SCOPE);
  // Import only the cache of the previous active session, if present on this browser.
  // Leave the original cache and cloud data untouched; never contact the backend.
  let old;try{old=JSON.parse(localStorage.getItem('cei-session')||'null')}catch{}
  if(typeof old?.user?.id==='string'&&old.user.id!==SCOPE){
   this.items=mergeLocalCache(this.items,await localGet(old.user.id));
   await this.persist();
  }
  localStorage.removeItem('cei-session');
  this.onchange();
 }
 async persist(){const snapshot=structuredClone(this.items);this.writeQueue=this.writeQueue.catch(()=>{}).then(()=>localSet(SCOPE,snapshot));await this.writeQueue;}
 active(kind){return this.items.filter(i=>!i.deleted&&(!kind||i.kind===kind))}
 async save(kind,data,id=uuid()){if(!KIND.includes(kind))throw Error('Tipo inválido');let i=this.items.find(x=>x.id===id);if(i&&i.kind!==kind)throw Error('Tipo do registro não pode mudar');if(i)Object.assign(i,{data,dirty:false,deleted:false,modified:Date.now()});else this.items.push({id,kind,data,version:0,deleted:false,dirty:false,modified:Date.now()});await this.persist();this.onchange();return id}
 async remove(id){let i=this.items.find(x=>x.id===id);if(i){i.deleted=true;i.dirty=false;i.modified=Date.now();await this.persist();this.onchange()}}
}

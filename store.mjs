import {uuid,KIND} from './core.mjs';
const DB='cei-data-v1',SCOPE='local',FALLBACK_KEY='cei-local-durable-v1';
const clone=value=>typeof structuredClone==='function'?structuredClone(value):JSON.parse(JSON.stringify(value));
// Preserve the existing IndexedDB database, store name and local key.
async function db(){return await new Promise((resolve,reject)=>{
 let req;try{req=indexedDB.open(DB,1)}catch(e){reject(e);return}
 let settled=false;
 const fail=e=>{if(!settled){settled=true;clearTimeout(timer);reject(e)}};
 const timer=setTimeout(()=>fail(Error('Tempo esgotado para abrir o armazenamento local.')),5000);
 req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('accounts'))req.result.createObjectStore('accounts')};
 req.onsuccess=()=>{if(settled){req.result.close();return}settled=true;clearTimeout(timer);resolve(req.result)};
 req.onerror=()=>fail(req.error||Error('IndexedDB indisponível.'));
 req.onblocked=()=>fail(Error('Armazenamento ocupado por outra aba.'));
})}
async function localGet(key){const d=await db();try{return await new Promise((res,rej)=>{let tx=d.transaction('accounts');let r=tx.objectStore('accounts').get(key);r.onsuccess=()=>res(Array.isArray(r.result)?r.result:[]);r.onerror=()=>rej(r.error||Error('Falha de leitura.'));tx.onabort=()=>rej(tx.error||Error('Leitura interrompida.'))})}finally{d.close()}}
async function localSet(key,value){const d=await db();try{await new Promise((res,rej)=>{let tx=d.transaction('accounts','readwrite');tx.objectStore('accounts').put(value,key);tx.oncomplete=res;tx.onerror=()=>rej(tx.error||Error('Falha de gravação.'));tx.onabort=()=>rej(tx.error||Error('Gravação interrompida.'))})}finally{d.close()}}
function readFallback(){
 const raw=localStorage.getItem(FALLBACK_KEY);if(raw===null)return null;
 const parsed=JSON.parse(raw);if(!Array.isArray(parsed))throw Error('Cópia local inválida.');return parsed;
}
function writeFallback(items){localStorage.setItem(FALLBACK_KEY,JSON.stringify(items))}
function clearFallback(){try{localStorage.removeItem(FALLBACK_KEY)}catch{}}
export function mergeLocalCache(local,cached){
 const records=new Map(local.map(i=>[i.id,i]));
 const hasSettings=local.some(i=>!i.deleted&&i.kind==='settings');
 for(const i of cached)if(i?.id&&KIND.includes(i.kind)&&!records.has(i.id)&&!(hasSettings&&i.kind==='settings'))records.set(i.id,i);
 return [...records.values()].map(i=>({...i,dirty:false,conflict:false,remote:null}));
}
export function mergeDurableItems(primary,fallback){
 const records=new Map(primary.map(i=>[i.id,i]));
 for(const i of fallback){if(!i?.id||!KIND.includes(i.kind))continue;const old=records.get(i.id);if(!old||Number(i.modified||0)>=Number(old.modified||0))records.set(i.id,i)}
 return [...records.values()];
}
export class Store{
 constructor({read=localGet,write=localSet,readAlternative=readFallback,writeAlternative=writeFallback,clearAlternative=clearFallback}={}){
  this.items=[];this.status='local';this.error='';this.onchange=()=>{};this.writeQueue=Promise.resolve();
  this.io={read,write,readAlternative,writeAlternative,clearAlternative};
 }
 async init(){
  let primary=null,fallback=null;
  try{primary=await this.io.read(SCOPE)}catch(e){this.error=e?.message||'IndexedDB indisponível.'}
  try{fallback=this.io.readAlternative()}catch(e){if(primary===null)throw Error('O navegador bloqueou o armazenamento local. Abra o HTML diretamente no Chrome ou Edge.')}
  this.items=mergeDurableItems(primary||[],fallback||[]);
  if(primary===null){this.status='fallback';this.error='Armazenamento principal indisponível. Dados salvos no armazenamento alternativo deste navegador.'}
  else if(fallback?.length)await this.persist(this.items);
  let old;try{old=JSON.parse(localStorage.getItem('cei-session')||'null')}catch{}
  if(primary!==null&&typeof old?.user?.id==='string'&&old.user.id!==SCOPE){
   this.items=mergeLocalCache(this.items,await this.io.read(old.user.id));await this.persist(this.items);
   try{localStorage.removeItem('cei-session')}catch{}
  }else if(primary!==null){try{localStorage.removeItem('cei-session')}catch{}}
  this.onchange();
 }
 async persist(items=this.items){
  const snapshot=clone(items);
  try{
   await this.io.write(SCOPE,snapshot);this.status='local';this.error='';try{this.io.clearAlternative()}catch{}
  }catch(e){
   try{this.io.writeAlternative(snapshot);this.status='fallback';this.error='Armazenamento principal indisponível. Dados salvos em armazenamento alternativo.'}
   catch{this.status='error';this.error='Não foi possível gravar neste navegador. Verifique se o armazenamento local está permitido ou abra o HTML diretamente no Chrome/Edge. Nada novo foi salvo.';this.onchange();throw Error(this.error)}
  }
 }
 enqueue(change){const operation=this.writeQueue.catch(()=>{}).then(async()=>{
  const next=clone(this.items);const result=change(next);
  await this.persist(next);this.items=next;this.onchange();return result;
 });this.writeQueue=operation;return operation}
 active(kind){return this.items.filter(i=>!i.deleted&&(!kind||i.kind===kind))}
 async save(kind,data,id=uuid()){
  if(!KIND.includes(kind))throw Error('Tipo inválido');
  return this.enqueue(items=>{let i=items.find(x=>x.id===id);if(i&&i.kind!==kind)throw Error('Tipo do registro não pode mudar');if(i)Object.assign(i,{data,dirty:false,deleted:false,modified:Date.now()});else items.push({id,kind,data,version:0,deleted:false,dirty:false,modified:Date.now()});return id})
 }
 async remove(id){if(this.items.some(i=>i.id===id))return this.enqueue(items=>{let i=items.find(x=>x.id===id);if(i){i.deleted=true;i.dirty=false;i.modified=Date.now()}})}
}

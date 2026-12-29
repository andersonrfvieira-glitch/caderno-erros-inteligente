// Test of the distributed standalone HTML's real submit handler using a small
// form/IndexedDB adapter. This is not a visual or actual-browser test.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
const path=process.argv[2];
if(!path)throw Error('Usage: node tests/html-save-integration.mjs file.html [--old]');
const old=process.argv.includes('--old');
const script=fs.readFileSync(path,'utf8').match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
assert.ok(script,'standalone app script');
const bank=new Map(),storage=new Map();
const cetran='É errado e eu marquei certo. Compete aos CETRAN e ao CONTRANDIFE dirimir conflitos sobre circunscrição e competência de trânsito no âmbito dos Estados da Federação.';
const unknown='Confundi uma regra inédita sobre ZYXQ.';
const decode=s=>String(s||'').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const attr=(s,name)=>{const m=s.match(new RegExp('(?:^|\\s)'+name+'="([^"]*)"'));return m?decode(m[1]):''};
const has=(s,name)=>new RegExp('(?:^|\\s)'+name+'(?:\\s|$|=)').test(s);
const element=()=>({dataset:{},textContent:'',innerHTML:'',disabled:false,checked:false,classList:{add(){},remove(){},toggle(){}},scrollIntoView(){}});
function createForm(html){
 const header=html.match(/<form\b([^>]*)>/)?.[1];if(!header)return null;
 const f=new HTMLFormElement();f.dataset={};f.id=attr(header,'id');f.dataset.id=attr(header,'data-id');f.noValidate=has(header,'novalidate');f.isConnected=true;f.elements={};
 for(const m of html.matchAll(/<input\b([^>]*)>/g)){
  const a=m[1],name=attr(a,'name');if(!name)continue;
  f.elements[name]={...element(),name,value:attr(a,'value'),type:attr(a,'type')||'text',checked:has(a,'checked'),required:has(a,'required'),closest:()=>f};
 }
 for(const m of html.matchAll(/<textarea\b([^>]*)>([\s\S]*?)<\/textarea>/g)){
  const name=attr(m[1],'name');if(name)f.elements[name]={...element(),name,type:'textarea',value:decode(m[2]),required:has(m[1],'required'),closest:()=>f};
 }
 for(const m of html.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)){
  const name=attr(m[1],'name');if(!name)continue;
  const options=[...m[2].matchAll(/<option\b([^>]*)>/g)];const opt=options.find(x=>has(x[1],'selected'))||options[0];
  f.elements[name]={...element(),name,type:'select',value:attr(opt?.[1]||'','value'),required:has(m[1],'required'),closest:()=>f};
 }
 f.nodes=Object.fromEntries(['#classificationStatus','.mnemonic-status','.mnemonic-choices','#recordSaveError','[type=submit]'].map(k=>[k,element()]));
 f.nodes['[type=submit]'].textContent='Salvar registro';f.querySelector=s=>f.nodes[s]||null;
 return f;
}
class HTMLFormElement{}
class FormData{
 constructor(f){this.values=Object.values(f.elements).filter(e=>e.type!=='checkbox'||e.checked).map(e=>[e.name,e.value||(e.type==='checkbox'?'on':'')]);}
 [Symbol.iterator](){return this.values[Symbol.iterator]()}
}
function fakeIDB(){
 return {open(){const req={};queueMicrotask(()=>{
  req.result={objectStoreNames:{contains:()=>true},createObjectStore(){},close(){},transaction(){
   const tx={objectStore(){return {get(key){const r={};queueMicrotask(()=>{r.result=bank.has(key)?structuredClone(bank.get(key)):undefined;r.onsuccess?.()});return r},put(v,key){queueMicrotask(()=>{bank.set(key,structuredClone(v));tx.oncomplete?.()})}}}};return tx;}};
  req.onsuccess?.();
 });return req}};
}
async function boot(){
 const app=element(),toast=element(),sync=element();let form=null;
 const modal={...element(),open:false,showModal(){this.open=true},close(){this.open=false;if(form)form.isConnected=false}};
 Object.defineProperty(modal,'innerHTML',{get(){return this._html||''},set(v){if(form)form.isConnected=false;this._html=v;form=createForm(v)}});
 const handlers={};
 const document={querySelector(s){if(s==='#app')return app;if(s==='#modal')return modal;if(s==='#toast')return toast;if(s==='#syncbadge')return sync;if(s==='#recordForm'||s==='#importEditForm')return form?.id===s.slice(1)?form:null;return null},documentElement:{dataset:{}},addEventListener(n,f){(handlers[n]??=[]).push(f)}};
 const context=vm.createContext({document,window:{addEventListener(){},scrollTo(){}},location:{hash:'',protocol:'file:'},history:{replaceState(){}},navigator:{},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},indexedDB:fakeIDB(),HTMLFormElement,FormData,URLSearchParams,crypto:webcrypto,structuredClone,console,matchMedia:()=>({matches:false,addEventListener(){}}),setTimeout:(f,n)=>{const t=setTimeout(f,n);t.unref();return t},clearTimeout,setInterval:()=>0,confirm:()=>true,queueMicrotask});
 vm.runInContext(script+'\n;globalThis.testApp={recordForm,store,filter,applyClassification};',context);
 await new Promise(r=>setTimeout(r,10));assert.match(app.innerHTML,/Olá, estudante/);
 const testApp=context.testApp;
 return {app,modal,toast,testApp,handlers,get form(){return form},open(){testApp.recordForm();return form},async clickSave(){
  const f=form;
  // Reproduce the browser's native constraint gate before the submit event.
  if(!f.noValidate&&Object.values(f.elements).some(e=>e.required&&!e.value))return false;
  for(const h of handlers.submit)await h({target:f,preventDefault(){}});
  return true;
 }};
}
const a=await boot();
let f=a.open();f.elements.erro_cometido.value=cetran;
let dispatched=await a.clickSave();
if(old){
 assert.equal(dispatched,false);assert.equal(a.testApp.store.active('error').length,0);
 console.log('REPRODUZIDO na versão enviada: descrição digitada e clique antes da classificação = formulário bloqueado pela validação nativa.');
 f=a.open();f.elements.erro_cometido.value=unknown;
 // After classifier, unknown still lacks required fields.
 a.testApp.applyClassification(f);assert.equal(await a.clickSave(),false);
 console.log('REPRODUZIDO: descrição desconhecida também não é salva.');
}else{
 assert.equal(dispatched,true);assert.equal(a.testApp.store.active('error').length,1);
 assert.equal(a.testApp.store.active('error')[0].data.categoria,'Competências do CETRAN e do CONTRANDIFE');
 assert.match(a.testApp.store.active('error')[0].data.macete,/Municípios/);assert.match(a.toast.textContent,/salvo/i);assert.equal(a.modal.open,false);
 console.log('PASS: descrição conhecida e clique imediato, erro/autoclassificação/macete gravados.');
 f=a.open();f.elements.erro_cometido.value=unknown;
 assert.equal(await a.clickSave(),true);assert.equal(a.testApp.store.active('error').length,2);
 assert.equal(a.testApp.store.active('error')[1].data.categoria,'A classificar');
 console.log('PASS: descrição desconhecida salva com classificação pendente.');
 f=a.open();assert.equal(await a.clickSave(),true);assert.equal(a.modal.open,true);assert.match(f.nodes['#recordSaveError'].textContent,/Digite a descrição/);assert.equal(a.testApp.store.active('error').length,2);
 console.log('PASS: formulário vazio mostra erro dentro do próprio modal e não grava.');
 const b=await boot();assert.equal(b.testApp.store.active('error').length,2);
 assert.ok(b.testApp.store.active('error').some(x=>x.data.erro_cometido===cetran));assert.ok(b.testApp.store.active('error').some(x=>x.data.erro_cometido===unknown));
 console.log('PASS: nova instância do HTML recupera os dois registros do armazenamento simulado.');
}

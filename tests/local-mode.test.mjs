import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeLocalCache,Store} from '../store.mjs';
import {readFileSync} from 'node:fs';
test('existing local records and tombstones remain intact during migration',()=>{
 const local=[{id:'1',kind:'error',data:{assunto:'Local'},deleted:false},{id:'2',kind:'error',data:{assunto:'Excluído'},deleted:true}];
 const cached=[{id:'1',kind:'error',data:{assunto:'Remoto'}},{id:'2',kind:'error',data:{assunto:'Não restaurar'}},{id:'3',kind:'review',data:{answer:'Anterior'},dirty:true,conflict:true}];
 const result=mergeLocalCache(local,cached);
 assert.equal(result.length,3);
 assert.equal(result[0].data.assunto,'Local');
 assert.equal(result[1].deleted,true);
 assert.equal(result[2].dirty,false);
 assert.equal(result[2].conflict,false);
 assert.equal(cached[2].dirty,true);
});
test('local preferences are not overwritten by cached settings',()=>{
 assert.equal(mergeLocalCache([{id:'1',kind:'settings',data:{name:'Local'}}],[{id:'2',kind:'settings',data:{name:'Anterior'}}]).length,1);
});
test('local store has no authentication, sync, or remote API methods',()=>{
 const s=new Store();
 for(const method of ['auth','signup','request','getToken','sync','ai','startSession','logout'])assert.equal(s[method],undefined);
 assert.equal(s.status,'local');
});
test('interface no longer has account, login, or registration routes',()=>{
 const src=readFileSync(new URL('../app.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(src,/authForm|passwordForm|store\.user|store\.auth|store\.sync|store\.ai|data-act="account"|Criar conta|Entrar \/ criar conta/);
 assert.match(src,/Uso individual/);
 assert.match(src,/await store\.init\(\);render\(\)/);
 assert.match(src,/Validar e importar questões/);
});

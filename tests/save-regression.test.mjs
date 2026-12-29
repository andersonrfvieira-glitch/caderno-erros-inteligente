import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareRecordForSave} from '../core.mjs';
import {Store,mergeDurableItems} from '../store.mjs';
const cetran='É errado e eu marquei certo. Compete aos CETRAN e ao CONTRANDIFE dirimir conflitos sobre circunscrição e competência de trânsito no âmbito dos Estados da Federação.';
const input=description=>({erro_cometido:description,disciplina:'',assunto:'',categoria:'',correcao:'',macete:''});
test('salvamento imediato apenas com a descrição classifica e gera macete',()=>{
 const r=prepareRecordForSave(input(cetran));
 assert.equal(r.disciplina,'Legislação de Trânsito');
 assert.equal(r.assunto,'Sistema Nacional de Trânsito (SNT)');
 assert.equal(r.categoria,'Competências do CETRAN e do CONTRANDIFE');
 assert.match(r.macete,/M de Municípios/);assert.equal(r.erro_cometido,cetran);
});
test('descrição desconhecida é salva com classificação pendente',()=>{
 const r=prepareRecordForSave(input('Confundi uma regra inédita sobre ZYXQ.'));
 assert.equal(r.erro_cometido,'Confundi uma regra inédita sobre ZYXQ.');
 assert.equal(r.disciplina,'A classificar');assert.equal(r.assunto,'A classificar');assert.equal(r.categoria,'A classificar');
 assert.equal(r.verificacao_necessaria,true);assert.match(r.ai_status,/pendente/);
});
test('campos vazios não geram registro inútil; revisão manual pode ser salva',()=>{
 assert.throws(()=>prepareRecordForSave(input('')),/Digite a descrição/);
 const r=prepareRecordForSave({...input(''),disciplina:'Matemática',assunto:'Álgebra'});
 assert.equal(r.tipo,'revisao');assert.equal(r.categoria,'A classificar');
});
test('classificação posterior substitui pendências e preserva ajustes manuais',()=>{
 let r=prepareRecordForSave({...input(cetran),disciplina:'A classificar',assunto:'Trânsito — órgãos',categoria:'A classificar',macete:'Meu macete',macete_origem:'manual'});
 assert.equal(r.disciplina,'Legislação de Trânsito');assert.equal(r.assunto,'Trânsito — órgãos');assert.equal(r.categoria,'Competências do CETRAN e do CONTRANDIFE');assert.equal(r.macete,'Meu macete');
});
function harness(){
 let primary=[],fallback=null,broken=false,altBroken=false;
 return {io:{read:async()=>{if(broken)throw Error('IDB blocked');return structuredClone(primary)},write:async(_k,x)=>{if(broken)throw Error('IDB blocked');primary=structuredClone(x)},readAlternative:()=>structuredClone(fallback),writeAlternative:x=>{if(altBroken)throw Error('quota exceeded');fallback=structuredClone(x)},clearAlternative:()=>{fallback=null}},breakPrimary(){broken=true},restorePrimary(){broken=false},breakAlt(){altBroken=true},restoreAlt(){altBroken=false},get primary(){return primary},get fallback(){return fallback}};
}
test('gravação confirmada permanece após recarregar o caderno',async()=>{
 const h=harness(),s=new Store(h.io);await s.init();
 const id=await s.save('error',prepareRecordForSave(input(cetran)));
 const reopened=new Store(h.io);await reopened.init();
 assert.equal(reopened.active('error').length,1);assert.equal(reopened.active('error')[0].id,id);assert.equal(reopened.active('error')[0].data.erro_cometido,cetran);
});
test('armazenamento alternativo guarda dados se IndexedDB falhar e depois recupera',async()=>{
 const h=harness(),s=new Store(h.io);await s.init();await s.save('error',prepareRecordForSave(input(cetran)));
 h.breakPrimary();await s.save('error',prepareRecordForSave(input('Um tema ZYXQ desconhecido.')));
 assert.equal(s.status,'fallback');assert.equal(h.fallback.length,2);
 const reloaded=new Store(h.io);await reloaded.init();assert.equal(reloaded.active('error').length,2);assert.equal(reloaded.status,'fallback');
 h.restorePrimary();const repaired=new Store(h.io);await repaired.init();assert.equal(repaired.active('error').length,2);assert.equal(h.primary.length,2);assert.equal(h.fallback,null);
});
test('quando ambos os armazenamentos falham, não há falso registro nem duplicação ao tentar novamente',async()=>{
 const h=harness(),s=new Store(h.io);await s.init();h.breakPrimary();h.breakAlt();
 const r=prepareRecordForSave(input(cetran));
 await assert.rejects(s.save('error',r),/Não foi possível gravar/);assert.equal(s.active('error').length,0);
 h.restorePrimary();h.restoreAlt();await s.save('error',r);assert.equal(s.active('error').length,1);
});
test('operações simultâneas são serializadas sem perder um dos registros',async()=>{
 const h=harness(),s=new Store(h.io);await s.init();await Promise.all([s.save('error',prepareRecordForSave(input(cetran))),s.save('error',prepareRecordForSave(input('Crase')))]);
 assert.equal(s.active('error').length,2);assert.equal(h.primary.length,2);
});
test('reconciliação mantém itens distintos e respeita tombstones recentes',()=>{
 const merged=mergeDurableItems([{id:'1',kind:'error',modified:1,deleted:false},{id:'2',kind:'error',modified:1}],[{id:'1',kind:'error',modified:2,deleted:true},{id:'3',kind:'error',modified:1}]);
 assert.equal(merged.length,3);assert.equal(merged.find(x=>x.id==='1').deleted,true);
});

import test from 'node:test';import assert from 'node:assert/strict';import {validRecord,importRecords,signature,nextReview,stats,domain,mastery,validQuestion,practiceQuestions,csvCell,backup,day,classifyDescription,descriptionRecords,validateBackupEntity,uuid,mnemonicSuggestions,withAutomaticMnemonic} from '../core.mjs';
const base={disciplina:'Informática',assunto:'Worm',erro_cometido:'Confundi malware',correcao:'Autorreplicação',motivo_codigo:'E03'};
const record=()=>validRecord(base);
test('campos essenciais e assunto não fabricam erro',()=>{assert.throws(()=>validRecord({disciplina:'a'}));assert.equal(validRecord({disciplina:'Português',assunto:'Onde e aonde'}).tipo,'revisao')});
test('causa não confirmada por padrão',()=>assert.equal(record().motivo_confirmado,false));
test('importação versionada e validação individual',()=>{assert.throws(()=>importRecords({schema_version:'0',records:[]}));let x=importRecords({schema_version:'1.0',records:[base,{}, {...base,motivo_confirmado:true}]});assert.equal(x[0].ok,true);assert.equal(x[1].ok,false);assert.equal(x[2].record.motivo_confirmado,false)});
test('duplicidade normaliza acentos e espaços',()=>assert.equal(signature(record()),signature(validRecord({...base,disciplina:'informatica',assunto:' WORM '}))));
test('algoritmo de revisão respeita progressão e limite',()=>{let r=record(),d=new Date(2026,0,1,12);assert.equal(nextReview(r,'Bom',undefined,d).proxima_revisao,'2026-01-04');assert.equal(nextReview({...r,step:7},'Fácil',undefined,d).step,7);assert.equal(nextReview({...r,step:7},'Errei',undefined,d).step,0);assert.equal(nextReview(r,'Errei',undefined,d).reincidencias,1);assert.throws(()=>nextReview(r,'inválido'))});
test('indicadores só calculam taxa com denominador',()=>{assert.equal(stats([]).accuracy,null);let a=[{kind:'error',data:record()},{kind:'attempt',data:{correct:true}},{kind:'attempt',data:{correct:false}},{kind:'review',data:{rating:'Bom',date:day()}}];assert.equal(stats(a).accuracy,50);assert.equal(stats(a).total,1);assert.equal(stats(a).completed,1);assert.equal(stats(a).reviewAccuracy,100)});
test('domínio sem dados é nulo',()=>{assert.equal(domain([]),null);assert.equal(mastery(null),'Sem dados');assert.equal(domain([{rating:'Errei'},{rating:'Fácil'}]),50)});
test('questões incoerentes são rejeitadas',()=>{assert.throws(()=>validQuestion({enunciado:'a',options:['x','y'],correct:2,comment:'x'}));assert.throws(()=>validQuestion({enunciado:'a',options:['x','y'],correct:0}));assert.equal(validQuestion({enunciado:'a',options:['x','y'],correct:0,comment:'x'}).correct,0)});
test('treino local não inventa alternativas',()=>{const r=record(),r2=validRecord({...base,assunto:'Spyware',correcao:'Monitora atividades'});assert.equal(practiceQuestions([{id:'a',data:r}]).length,0);const q=practiceQuestions([{id:'a',data:r},{id:'b',data:r2}]);assert.equal(q.length,2);assert.ok(q.every(x=>x.options.includes(r.correcao)&&x.options.includes(r2.correcao)))});
test('exporta células CSV sem fórmulas ativas',()=>assert.equal(csvCell('=1+1'),'"\'=1+1"'));
test('backup não exporta tombstones',()=>assert.equal(backup([{kind:'error',id:'a',data:record(),deleted:true},{kind:'error',id:'b',data:record()}]).items.length,1));

const cetran='É errado e eu marquei certo. Compete aos CETRAN e ao CONTRANDIFE dirimir conflitos sobre circunscrição e competência de trânsito no âmbito dos Estados da Federação.';
test('classifica a descrição real do estudante',()=>{
 assert.deepEqual(classifyDescription(cetran),{disciplina:'Legislação de Trânsito',assunto:'Sistema Nacional de Trânsito (SNT)',categoria:'Competências do CETRAN e do CONTRANDIFE',subassunto:'Conflitos de circunscrição e competência',complete:true});
});
test('classifica descrição em diferentes disciplinas e evita termos parciais',()=>{
 assert.equal(classifyDescription('Qual o uso da crase?').assunto,'Crase');
 assert.equal(classifyDescription('O que é habeas corpus?').disciplina,'Direito Constitucional');
 assert.equal(classifyDescription('Calcule juros compostos').categoria,'Juros compostos');
 assert.equal(classifyDescription('CONTRAN e suas atribuições.').categoria,'Competências do CONTRAN');
 assert.equal(classifyDescription('CONTRANDIFE elabora relatórios.').subassunto,'');
 assert.equal(classifyDescription('Marquei certo, não sei o tema.').complete,false);
});
test('classificação aprende com matéria e categoria já registradas',()=>{
 const r=validRecord({disciplina:'Arquivologia',assunto:'Tabela de temporalidade',categoria:'Gestão documental',erro_cometido:'Confundi os prazos da tabela de temporalidade.'});
 const c=classifyDescription('A tabela de temporalidade tem prazos.',[{data:r}]);
 assert.equal(c.disciplina,r.disciplina);assert.equal(c.categoria,r.categoria);
});
test('texto em lote conserva a descrição, não cria fundamento nem confirma a causa',()=>{
 const input=descriptionRecords('• '+cetran+'\n• Revisar crase\n\n• Tema que não conheço');
 assert.equal(input.records.length,3);
 const [a,b,c]=importRecords(input).map(x=>x.record);
 assert.equal(a.erro_cometido,cetran);assert.equal(a.gabarito,'Errado');assert.equal(a.resposta_marcada,'Certo');
 assert.equal(a.motivo_confirmado,false);assert.equal(a.correcao,'');assert.equal(a.fundamentacao,'');assert.equal(a.verificacao,'Não verificado');
 assert.equal(b.tipo,'revisao');assert.equal(c.assunto,'A classificar');assert.equal(c.categoria,'');
});
test('categoria temática permanece em validação, importação e backup',()=>{
 const row=descriptionRecords(cetran).records[0],r=validRecord(row);
 assert.equal(importRecords({schema_version:'1.0',records:[row]})[0].record.categoria,r.categoria);
 const restored=validateBackupEntity({id:uuid(),kind:'error',data:r});
 assert.equal(restored.data.categoria,r.categoria);
 assert.equal(validRecord(base).categoria,''); // compatibilidade retroativa
});

test('macete para o caso concreto do CETRAN usa o âmbito municipal e identifica a fonte',()=>{
 const r=descriptionRecords(cetran).records[0];
 assert.match(r.macete,/Municípios/);assert.match(r.macete,/CONTRAN: União, Estados e DF/);
 assert.equal(r.macete_origem,'regra');assert.match(r.macete_referencia,/art. 14, IX/);
 assert.equal(mnemonicSuggestions(r).length,3);
 assert.equal(r.correcao,undefined);
});
test('macetes locais para matérias diferentes são informativos',()=>{
 const cases=[['Confundi crase','AO'],['Confundi worm','replica-se'],['Juros compostos','juros sobre juros'],['Errei o verbo to be','I AM']];
 for(const [erro_cometido,expected] of cases)assert.ok(mnemonicSuggestions({erro_cometido})[0].text.includes(expected));
 assert.ok(mnemonicSuggestions({erro_cometido:'worm e spyware'})[0].text.includes('spyware espiona'));
});
test('correção explícita tem prioridade, conserva exceções e permite siglas',()=>{
 const r={erro_cometido:'Confundi crase',assunto:'Crase',correcao:'Não ocorre crase antes de verbo, salvo condição explicitamente estudada.'};
 const m=mnemonicSuggestions(r);assert.equal(m[0].origin,'correcao');assert.ok(m[0].text.includes(r.correcao));
 const list=mnemonicSuggestions({assunto:'Princípios',correcao:'Princípios: legalidade, impessoalidade, moralidade, publicidade e eficiência.'});
 assert.ok(list[0].text.startsWith('LIMPE →'));assert.equal(list.length,3);
});
test('enunciado falso desconhecido recebe lembrete, não conteúdo inventado',()=>{
 const r=mnemonicSuggestions({erro_cometido:'É errado e eu marquei certo. Uma regra desconhecida tem prazo de oito dias.',assunto:'Prazo especial'});
 assert.equal(r[0].origin,'recuperacao');assert.match(r[0].text,/ERRADO/);assert.doesNotMatch(r[0].text,/oito dias/);
 assert.equal(mnemonicSuggestions({}).length,0);
});
test('macete personalizado é mantido e apenas descrição idêntica reaproveita conteúdo',()=>{
 const old={erro_cometido:'Esse exemplo desconhecido tem condições especiais.',assunto:'Tema desconh.',macete:'Meu macete'};
 assert.equal(withAutomaticMnemonic(old).macete,'Meu macete');
 const r=mnemonicSuggestions({...old,macete:''},[old])[0];
 assert.equal(r.origin,'reutilizado');assert.equal(r.text,'Meu macete');
 assert.notEqual(mnemonicSuggestions({erro_cometido:'Outras condições especiais.',assunto:old.assunto},[old])[0].text,'Meu macete');
});
test('macete tem origem preservada na validação e no backup',()=>{
 const r=validRecord(descriptionRecords(cetran).records[0]);
 const restored=validateBackupEntity({id:uuid(),kind:'error',data:r}).data;
 assert.equal(restored.macete,r.macete);assert.equal(restored.macete_origem,'regra');assert.equal(restored.macete_referencia,r.macete_referencia);
 const batch=descriptionRecords('• '+cetran+'\n• Revisar crase').records;
 assert.ok(batch.every(x=>x.macete.length>0));
});

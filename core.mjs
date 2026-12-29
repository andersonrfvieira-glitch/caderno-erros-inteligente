export const CAUSES=['Falta de atenção','Desconhecimento do conteúdo','Confusão entre conceitos','Desconhecimento da legislação','Confusão entre normas ou competências','Erro de interpretação','Esquecimento do conteúdo','Erro de cálculo','Generalização indevida','Desconhecimento de exceção à regra','Conteúdo desatualizado','Desatenção às palavras-chave','Insegurança ou alteração indevida da resposta','Dificuldade de aplicação prática','Confusão entre jurisprudências','Desconhecimento de doutrina','Falta de domínio do procedimento','Gerenciamento do tempo','Resposta por tentativa ou chute','Causa ainda não identificada'].map((label,i)=>({code:'E'+String(i+1).padStart(2,'0'),label}));
export const ACTIONS=['Treine leitura cuidadosa e destaque palavras-chave.','Estude a teoria e faça exercícios de recuperação.','Prepare um quadro comparativo.','Leia a legislação em fonte oficial.','Compare competências e regras em tabela.','Resolva questões comentadas.','Intensifique as revisões espaçadas.','Resolva exercícios semelhantes.','Compare a regra com seus limites.','Revise regra geral e exceções.','Consulte fonte oficial atualizada.','Destaque os termos que alteram o sentido.','Justifique a resposta antes de marcar.','Resolva casos hipotéticos.','Compare precedentes e datas.','Revise doutrina e posições divergentes.','Pratique o procedimento passo a passo.','Faça exercícios cronometrados.','Fundamente a resposta antes de escolher.','Investigue o motivo durante a próxima revisão.'];
export const INTERVALS=[1,3,7,15,30,60,90,180];
export const KIND=['error','subject','exam','review','question','attempt','study','mock','legal','plan','settings','batch','flashcard'];
export const uuid=()=>globalThis.crypto?.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{let r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});
export const day=(d=new Date())=>{d=new Date(d);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
export const addDays=(n,d=new Date())=>{let x=new Date(d);x.setDate(x.getDate()+n);return day(x)};
export const normalize=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const field=(obj,k,max=20000)=>typeof obj?.[k]==='string'?obj[k].slice(0,max).trim():'';
export function validRecord(input){if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Registro inválido.');const disciplina=field(input,'disciplina',120),assunto=field(input,'assunto',180);if(!disciplina||!assunto)throw Error('Disciplina e assunto são obrigatórios.');const erro_cometido=field(input,'erro_cometido'),tipo=input.tipo==='revisao'||!erro_cometido?'revisao':'erro';let r={disciplina,assunto,tipo,erro_cometido,motivo_codigo:CAUSES.some(c=>c.code===input.motivo_codigo)?input.motivo_codigo:'E20',motivo_confirmado:typeof input.motivo_confirmado==='boolean'&&input.motivo_confirmado,verificacao_necessaria:!!input.verificacao_necessaria,status:['ativo','superado','arquivado'].includes(input.status)?input.status:'ativo',favorito:Boolean(input.favorito),dificuldade:['Fácil','Média','Difícil'].includes(input.dificuldade)?input.dificuldade:'Média',step:Number.isInteger(input.step)?Math.max(0,Math.min(7,input.step)):0,reincidencias:Math.max(0,Math.min(9999,Number(input.reincidencias)||0)),proxima_revisao:/^\d{4}-\d{2}-\d{2}$/.test(input.proxima_revisao||'')?input.proxima_revisao:day(),criado:field(input,'criado',40)||new Date().toISOString(),alterado:new Date().toISOString()};for(const k of ['categoria','subassunto','correcao','macete','macete_origem','macete_referencia','fundamentacao','pegadinha','pergunta_revisao','resposta_revisao','acao_corretiva','banca','ano','fonte','link','resposta_marcada','gabarito','comentario','tags','concurso','verificacao','ultima_revisao','ai_status'])r[k]=field(input,k);if(!r.acao_corretiva)r.acao_corretiva=ACTIONS[CAUSES.findIndex(c=>c.code===r.motivo_codigo)];if(!r.verificacao)r.verificacao='Não verificado';return r}
export const signature=r=>[r.disciplina,r.assunto,r.erro_cometido||r.correcao||'revisão'].map(normalize).join('|');
export function importRecords(data){let parsed=typeof data==='string'?JSON.parse(data):data;if(parsed.schema_version!=='1.0'||!Array.isArray(parsed.records)||parsed.records.length>500)throw Error('Use JSON com schema_version 1.0 e até 500 registros.');return parsed.records.map((r,i)=>{try{return{ok:true,index:i,record:validRecord({...r,motivo_confirmado:false,verificacao:'Não verificado'})}}catch(e){return{ok:false,index:i,error:e.message}}})}
export function nextReview(record,rating,intervals=INTERVALS,date=new Date()){let step=Math.max(0,Math.min(intervals.length-1,record.step||0));switch(rating){case 'Errei':step=0;break;case 'Difícil':step=Math.max(0,step-1);break;case 'Bom':step=Math.min(step+1,intervals.length-1);break;case 'Fácil':step=Math.min(step+2,intervals.length-1);break;default:throw Error('Avaliação inválida')}return{...record,step,proxima_revisao:addDays(intervals[step],date),ultima_revisao:day(date),reincidencias:(record.reincidencias||0)+(rating==='Errei'?1:0),alterado:new Date(date).toISOString()}}
export function domain(reviews,attempts=[]){let scores=[...reviews.map(r=>({Errei:0,Difícil:40,Bom:78,Fácil:100}[r.rating])).filter(Number.isFinite),...attempts.map(a=>a.correct?100:0)];return scores.length?Math.round(scores.reduce((a,b)=>a+b,0)/scores.length):null}
export const mastery=n=>n===null?'Sem dados':n<25?'Crítico':n<50?'Insuficiente':n<70?'Em desenvolvimento':n<85?'Bom domínio':'Domínio elevado';
export function stats(items){let rec=items.filter(i=>i.kind==='error'&&!i.deleted&&i.data.status!=='arquivado').map(i=>i.data),rev=items.filter(i=>i.kind==='review'&&!i.deleted).map(i=>i.data),att=items.filter(i=>i.kind==='attempt'&&!i.deleted).map(i=>i.data),today=day();return{total:rec.filter(r=>r.tipo==='erro').length,topics:new Set(rec.map(r=>normalize(r.disciplina)+'|'+normalize(r.assunto))).size,subjects:new Set(rec.map(r=>normalize(r.disciplina))).size,due:rec.filter(r=>r.status==='ativo'&&r.proxima_revisao<=today).length,overdue:rec.filter(r=>r.status==='ativo'&&r.proxima_revisao<today).length,completed:rev.filter(r=>r.date===today).length,mastered:rec.filter(r=>r.status==='superado').length,recurrent:rec.filter(r=>r.reincidencias>0).length,accuracy:att.length?Math.round(att.filter(a=>a.correct).length/att.length*100):null,reviewAccuracy:rev.length?Math.round(rev.filter(r=>['Bom','Fácil'].includes(r.rating)).length/rev.length*100):null,reviews:rev.length,attempts:att.length,minutes:items.filter(i=>i.kind==='study'&&!i.deleted).reduce((s,i)=>s+(Number(i.data.minutes)||0),0)}}
export function validQuestion(q){if(!q||typeof q!=='object'||!field(q,'enunciado')||!Array.isArray(q.options)||q.options.length<2||q.options.length>5||q.options.some(x=>typeof x!=='string'||!x.trim())||!Number.isInteger(q.correct)||q.correct<0||q.correct>=q.options.length||!field(q,'comment'))throw Error('Questão inválida.');return{enunciado:field(q,'enunciado'),options:q.options.map(x=>x.slice(0,2000)),correct:q.correct,comment:field(q,'comment'),explanations:Array.isArray(q.explanations)?q.options.map((_,i)=>typeof q.explanations[i]==='string'?q.explanations[i].slice(0,2000):''):[],disciplina:field(q,'disciplina',120),assunto:field(q,'assunto',180),macete:field(q,'macete'),fundamentacao:field(q,'fundamentacao'),pegadinha:field(q,'pegadinha'),source:field(q,'source',100),recordId:field(q,'recordId',80)}}
export function practiceQuestions(records){let result=[];for(const {id,data:r} of records.filter(i=>i.data.correcao)){let alternatives=[r.correcao,...records.filter(i=>i.id!==id&&i.data.correcao&&normalize(i.data.disciplina)===normalize(r.disciplina)).map(i=>i.data.correcao)].filter((s,i,a)=>a.findIndex(x=>normalize(x)===normalize(s))===i).slice(0,4);if(alternatives.length<2)continue;let options=alternatives.map(x=>({x,sort:Math.random()})).sort((a,b)=>a.sort-b.sort).map(a=>a.x);result.push(validQuestion({enunciado:'Qual afirmação corresponde ao conteúdo “'+r.assunto+'”?',options,correct:options.indexOf(r.correcao),comment:r.correcao,explanations:options.map(v=>v===r.correcao?'Corresponde à correção registrada no caderno.':'Não corresponde à correção registrada para este assunto.'),disciplina:r.disciplina,assunto:r.assunto,macete:r.macete,source:'Treino local baseado no caderno',recordId:id}))}return result}
export function csvCell(v){let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
export function backup(items){return{schema_version:'1.0',type:'cei-backup',exported_at:new Date().toISOString(),items:items.filter(i=>!i.deleted).map(({kind,data,id})=>({kind,data,id}))}}
export const EXT_PROMPT='Organize meu texto em JSON puro, sem markdown, com {"schema_version":"1.0","records":[{"disciplina":"","assunto":"","subassunto":"","categoria":"","tipo":"erro ou revisao","erro_cometido":"","motivo_codigo":"E20","motivo_confirmado":false,"correcao":"","macete":"","fundamentacao":"","pegadinha":"","pergunta_revisao":"","resposta_revisao":"","acao_corretiva":"","verificacao_necessaria":true}]}. Classifique em disciplina, assunto e categoria temática específica. Não invente gabarito, erro, causa ou fundamento legal. Se há somente assunto pendente, use tipo revisao e erro vazio. Marque fonte não verificada. Produza macetes corretos e curtos. Texto de análise:\n';

export function validateBackupEntity(item){
 if(!item||!KIND.includes(item.kind)||typeof item.id!=='string'||!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(item.id)||!item.data||typeof item.data!=='object'||Array.isArray(item.data)||JSON.stringify(item.data).length>120000)throw Error('Item de backup inválido.');
 let data=item.data;if(item.kind==='error')data=validRecord(data);else if(item.kind==='question')data=validQuestion(data);
 else if(item.kind==='review'&&(!['Errei','Difícil','Bom','Fácil'].includes(data.rating)||typeof data.recordId!=='string'||typeof data.date!=='string'))throw Error('Revisão inválida.');
 else if(item.kind==='attempt'&&typeof data.correct!=='boolean')throw Error('Tentativa inválida.');
 else if(item.kind==='settings'&&data.intervals&&(!Array.isArray(data.intervals)||data.intervals.length!==8||data.intervals.some((x,i)=>!Number.isInteger(x)||x<1||x>3650||i>0&&x<=data.intervals[i-1])))throw Error('Intervalos inválidos.');
 for(const k of ['minutes','correct','wrong','blank','weight'])if((item.kind==='mock'||item.kind==='study'||item.kind==='plan'||item.kind==='subject')&&k in data&&(!Number.isFinite(Number(data[k]))||Number(data[k])<0))throw Error('Valor numérico inválido.');
 return {id:item.id,kind:item.kind,data};
}

// Taxonomia inicial para concursos e estudos; termos específicos prevalecem sobre termos genéricos.
const TAXONOMY=[
 ['Legislação de Trânsito','Sistema Nacional de Trânsito (SNT)','Competências do CETRAN e do CONTRANDIFE','Conflitos de circunscrição e competência',['cetran','contrandife','circunscricao e competencia de transito']],
 ['Legislação de Trânsito','Sistema Nacional de Trânsito (SNT)','Competências do CONTRAN','',['contran','conselho nacional de transito']],
 ['Legislação de Trânsito','Sistema Nacional de Trânsito (SNT)','Órgãos e competências de trânsito','',['sistema nacional de transito','senatran','jari','detran','orgao executivo de transito']],
 ['Legislação de Trânsito','Infrações e penalidades','Infrações de trânsito','',['infracao de transito','infracoes de transito','multa de transito','penalidade de transito','gravissima','pontos na cnh']],
 ['Legislação de Trânsito','Habilitação','CNH e condutores','',['cnh','carteira nacional de habilitacao','permissao para dirigir','habilitacao de condutor']],
 ['Legislação de Trânsito','Normas gerais de circulação e conduta','Regras de circulação','',['preferencia de passagem','ultrapassagem','faixa de pedestres','via arterial','velocidade maxima','circulacao e conduta']],
 ['Legislação de Trânsito','Crimes de trânsito','Responsabilidade penal','',['crime de transito','embriaguez ao volante','homicidio culposo na direcao']],
 ['Legislação de Trânsito','Sinalização de trânsito','Sinalização viária','',['sinalizacao de transito','placa de regulamentacao','semaforo']],
 ['Língua Portuguesa','Crase','Gramática','',['crase','acento grave']],
 ['Língua Portuguesa','Concordância verbal e nominal','Sintaxe','',['concordancia verbal','concordancia nominal','sujeito e verbo']],
 ['Língua Portuguesa','Regência verbal e nominal','Sintaxe','',['regencia verbal','regencia nominal']],
 ['Língua Portuguesa','Colocação pronominal','Sintaxe','',['proclise','mesoclise','enclise','colocacao pronominal']],
 ['Língua Portuguesa','Pontuação','Sintaxe','',['pontuacao','virgula','ponto e virgula']],
 ['Língua Portuguesa','Classes de palavras','Morfologia','',['adjetivo','substantivo','preposicao','conjuncao','classes de palavras','pronome','adverbio']],
 ['Língua Portuguesa','Ortografia','Gramática','',['ortografia','hifen','onde e aonde','acentuacao']],
 ['Língua Portuguesa','Interpretação de textos','Compreensão textual','',['interpretacao de texto','inferencia textual','ideia central','coesao','coerencia']],
 ['Direito Constitucional','Direitos e garantias fundamentais','Direitos individuais e coletivos','',['habeas corpus','habeas data','mandado de seguranca','direitos fundamentais','art. 5','artigo 5 da constituicao']],
 ['Direito Constitucional','Organização do Estado','Repartição de competências','',['competencia privativa da uniao','competencia concorrente','organizacao do estado','entes federativos']],
 ['Direito Constitucional','Controle de constitucionalidade','Jurisdição constitucional','',['controle de constitucionalidade','adin','acao direta de inconstitucionalidade','adpf']],
 ['Direito Constitucional','Poderes do Estado','Organização dos poderes','',['poder legislativo','poder judiciario','poder executivo','separacao de poderes']],
 ['Direito Administrativo','Princípios da Administração Pública','Princípios administrativos','',['limpe','principios da administracao publica','impessoalidade','moralidade administrativa']],
 ['Direito Administrativo','Atos administrativos','Elementos, atributos e espécies','',['ato administrativo','atos administrativos','autoexecutoriedade','presuncao de legitimidade','revogacao do ato']],
 ['Direito Administrativo','Poderes administrativos','Poder de polícia e demais poderes','',['poder de policia','poder hierarquico','poder disciplinar','poder regulamentar','abuso de poder']],
 ['Direito Administrativo','Licitações e contratos','Contratação pública','',['licitacao','licitacoes','contrato administrativo','14.133','14133','pregao']],
 ['Direito Administrativo','Agentes públicos','Regime jurídico e responsabilidade','',['servidor publico','agente publico','agentes publicos','concurso publico','cargo publico']],
 ['Direito Administrativo','Responsabilidade civil do Estado','Responsabilidade estatal','',['responsabilidade civil do estado','risco administrativo']],
 ['Direito Penal','Teoria do crime','Tipicidade, ilicitude e culpabilidade','',['tipicidade','ilicitude','culpabilidade','dolo eventual','erro de tipo','legitima defesa','estado de necessidade']],
 ['Direito Penal','Aplicação da lei penal','Lei penal no tempo e no espaço','',['lei penal no tempo','lei penal no espaco','abolitio criminis','extraterritorialidade']],
 ['Direito Penal','Crimes contra o patrimônio','Tipos penais','',['furto','roubo','estelionato','apropriacao indebita']],
 ['Direito Penal','Crimes contra a Administração Pública','Tipos penais','',['peculato','concussao','prevaricacao','corrupcao passiva','corrupcao ativa']],
 ['Direito Processual Penal','Inquérito policial','Investigação criminal','',['inquerito policial','indiciamento','investigacao criminal']],
 ['Direito Processual Penal','Prisões e medidas cautelares','Prisão processual','',['prisao preventiva','prisao temporaria','prisao em flagrante','audiencia de custodia']],
 ['Direito Processual Penal','Provas','Prova penal','',['cadeia de custodia','prova ilicita','provas no processo penal']],
 ['Direito Penal Militar','Crimes militares','Código Penal Militar','',['crime militar','crimes militares','codigo penal militar','desercao','insubordinacao','cpm']],
 ['Direito Processual Penal Militar','Inquérito policial militar','Investigação militar','',['inquerito policial militar','ipm','codigo de processo penal militar','cppm']],
 ['Informática','Segurança da informação','Malware e ameaças','Worm',['worm','autorreplicacao','autorreplicar']],
 ['Informática','Segurança da informação','Malware e ameaças','Spyware',['spyware']],
 ['Informática','Segurança da informação','Malware e ameaças','',['ransomware','trojan','phishing','malware','virus de computador','antivirus']],
 ['Informática','Redes de computadores','Protocolos e redes','',['tcp/ip','protocolo http','dns','endereco ip','roteador','redes de computadores']],
 ['Informática','Planilhas eletrônicas','Excel e funções','',['excel','planilha eletronica','procv','procx','somase','cont.se']],
 ['Informática','Sistemas operacionais','Windows e Linux','',['windows','linux','sistema operacional','explorador de arquivos']],
 ['Informática','Banco de dados','SQL e modelagem','',['sql','banco de dados','chave primaria','postgresql','normalizacao de dados']],
 ['Raciocínio Lógico','Lógica proposicional','Proposições e conectivos','',['logica proposicional','tabela verdade','proposicao','proposicoes','equivalencia logica','negacao logica','tautologia']],
 ['Raciocínio Lógico','Raciocínio argumentativo','Inferência e argumentos','',['silogismo','argumento valido','premissa']],
 ['Matemática','Matemática financeira','Juros compostos','',['juros compostos','capitalizacao composta']],
 ['Matemática','Matemática financeira','Juros simples','',['juros simples']],
 ['Matemática','Porcentagem','Razão e proporção','',['porcentagem','percentual','regra de tres']],
 ['Matemática','Probabilidade e estatística','Probabilidade','',['probabilidade','evento aleatorio']],
 ['Matemática','Equações','Álgebra','',['equacao','equacoes','funcao quadratica']],
 ['Inglês','Verbo to be','Gramática','',['verbo to be','verb to be']],
 ['Inglês','Tempos verbais','Grammar — verb tenses','',['simple present','present simple','present continuous','past simple','simple past','past continuous','present perfect','going to']],
 ['Inglês','Pronomes','Gramática','',['object pronouns','subject pronouns','possessive pronouns']],
 ['Inglês','Comparativos e superlativos','Gramática','',['comparative adjectives','superlative adjectives','comparatives','superlatives']],
 ['Direitos Humanos','Tratados internacionais','Proteção internacional dos direitos humanos','',['declaracao universal dos direitos humanos','pacto de san jose','convencao americana de direitos humanos']],
 ['Administração Geral','Funções administrativas','Planejamento, organização, direção e controle','',['funcoes administrativas','processo administrativo podc','planejamento estrategico','analise swot']],
 ['Contabilidade Geral','Patrimônio','Ativo, passivo e patrimônio líquido','',['patrimonio liquido','balanco patrimonial','ativo circulante','passivo circulante']],
 ['Contabilidade Geral','Escrituração contábil','Método das partidas dobradas','',['partidas dobradas','debito e credito','lancamento contabil']],
 ['Português / Redação Oficial','Comunicação oficial','Redação administrativa','',['redacao oficial','manual de redacao da presidencia','oficio circular']],
 ['Pedagogia','BNCC e currículo','Currículo escolar','',['bncc','base nacional comum curricular','curriculo escolar']],
 ['Pedagogia','Legislação educacional','Lei de Diretrizes e Bases','',['ldb','lei de diretrizes e bases','9394','9.394']]
];
const DISCIPLINE_HINTS=[
 ['Legislação de Trânsito',['codigo de transito brasileiro','ctb','legislacao de transito']],
 ['Língua Portuguesa',['lingua portuguesa','portugues','gramatica portuguesa']],
 ['Direito Constitucional',['direito constitucional','constituicao federal']],
 ['Direito Administrativo',['direito administrativo','administracao publica']],
 ['Direito Penal Militar',['direito penal militar']],
 ['Direito Processual Penal Militar',['direito processual penal militar']],
 ['Direito Processual Penal',['direito processual penal','codigo de processo penal','cpp']],
 ['Direito Penal',['direito penal','codigo penal']],
 ['Informática',['informatica','computacao']],
 ['Matemática',['matematica']],
 ['Raciocínio Lógico',['raciocinio logico']],
 ['Inglês',['ingles','english']],
 ['Direitos Humanos',['direitos humanos']],
 ['Contabilidade Geral',['contabilidade']],
 ['Pedagogia',['pedagogia','educacao']],
 ['Administração Geral',['administracao geral']]
];
const slug=s=>normalize(s).replace(/[^a-z0-9]+/g,' ').trim();
const containsTerm=(s,t)=>(' '+s+' ').includes(' '+slug(t)+' ');
const isUnclassified=s=>['','a classificar'].includes(normalize(s));
export function classifyDescription(description,existing=[]){
 const original=String(description??'').trim(),s=slug(original);
 const matches=TAXONOMY.map(([disciplina,assunto,categoria,subassunto,terms])=>({
  disciplina,assunto,categoria,subassunto,score:terms.reduce((n,t)=>n+(containsTerm(s,t)?2+slug(t).split(' ').length*2:0),0)
 })).filter(m=>m.score>0);
 // Reuse an exact known subject/category or a previously saved description from this user's own caderno.
 for(const item of existing){
  const r=item?.data||item;if(!r?.disciplina||!r.assunto||!r.categoria||[r.disciplina,r.assunto,r.categoria].some(isUnclassified))continue;
  const labels=[r.assunto,r.categoria,r.subassunto].filter(x=>slug(x).length>=5);
  const specific=labels.filter(t=>containsTerm(s,t));
  if(slug(r.erro_cometido)===s&&s.length>=6)specific.push(original);
  if(specific.length)matches.push({disciplina:r.disciplina,assunto:r.assunto,categoria:r.categoria,subassunto:r.subassunto||'',score:5+specific.reduce((n,t)=>n+slug(t).split(' ').length*3,0)});
 }
 const hints=DISCIPLINE_HINTS.map(([disciplina,terms])=>({disciplina,score:terms.reduce((n,t)=>Math.max(n,containsTerm(s,t)?slug(t).split(' ').length:0),0)})).filter(x=>x.score).sort((a,b)=>b.score-a.score);
 const hint=hints[0]?.disciplina;
 for(const m of matches)if(m.disciplina===hint)m.score+=4;
 matches.sort((a,b)=>b.score-a.score);
 const best=matches[0],other=matches.find(m=>m.disciplina!==best?.disciplina);
 if(best&&(!other||best.score-other.score>=2||best.disciplina===hint)){
  const {disciplina,assunto,categoria}=best;let subassunto=best.subassunto;if(subassunto==='Conflitos de circunscrição e competência'&&!containsTerm(s,'circunscricao')&&!containsTerm(s,'dirimir conflitos'))subassunto='';return {disciplina,assunto,categoria,subassunto,complete:true};
 }
 return {disciplina:hint||'',assunto:'',categoria:'',subassunto:'',complete:false};
}
export function descriptionRecords(text,existing=[]){
 const content=String(text??'').trim();if(!content)throw Error('Insira uma descrição.');
 if(content.length>100000)throw Error('Limite de 100 mil caracteres por lote.');
 // Bullets and blank lines delimit entries; wrapped sentences stay together.
 const parts=content.split(/\n\s*\n|\n(?=\s*(?:[•▪●]|[-*]\s|\d+[.)]\s))/).map(p=>p.replace(/^\s*(?:[•▪●]|[-*]\s|\d+[.)]\s)\s*/,'').trim()).filter(Boolean);
 if(parts.length>500)throw Error('Limite de 500 descrições por lote.');
 return {schema_version:'1.0',records:parts.map(description=>{
  const c=classifyDescription(description,existing),s=slug(description);
  const revisao=/^(?:preciso revisar|revisar|estudar|assunto para revisar|duvida sobre)\b/.test(s)&&!/(?:\berrei\b|\bmarquei\b|\bconfundi\b)/.test(s);
  const marked=s.match(/\bmarquei (certo|errado|correto|falso|verdadeiro)\b/);
  const key=s.match(/^(?:e |esta )?(certo|errado|correto|falso|verdadeiro)\b/);
  const label=x=>({certo:'Certo',correto:'Certo',verdadeiro:'Certo',errado:'Errado',falso:'Errado'}[x]||'');
  return withAutomaticMnemonic({disciplina:c.disciplina||'A classificar',assunto:c.assunto||'A classificar',categoria:c.categoria||'',subassunto:c.subassunto,tipo:revisao?'revisao':'erro',erro_cometido:description,resposta_marcada:label(marked?.[1]),gabarito:label(key?.[1]),motivo_codigo:'E20',verificacao_necessaria:true,ai_status:c.complete?'Classificação local — conferir':'Classificação incompleta — conferir'},existing);
 })};
}

// Local mnemonic patterns. They add only stable concepts, never infer the
// opposite of an arbitrary false statement. Legal example has a checked source.
const CTB_SOURCE='CTB, art. 12, XIV, e art. 14, IX — https://www.planalto.gov.br/ccivil_03/leis/l9503compilado.htm';
const MNEMONIC_RULES=[
 {all:[['cetran','contrandife','contran'],['circunscricao','dirimir conflitos','conflitos de competencia']], options:[
  'CETRAN/CONTRANDIFE: M de Municípios. CONTRAN: União, Estados e DF.',
  'Conflitos de trânsito: Municípios → CETRAN/CONTRANDIFE; União, Estados e DF → CONTRAN.',
  'Na competência para dirimir conflitos, lembre: municipal → CETRAN/CONTRANDIFE; nacional → CONTRAN (União, Estados e DF).'
 ],ref:CTB_SOURCE},
 {all:[['onde e aonde','onde ou aonde','aonde']],options:['Onde = lugar; aonde = destino com a preposição a.','Vou A lugares: A + onde = aonde. Para localização, use onde.']},
 {all:[['crase','acento grave']],options:['Teste do AO: troque o termo feminino por um masculino equivalente. Se aparecer AO, há um indício de crase; confira as exceções.','Crase = a + a. Procure a preposição e o artigo, não apenas a palavra feminina.']},
 {all:[['concordancia verbal']],options:['Sujeito manda, verbo acompanha: localize o núcleo do sujeito antes de olhar as palavras próximas.']},
 {all:[['concordancia nominal']],options:['Nome é o centro: artigo, adjetivo e outros termos variáveis concordam com o nome.']},
 {all:[['virgula','pontuacao']],options:['Não separe o núcleo da oração por vírgula: confira sujeito, verbo e complemento antes de pontuar.']},
 {all:[['worm'],['spyware']],options:['Worm se espalha; spyware espiona. Pense em W de verme e SPY de espião em inglês.']},
 {all:[['worm']],options:['Worm = verme: replica-se e se espalha entre sistemas, sem depender de anexar-se a outro programa.']},
 {all:[['spyware']],options:['SPY em inglês é espião: spyware monitora ou coleta informações.']},
 {all:[['ransomware']],options:['Ransom = resgate: ransomware bloqueia ou toma dados como reféns para exigir pagamento.']},
 {all:[['phishing']],options:['Phishing parece fishing (pescar): o criminoso lança uma isca para obter dados da vítima.']},
 {all:[['trojan','cavalo de troia']],options:['Trojan = cavalo de Troia: parece legítimo por fora, esconde comportamento malicioso por dentro.']},
 {all:[['dns']],options:['DNS = agenda da rede: transforma nomes de domínio em informações como endereços IP.']},
 {all:[['juros compostos']],options:['Juros compostos = juros sobre juros: M = C × (1 + i)^n, com taxa e prazo na mesma unidade.']},
 {all:[['juros simples']],options:['Juros simples = só sobre o capital inicial: J = C × i × n, com taxa e prazo na mesma unidade.']},
 {all:[['porcentagem','percentual']],options:['Por cento = por 100: p% de x = (p/100) × x.']},
 {all:[['condicional','implicacao'],['proposicao','logica','tabela verdade','p q']],options:['Se P, então Q: só é falsa no caso V → F.']},
 {all:[['conjuncao','conectivo e'],['logica','tabela verdade','proposicao']],options:['E exige os dois: P ∧ Q só é verdadeira quando os dois são verdadeiros.']},
 {all:[['disjuncao','conectivo ou'],['logica','tabela verdade','proposicao']],options:['OU inclusivo aceita pelo menos um verdadeiro; só é falso quando os dois são falsos.']},
 {all:[['verbo to be','verb to be']],options:['I AM; he, she, it IS; you, we, they ARE (presente afirmativo).']},
 {all:[['simple present','present simple','presente simples'],['present continuous','presente continuo']],options:['Simple = rotina; continuous = ação em andamento. No continuous: am/is/are + verbo em -ing.']},
 {all:[['present continuous','presente continuo']],options:['Agora, ação em andamento: am/is/are + verbo em -ing.']},
 {all:[['simple present','present simple']],options:['Rotina e fatos: simple present. No afirmativo, he/she/it pede a forma de terceira pessoa do verbo.']},
 {all:[['past continuous','passado continuo']],options:['Ação em andamento no passado: WAS/WERE + verbo em -ing.']},
 {all:[['present perfect']],options:['Present perfect: HAVE/HAS + particípio passado; liga o passado ao presente.']},
 {all:[['partidas dobradas']],options:['Duas faces do lançamento: total dos débitos = total dos créditos.']},
 {all:[['patrimonio liquido','balanco patrimonial']],options:['A = P + PL. Ativo é igual a passivo mais patrimônio líquido.']},
 {all:[['podc','funcoes administrativas','planejamento organizacao direcao e controle']],options:['PODC: Planejar, Organizar, Dirigir e Controlar.']},
 {all:[['analise swot','matriz swot']],options:['SWOT: forças e fraquezas internas; oportunidades e ameaças externas.']}
];
const compactText=s=>String(s??'').replace(/\s+/g,' ').trim();
const ANSWER_LABELS={certo:'Certo',correto:'Certo',verdadeiro:'Certo',errado:'Errado',falso:'Errado',incorreto:'Errado'};
function reportedAnswer(record){
 const key=normalize(record.gabarito);if(ANSWER_LABELS[key])return ANSWER_LABELS[key];
 const m=slug(record.erro_cometido).match(/^(?:e |esta )?(certo|errado|correto|incorreto|falso|verdadeiro)\b/);
 return m?ANSWER_LABELS[m[1]]:'';
}
function reminderTopic(record){
 const labels=[record.subassunto,record.assunto,record.categoria].map(compactText).filter(x=>!isUnclassified(x));
 return labels[0]||'esta afirmação';
}
function resultMnemonic(text,origin,reference=''){return {text,origin,reference};}
export function mnemonicSuggestions(record,existing=[]){
 if(!record||typeof record!=='object')return [];
 const correction=compactText(record.correcao||record.resposta_revisao),description=compactText(record.erro_cometido);
 const topic=reminderTopic(record);
 // Prefer explicit knowledge supplied by the student, without deleting negatives,
 // exceptions, numeric conditions or inserting a factual assertion.
 if(correction){
  const results=[];
  // An explicit listing after a colon can become an initial-letter mnemonic.
  const colon=correction.indexOf(':');
  if(colon>=0&&correction.length<=360){
   const rest=correction.slice(colon+1).trim().replace(/[.;]$/,'');
   const pieces=rest.split(/[,;]|\s+e\s+/i).map(x=>x.trim()).filter(Boolean);
   const list=pieces.length>=3&&pieces.length<=8&&pieces.every(x=>/^[\p{L}][\p{L}\s-]{0,35}$/u.test(x)&&x.split(/\s+/).length<=4);
   if(list){
    const initials=pieces.map(x=>x[0].toUpperCase()).join('');
    results.push(resultMnemonic(initials+' → '+correction,'correcao'));
   }
  }
  if(correction.length<=300){
   results.push(resultMnemonic('Fixe: '+correction,'correcao'));
   results.push(resultMnemonic('Lembre de '+topic+': '+correction,'correcao'));
  }else results.push(resultMnemonic('Na revisão de '+topic+', explique a regra, as condições e as exceções da correção registrada antes de responder.','recuperacao'));
  return results.slice(0,3);
 }
 if(!description&&topic==='esta afirmação')return [];
 // Exact prior description can reuse a student-approved mnemonic; never match
 // merely on a broad subject, because different questions may have opposite keys.
 const prior=existing.map(i=>i?.data||i).find(r=>r&&r!==record&&description.length>12&&normalize(r.erro_cometido)===normalize(description)&&compactText(r.macete)&&(!reportedAnswer(record)||reportedAnswer(r)===reportedAnswer(record)));
 if(prior)return [resultMnemonic(compactText(prior.macete),'reutilizado',prior.macete_referencia||'')];
 const words=slug(description||[record.assunto,record.categoria,record.subassunto].filter(Boolean).join(' '));
 const rule=MNEMONIC_RULES.find(r=>r.all.every(group=>group.some(term=>containsTerm(words,term))));
 if(rule)return rule.options.map(text=>resultMnemonic(text,'regra',rule.ref||''));
 const answer=reportedAnswer(record);
 // A wrong proposition alone does not establish the correct rule.
 if(answer==='Errado')return [resultMnemonic('Pegadinha em '+topic+': gabarito informado = ERRADO. Antes de remarcar, identifique qual trecho é falso e diga a regra correta.','recuperacao')];
 if(answer==='Certo')return [resultMnemonic('Gabarito informado = CERTO em '+topic+'. Recupere a regra e seus limites antes de responder novamente.','recuperacao')];
 return [resultMnemonic('Ao revisar '+topic+', responda sem olhar: qual é a regra, sua condição e a diferença para o que confundi?','recuperacao')];
}
export function withAutomaticMnemonic(record,existing=[]){
 if(compactText(record.macete))return record;
 const result=mnemonicSuggestions(record,existing)[0];
 return result?{...record,macete:result.text,macete_origem:result.origin,macete_referencia:result.reference}:record;
}

// Registration is intentionally description-first. A missing classification is
// a pending organizational task, not a reason to lose the student's note.
export function prepareRecordForSave(input,existing=[]){
 if(!input||typeof input!=='object')throw Error('Registro inválido.');
 const description=field(input,'erro_cometido'),manualDisciplina=field(input,'disciplina',120),manualAssunto=field(input,'assunto',180);
 if(!description&&(isUnclassified(manualDisciplina)||isUnclassified(manualAssunto)))throw Error('Digite a descrição do erro ou informe a matéria e o assunto para uma revisão.');
 const matched=description?classifyDescription(description,existing):{disciplina:'',assunto:'',categoria:'',subassunto:''};
 const result={...input,erro_cometido:description};
 for(const k of ['disciplina','assunto','categoria']){
  const supplied=field(input,k,k==='disciplina'?120:180);
  result[k]=isUnclassified(supplied)?matched[k]||'A classificar':supplied;
 }
 if(!field(input,'subassunto'))result.subassunto=matched.subassunto||'';
 if([result.disciplina,result.assunto,result.categoria].some(isUnclassified)){
  result.ai_status='Classificação pendente — editar quando possível';
  result.verificacao_necessaria=true;
 }
 if(result.ai_status==='Classificação pendente — editar quando possível'&&![result.disciplina,result.assunto,result.categoria].some(isUnclassified))result.ai_status='Classificação local — conferir';
 return validRecord(result.macete_origem==='manual'?result:withAutomaticMnemonic(result,existing));
}

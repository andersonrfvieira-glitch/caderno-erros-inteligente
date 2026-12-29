# Caderno de Erros Inteligente — v0.4.1 (uso individual)

PWA responsiva para aprendizagem por erros, com entrada direta e sem autenticação. A versão 0.4.1 armazena os dados no IndexedDB de cada navegador/dispositivo e classifica descrições diretamente, sem copiar JSON. O projeto começa com registros reais vazios; dados de exemplo podem ser importados voluntariamente. A aplicação não depende de chamadas de IA para cadastro, pesquisa, revisão, exportação ou indicadores.

## Executar localmente

Requisitos: navegador moderno e Python 3 (servidor de desenvolvimento; não necessário em hospedagem estática).

```bash
python -m http.server 8765
```

Abra http://localhost:8765. O arquivo HTML avulso entregue separadamente é uma alternativa local de experimentação, não substitui a PWA publicada.

## Arquitetura e decisões

A interface usa HTML, CSS e módulos ES nativos, dados em IndexedDB e cache estático via service worker. A atualização preserva o identificador do banco local da v0.1. Se uma sessão anterior ainda estiver salva neste navegador, o cache daquela sessão é incorporado sem substituir registros locais existentes; a sessão local é removida depois da persistência. A aplicação nunca consulta o backend.

O projeto Supabase provisionado na v0.1 permanece intacto e protegido por RLS. Migrações e funções da v0.1 permanecem no repositório como histórico técnico, mas **não são utilizadas pela v0.2**. Nenhuma política de acesso público foi criada. A sincronização entre dispositivos não é oferecida, pois não há identidade de usuário autenticada.

Para transferir dados, use Backup e exportação → Backup completo JSON, depois restaure o arquivo no aparelho de destino. Mantenha cópias externas: limpar os dados do navegador/aplicativo pode remover o caderno. O link público não disponibiliza os registros locais de outro dispositivo.

## Classificação automática de descrições

1. Abra Novo registro e digite ou cole a descrição. Em instantes, a matéria, o assunto, a categoria temática e, quando identificável, o subassunto são sugeridos. Também é possível clicar em **Classificar descrição**.
2. Confira e ajuste as sugestões; nenhum registro é salvo sem sua confirmação. Os valores preenchidos manualmente são preservados durante a digitação.
3. No caso de várias descrições, abra Importação inteligente, cole o texto com uma descrição por marcador ou parágrafo e clique em **Classificar texto**. Revise os resultados e salve os aprovados. Entradas sem correspondência suficiente ficam pendentes para edição.

O classificador é local, baseado em uma taxonomia inicial de concursos, termos reconhecíveis e reaproveitamento de classificações já registradas. Ele não é um modelo de IA generativa: temas novos ou ambíguos podem exigir preenchimento manual. A classificação não verifica a correção de uma questão ou cria fundamentos legais. A categoria temática fica separada do tipo de registro (erro ou revisão) e dos motivos do erro.

JSON e CSV permanecem opcionais para importar dados estruturados. Para questões e assistente, permanecem as funções manuais já existentes: não usam uma API externa.

## Salvamento de novos registros (v0.4.1)

Somente a descrição é necessária para cadastrar um erro. O clique em Salvar registro executa a classificação novamente, mesmo que a sugestão ainda não tenha terminado. Assuntos desconhecidos ficam como **A classificar**, editáveis depois. A interface abre o caderno sem filtros após salvar. Um erro de gravação é exibido dentro do formulário; os dados digitados ficam preservados. O banco IndexedDB existente continua primário; se falhar, o aplicativo usa o armazenamento local alternativo quando disponível. Não confirma salvamento quando ambos falham.

O teste `node tests/html-save-integration.mjs caminho/do/arquivo.html` executa o JavaScript do HTML distribuído usando adaptadores de formulário e IndexedDB em Node, incluindo uma nova instância recuperando registros. O script específico de navegador permanece disponível separadamente.

## Macetes automáticos

- A descrição ou correção gera uma sugestão diretamente no campo **Macete automático**, sem copiar prompts.
- **Gerar macete** percorre as alternativas disponíveis; os botões de opção permitem escolher uma delas. A alteração manual não é sobrescrita enquanto o estudante digita.
- A importação em lote também preenche macetes; registros antigos podem receber ou trocar o macete pela tela de detalhes.
- O motor local usa regras mnemônicas temáticas, siglas de listas explícitas, a correção fornecida e macetes de descrições idênticas. Se não houver conhecimento suficiente, oferece um lembrete de recuperação, não uma afirmação inventada. A origem e a referência, quando disponível, ficam salvas com o registro.
- Exemplo conferido no CTB, arts. 12, XIV, e 14, IX: **CETRAN/CONTRANDIFE: M de Municípios. CONTRAN: União, Estados e DF.** Consulte sempre a legislação oficial vigente.

## GitHub Pages

1. Crie o repositório público `caderno-erros-inteligente` na conta desejada.
2. Envie o conteúdo deste diretório (não inclua o ZIP dentro do repositório).
3. Em Settings > Pages, selecione GitHub Actions como fonte.
4. Execute o workflow Publish static PWA. Ele roda os testes unitários e publica somente os arquivos de frontend. O SQL e a Edge Function permanecem no código-fonte, não no bundle publicado.
5. Abra a URL informada na página Pages e valide a entrada direta e a persistência local.

Não confirme publicação pelo nome do repositório: aguarde resultado do deploy e abra a página efetiva. URLs relativas permitem hospedagem em subdiretórios.

## Manual do usuário

- **Início:** métricas reais e revisões pendentes. Sem denominador, taxas exibem traço.
- **Caderno:** registro rápido, edição, filtros de matéria/categoria/motivo/status, favoritos, modo cartões/tabela, duplicação, arquivamento e exclusões.
- **Importação:** classificação local de texto livre com prévia editável e aprovação. JSON schema_version 1.0 e CSV continuam disponíveis de forma opcional; duplicatas exatas normalizadas são ignoradas.
- **Revisões:** responda mentalmente ou escreva; revele a correção; marque Errei/Difícil/Bom/Fácil. O passo parte de zero e usa intervalos 1,3,7,15,30,60,90,180 dias. Errei volta ao primeiro passo, Difícil recua um, Bom avança um, Fácil avança dois; passos limitados. Histórico e próxima data são salvos. Trata-se de algoritmo simples, não FSRS.
- **Flashcards:** derivados das perguntas e correções de registros ativos.
- **Questões:** ChatGPT via prompt/importação JSON ou treino local a partir de no mínimo duas correções da mesma disciplina. A tela só mostra gabarito/comentário após confirmação. O treino local não é geração por IA.
- **Concursos, simulados, legislação, disciplinas e plano:** formulários de organização; fontes jurídicas não são verificadas automaticamente.
- **Estatísticas:** indicadores reais, taxas apenas com denominador, domínio estimado por média de avaliações (Errei=0, Difícil=40, Bom=78, Fácil=100) e tentativas (incorreta=0, correta=100). Nenhum índice é garantia de aprovação.
- **Backup:** JSON versionado, CSV, Markdown, flashcards CSV; impressão/PDF pelo navegador. Restauração aditiva, com validação e ignorando IDs/conteúdo existentes.
- **Offline:** depois de carregada a PWA, o cache estático possibilita reabertura offline. Alterações são salvas no IndexedDB do dispositivo. Faça backups regularmente.
- **Instalação:** em HTTPS, Chrome Android: menu Instalar app / Adicionar à tela inicial; Safari iOS: Compartilhar > Adicionar à Tela de Início, se disponível.

## Testes e limitações

Testes realizados em 28/12/2026:
- `node --test tests/*.test.mjs`: 35/35 aprovados na v0.4.1, incluindo classificação, macetes, alternativas, preservação da correção, fallback seguro, compatibilidade de backup e preservação do modo individual.
- Sintaxe Node de app.mjs/core.mjs/store.mjs: aprovados.
- `tests/rls.sql` executado em transação no projeto novo com duas identidades de teste: INSERT e UPDATE próprios, conflito de versão, leitura/alteração cruzada e falsificação de propriedade bloqueados. A transação foi revertida.
- Advisor de segurança: nenhum WARNING/ERROR retornado. Dois INFO em tabelas privadas sem políticas, intencionalmente inacessíveis aos usuários.
- Edge Function histórica da v0.1: publicada e ACTIVE; não é utilizada na v0.2, que usa ChatGPT manual.
- Script E2E `tests/browser_test.py` criado; ambiente de execução não contém binário funcional de Chromium. Resultado pendente, não aprovado.
- Instalação PWA e ciclo offline ainda precisam de validação em dispositivos reais. Login e recuperação de senha foram removidos no modo individual.

Limitações relevantes: não se trata da entrega 2.0 integral. Em particular: a modelagem relacional detalhada e auditoria de versões, associação múltipla entre concursos, geração multimodal/OCR/PDF, anexos binários, notificações push, FSRS, integração Google, análise semântica de reincidência, questões discursivas e demais formatos avançados, exportação XLSX nativa, importação reversível consolidada, metas adaptativas completas, gamificação e testes de acessibilidade integrais são pendentes. Sincronização de múltiplas abas e atomicidade entre revisão e ajuste de registro requerem testes adicionais. A classificação de descrições funciona localmente; funções de geração avançada do ChatGPT continuam manuais, não via API.

## Referências técnicas

- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/auth
- https://supabase.com/docs/guides/functions/secrets
- https://console.groq.com/docs/openai
- https://console.groq.com/docs/rate-limits
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Changelog

v0.2: modo individual local sem login, preservação do armazenamento, prompts manuais para ChatGPT e importação de questões JSON.

v0.1: fundação cloud, RLS, frontend estático, caderno, revisão, importação, perguntas, organização, exportação, PWA inicial, Edge Function de IA desativada e testes de regras.


v0.3: classificação de descrição no cadastro e em lote, campo categoria temática persistido, filtro de categoria, exportação e testes. Sem alterações no backend.


v0.4: geração local de macetes no cadastro, na importação em lote e nos registros existentes, com alternativas, origem, referência e proteção de edições manuais. Sem alterações no backend.


v0.4.1: corrige bloqueio do cadastro por campos de classificação ainda vazios, gravação por descrição imediata, classificação pendente, mensagem de erro no formulário, confirmação de persistência e armazenamento local alternativo.

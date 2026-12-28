# Caderno de Erros Inteligente — v0.2 (uso individual)

PWA responsiva para aprendizagem por erros, com entrada direta e sem autenticação. A versão 0.2 armazena os dados no IndexedDB de cada navegador/dispositivo; indicações e questões do ChatGPT são importadas explicitamente via JSON. O projeto começa com registros reais vazios; dados de exemplo podem ser importados voluntariamente. A aplicação não depende de chamadas de IA para cadastro, pesquisa, revisão, exportação ou indicadores.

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

## ChatGPT sem API

Acesse Importação inteligente, cole o texto e copie o prompt. Envie o prompt ao ChatGPT nesta conversa e cole o JSON retornado. Valide e aprove os registros antes de salvar. Para questões, use Copiar prompt para ChatGPT e Validar e importar questões. As opções de macetes e assistente copiam prompts com conteúdo selecionado; cole e confira a resposta manualmente.

## GitHub Pages

1. Crie o repositório público `caderno-erros-inteligente` na conta desejada.
2. Envie o conteúdo deste diretório (não inclua o ZIP dentro do repositório).
3. Em Settings > Pages, selecione GitHub Actions como fonte.
4. Execute o workflow Publish static PWA. Ele roda os testes unitários e publica somente os arquivos de frontend. O SQL e a Edge Function permanecem no código-fonte, não no bundle publicado.
5. Abra a URL informada na página Pages e valide a entrada direta e a persistência local.

Não confirme publicação pelo nome do repositório: aguarde resultado do deploy e abra a página efetiva. URLs relativas permitem hospedagem em subdiretórios.

## Manual do usuário

- **Início:** métricas reais e revisões pendentes. Sem denominador, taxas exibem traço.
- **Caderno:** registro rápido, edição, filtros de disciplina/motivo/status, favoritos, modo cartões/tabela, duplicação, arquivamento e exclusões.
- **Importação:** JSON schema_version 1.0, CSV com cabeçalhos do formulário, texto via IA quando ativada. Prévia editável; duplicatas exatas normalizadas ignoradas. Use o prompt externo quando a cota acabar.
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
- `node --test tests/*.test.mjs`: 15/15 aprovados na v0.2 (incluindo preservação de dados na migração e ausência de autenticação).
- Sintaxe Node de app.mjs/core.mjs/store.mjs: aprovados.
- `tests/rls.sql` executado em transação no projeto novo com duas identidades de teste: INSERT e UPDATE próprios, conflito de versão, leitura/alteração cruzada e falsificação de propriedade bloqueados. A transação foi revertida.
- Advisor de segurança: nenhum WARNING/ERROR retornado. Dois INFO em tabelas privadas sem políticas, intencionalmente inacessíveis aos usuários.
- Edge Function histórica da v0.1: publicada e ACTIVE; não é utilizada na v0.2, que usa ChatGPT manual.
- Script E2E `tests/browser_test.py` criado; ambiente de execução não contém binário funcional de Chromium. Resultado pendente, não aprovado.
- Instalação PWA e ciclo offline ainda precisam de validação em dispositivos reais. Login e recuperação de senha foram removidos no modo individual.

Limitações relevantes: não se trata da entrega 2.0 integral. Em particular: a modelagem relacional detalhada e auditoria de versões, associação múltipla entre concursos, geração multimodal/OCR/PDF, anexos binários, notificações push, FSRS, integração Google, análise semântica de reincidência, questões discursivas e demais formatos avançados, exportação XLSX nativa, importação reversível consolidada, metas adaptativas completas, gamificação e testes de acessibilidade integrais são pendentes. Sincronização de múltiplas abas e atomicidade entre revisão e ajuste de registro requerem testes adicionais. A IA é utilizada manualmente pelo ChatGPT, não via API.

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

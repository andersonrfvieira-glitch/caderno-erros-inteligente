# Caderno de Erros Inteligente — entrega inicial v0.1

PWA responsiva para aprendizagem por erros. O projeto começa com registros reais vazios; dados de exemplo podem ser importados voluntariamente. A aplicação não depende de chamadas de IA para cadastro, pesquisa, revisão, exportação ou indicadores.

## Executar localmente

Requisitos: navegador moderno e Python 3 (servidor de desenvolvimento; não necessário em hospedagem estática).

```bash
python -m http.server 8765
```

Abra http://localhost:8765. O arquivo HTML avulso entregue separadamente é uma alternativa local de experimentação, não substitui a PWA publicada.

## Arquitetura e decisões

```
Navegador / PWA
  |-- módulos ES nativos (HTML/CSS/JavaScript)
  |-- IndexedDB, por conta; cache estático via service worker
  |
  +-- Supabase Auth (e-mail/senha e recuperação)
  +-- Supabase REST: study_items / sync_study_item
        |-- RLS por auth.uid()
        |-- controle de versão e tombstones
  +-- Edge Function ai
        |-- valida JWT junto ao Auth
        |-- cotas atômicas no banco via RPC restrita
        +-- provedor configurável (Groq, OpenAI, OpenRouter, Gemini)
```

Foi escolhida uma frontend estática sem bibliotecas externas, reduzindo dependências e facilitando hospedagem em GitHub Pages e operação offline. Em vez do modelo relacional completo sugerido no prompt, a entrega inicial usa entidades tipadas em JSONB, com UUID, usuário, tipo, versão e data. Isso facilita sincronização incremental e privacidade; a normalização de vínculos e auditoria é etapa posterior. Não há chave privada no frontend. O arquivo config.mjs inclui somente URL e chave publicável do projeto.

## Banco provisionado

Projeto: `caderno-erros-inteligente` (organização autorizada; região São Paulo).
Referência: `hddgxyjcwffojbsvqorn`.
O custo retornado para criação foi US$ 0/mês. Não foi ativada cobrança. Limites e disponibilidade podem variar.

- Migration: `supabase/migrations/20261228171000_foundation.sql`.
- `study_items`: registros de erro, disciplina, concurso, revisão, questões, tentativas, sessões, simulados, legislação, planos, configurações, lotes e flashcards.
- `sync_study_item`: operação atômica de inserir ou atualizar com versão esperada. Retorno vazio indica conflito. O cliente não considera sucesso antes de receber confirmação.
- `cei_private.ai_usage` / `global_usage`: controle diário por usuário e global, intervalo mínimo de oito segundos por usuário; sem acesso de usuários.
- `reserve_ai_usage`: RPC disponível somente para service_role. Limita a 20 chamadas por dia por usuário e 200 no projeto, contando inclusive tentativas com falha.

O RLS permite somente SELECT, INSERT e UPDATE do próprio usuário (a exclusão do caderno é tombstone; exclusão de conta remove todos os dados via FK). A função de IA autentica cada chamada via Auth Get User antes de qualquer ação; a configuração verify_jwt=false é intencional para aceitar chaves modernas, não representa acesso público aos dados.

## Configurar autenticação e IA

No painel Supabase, Authentication > URL Configuration, configure a Site URL para o endereço publicado e adicione o endereço permitido de redirecionamento. Confirme a configuração de recuperação e confirmação de e-mail; caso necessário configure SMTP. Login Google não foi ativado nesta versão.

IA está **desativada por padrão** para evitar consumo e cobrança. Não compartilhe uma chave privada em conversa nem a coloque em config.mjs, no GitHub ou no navegador. No projeto Supabase, Edge Functions > Secrets, informe:

- AI_PROVIDER: groq, gemini, openrouter ou openai.
- AI_MODEL: identificador exato de um modelo atualmente disponível e com cota adequada no provedor selecionado.
- AI_API_KEY: chave criada no provedor autorizado.
- AI_ENABLED: true somente após conferir a gratuidade e desativar qualquer recarga/cobrança automática no provedor.

A Edge Function ai já foi implantada; alterações podem ser implantadas com o CLI Supabase, respeitando autenticação própria. Ollama exige backend local acessível com configuração própria e não está habilitado. Os provedores variam em suporte a JSON; o aplicativo valida resultados e mantém registros quando a geração falha.

## GitHub Pages

1. Crie o repositório público `caderno-erros-inteligente` na conta desejada.
2. Envie o conteúdo deste diretório (não inclua o ZIP dentro do repositório).
3. Em Settings > Pages, selecione GitHub Actions como fonte.
4. Execute o workflow Publish static PWA. Ele roda os testes unitários e publica somente os arquivos de frontend. O SQL e a Edge Function permanecem no código-fonte, não no bundle publicado.
5. Abra a URL informada na página Pages; valide a criação de conta, confirmação e sincronização no navegador antes de usar dados importantes.
6. Ajuste a URL de autenticação do Supabase (seção anterior).

Não confirme publicação pelo nome do repositório: aguarde resultado do deploy e abra a página efetiva. URLs relativas permitem hospedagem em subdiretórios.

## Manual do usuário

- **Início:** métricas reais e revisões pendentes. Sem denominador, taxas exibem traço.
- **Caderno:** registro rápido, edição, filtros de disciplina/motivo/status, favoritos, modo cartões/tabela, duplicação, arquivamento e exclusões.
- **Importação:** JSON schema_version 1.0, CSV com cabeçalhos do formulário, texto via IA quando ativada. Prévia editável; duplicatas exatas normalizadas ignoradas. Use o prompt externo quando a cota acabar.
- **Revisões:** responda mentalmente ou escreva; revele a correção; marque Errei/Difícil/Bom/Fácil. O passo parte de zero e usa intervalos 1,3,7,15,30,60,90,180 dias. Errei volta ao primeiro passo, Difícil recua um, Bom avança um, Fácil avança dois; passos limitados. Histórico e próxima data são salvos. Trata-se de algoritmo simples, não FSRS.
- **Flashcards:** derivados das perguntas e correções de registros ativos.
- **Questões:** IA configurada ou treino local a partir de no mínimo duas correções da mesma disciplina. A tela só mostra gabarito/comentário após confirmação. O treino local não é geração por IA.
- **Concursos, simulados, legislação, disciplinas e plano:** formulários de organização; fontes jurídicas não são verificadas automaticamente.
- **Estatísticas:** indicadores reais, taxas apenas com denominador, domínio estimado por média de avaliações (Errei=0, Difícil=40, Bom=78, Fácil=100) e tentativas (incorreta=0, correta=100). Nenhum índice é garantia de aprovação.
- **Backup:** JSON versionado, CSV, Markdown, flashcards CSV; impressão/PDF pelo navegador. Restauração aditiva, com validação e ignorando IDs/conteúdo existentes.
- **Offline:** depois de carregada a PWA, o cache estático possibilita reabertura offline. Alterações são salvas no IndexedDB e marcadas como pendentes na conta autenticada. Ao reconectar, sincronize; em conflito escolha manter local ou nuvem. O cache da conta é removido no logout, de modo que backup prévio é necessário se há pendências. O modo convidado não se mistura automaticamente à conta.
- **Instalação:** em HTTPS, Chrome Android: menu Instalar app / Adicionar à tela inicial; Safari iOS: Compartilhar > Adicionar à Tela de Início, se disponível.

## Testes e limitações

Testes realizados em 28/12/2026:
- `node --test tests/core.test.mjs`: 11/11 aprovados.
- Sintaxe Node de app.mjs/core.mjs/store.mjs: aprovados.
- `tests/rls.sql` executado em transação no projeto novo com duas identidades de teste: INSERT e UPDATE próprios, conflito de versão, leitura/alteração cruzada e falsificação de propriedade bloqueados. A transação foi revertida.
- Advisor de segurança: nenhum WARNING/ERROR retornado. Dois INFO em tabelas privadas sem políticas, intencionalmente inacessíveis aos usuários.
- Edge Function publicada e ACTIVE; execução de IA real ainda não validada por falta de chave/modelo autorizado.
- Script E2E `tests/browser_test.py` criado; ambiente de execução não contém binário funcional de Chromium. Resultado pendente, não aprovado.
- Login de usuário final, recuperação de senha, teste entre dois dispositivos, instalação PWA e ciclo offline ainda precisam de validação em navegador real.

Limitações relevantes: não se trata da entrega 2.0 integral. Em particular: a modelagem relacional detalhada e auditoria de versões, associação múltipla entre concursos, geração multimodal/OCR/PDF, anexos binários, notificações push, FSRS, integração Google, análise semântica de reincidência, questões discursivas e demais formatos avançados, exportação XLSX nativa, importação reversível consolidada, metas adaptativas completas, gamificação e testes de acessibilidade integrais são pendentes. Sincronização de múltiplas abas e atomicidade entre revisão e ajuste de registro requerem testes adicionais. A IA depende da configuração e da cota do provedor.

## Referências técnicas

- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/auth
- https://supabase.com/docs/guides/functions/secrets
- https://console.groq.com/docs/openai
- https://console.groq.com/docs/rate-limits
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Changelog

v0.1: fundação cloud, RLS, frontend estático, caderno, revisão, importação, perguntas, organização, exportação, PWA inicial, Edge Function de IA desativada e testes de regras.

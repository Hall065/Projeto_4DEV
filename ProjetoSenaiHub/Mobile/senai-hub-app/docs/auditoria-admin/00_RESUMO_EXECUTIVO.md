# Resumo executivo — Auditoria administrativa do SENAI HUB Mobile

Data da auditoria: 01/11/2026 (America/Sao_Paulo)  
Escopo: `ProjetoSenaiHub/Mobile/senai-hub-app`  
Fonte: branch `main`, commit `daa3a5d4820c3a9470afbbe40b3f8846dd928457`  
Fase: A — diagnóstico somente; nenhuma correção funcional aplicada

## Conclusão

**Não é recomendável liberar o mobile para produção antes da contenção dos achados críticos.** O aplicativo possui boa amplitude funcional, TypeScript e lint passam, os 10 testes existentes passam e a exportação web fecha quando recebe configuração válida. Entretanto, o Supabase ativo contém políticas que permitem leitura anônima e CRUD irrestrito em tabelas do Grid, além de seis tabelas expostas sem RLS. A Edge Function administrativa implantada também permite que papéis operacionais criem contas de qualquer papel — inclusive administrador — e alterem senhas de outros usuários.

## Achados prioritários

| ID | Severidade | Síntese | Situação |
|---|---:|---|---|
| BUG-001 | Crítica | 5 tabelas Grid têm leitura anônima e CRUD irrestrito para `authenticated` | Confirmado no banco ativo |
| RISK-002 | Crítica | 6 tabelas expostas pelo Data API estão sem RLS | Confirmado pelo Supabase Advisor |
| BUG-003 | Crítica | `create-user-profile` permite elevação de papel e redefinição ampla de senha | Confirmado no código implantado v25 |
| BUG-004 | Alta | Fluxo de recuperação não processa deep link/sessão de recuperação | Confirmado por análise estática |
| RISK-007 | Alta | `npm audit --omit=dev` reporta 57 vulnerabilidades, 2 críticas | Confirmado localmente |
| RISK-008 | Alta | Registro de migrations e Edge Functions diverge do repositório e do schema ativo | Confirmado |
| RISK-010 | Alta | 39 funções com `search_path` mutável e 11 `SECURITY DEFINER` executáveis por clientes | Confirmado pelo Advisor |

## Resultado da execução

- `npm ci --ignore-scripts`: concluído; 1.013 pacotes instalados.
- `npx tsc --noEmit`: aprovado.
- `npm run lint`: aprovado.
- Testes de papéis SAFE, acesso do chatbot e contexto: 10/10 aprovados.
- `npm run i18n:check`: reprovado; 43 textos fora do catálogo.
- `npx expo-doctor`: 14/18 verificações aprovadas; 4 reprovadas.
- Exportação web sem configuração: reprovada em `supabaseUrl is required`.
- Exportação com URL/chave fictícias em memória: aprovada; 37 rotas estáticas, bundle principal de 6,57 MB.
- Login local no Chrome: renderizado e visualmente legível; console com avisos de APIs obsoletas.
- Fluxos administrativos autenticados: bloqueados por ausência de senha segura disponível nesta execução.

## Decisão solicitada

A Fase A está concluída. A implementação deve começar somente após autorização explícita da Fase B, pela ordem: contenção de RLS, correção da Edge Function administrativa, governança de migrations, autenticação/recuperação, dependências e cobertura automatizada.

Consulte [[02_BUGS_E_DEFEITOS]], [[06_PLANO_DE_EVOLUCAO]] e [[07_PROMPTS_ORDENADOS_IMPLEMENTACAO]].

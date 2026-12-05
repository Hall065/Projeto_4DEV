# Melhorias recomendadas

## P0 — contenção imediata

1. Suspender a confiança nas tabelas Grid afetadas e remover as 25 policies genéricas somente por migration revisada.
2. Fechar ou retirar do Data API as 6 tabelas sem RLS.
3. Restringir `create-user-profile` por matriz chamador→destino e bloquear redefinição de contas superiores.
4. Rotacionar senhas temporárias/defaults já usados e ativar proteção contra senhas vazadas.
5. Revisar logs de Auth, Edge Function e alterações administrativas para indícios de abuso, sem copiar dados pessoais para o repositório.

## P1 — governança e autenticação

1. Reconstruir histórico de migrations: baseline remoto, checksums, tabela de controle e processo único de deploy.
2. Implementar recuperação de senha PKCE/deep link com testes web, Android e iOS.
3. Remover fallback de perfil `admin`, sessão guest administrativa e credenciais default do bundle.
4. Criar auditoria imutável para criação de usuário, troca de papel e redefinição de senha.
5. Fixar `search_path` e revogar `EXECUTE` desnecessário das funções `SECURITY DEFINER`.

## P2 — qualidade de release

1. Alinhar dependências ao Expo SDK 54 e substituir/reavaliar `expo-three`.
2. Triar vulnerabilidades por alcance; atualizar `xlsx`, `zod`, Router e transitivas sem `npm audit fix --force` cego.
3. Restaurar o gate i18n para zero violações.
4. Adicionar testes de RLS com usuários separados e asserts negativos.
5. Executar E2E administrativo em um projeto Supabase de staging com dados sintéticos.

## P3 — integrações e escala

1. Migrar uploads para assinatura autenticada e preset restrito; validar tamanho, MIME, pasta e ownership.
2. Paginar listagens e levar métricas para views/RPCs agregadas.
3. Corrigir métrica SAFE para contar no servidor.
4. Carregar mapas, Three, ApexCharts e XLSX sob demanda; definir orçamento de bundle.
5. Formalizar retenção e consentimento da geolocalização.

## P4 — paridade orientada a tarefas

Priorizar apenas jornadas móveis: aprovar/rejeitar SAFE, abrir/acompanhar chamado, registrar frequência, consultar aluno/turma e ações administrativas emergenciais. Recursos densos — planilhas, gestão global e relatórios complexos — podem permanecer web com deep link claro até haver evidência de necessidade mobile.

## Regras de implementação

- Toda correção de autorização deve ser testada no banco, não apenas na UI.
- Migrations precisam ser idempotentes e ter rollback documentado.
- Nenhuma credencial deve entrar em código, documentação ou screenshot.
- Produção deve permanecer somente leitura até a migration ser revisada e aprovada.

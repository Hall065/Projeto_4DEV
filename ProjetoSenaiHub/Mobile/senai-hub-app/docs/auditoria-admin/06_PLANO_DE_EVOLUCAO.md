# Plano de evolução

## Sequência obrigatória

```text
Conter exposição
  -> corrigir privilégio administrativo
    -> reconciliar migrations
      -> estabilizar Auth/build
        -> ampliar testes
          -> otimizar e completar jornadas
```

## Etapa 0 — preservar evidência e preparar staging

- Esforço: baixo.
- Dependências: autorização da Fase B e projeto Supabase de staging.
- Ações: snapshot lógico/metadata, export de policies/funções/grants, dados sintéticos e contas por papel.
- Critério: staging reproduz schema e policies sem dados pessoais; testes não escrevem em produção.
- Rollback: não aplicável; etapa somente de preparação.

## Etapa 1 — contenção de RLS

- Esforço: alto; risco alto.
- Ações: remover policies `*_anon`/`*_authenticated` genéricas, decidir destino das seis tabelas sem RLS e revisar grants do Data API.
- Testes: matriz anon, aluno, professor, secretaria, AQV, Grid funcionário, Grid chefe e admin; cada assert inclui permissões positivas e negativas.
- Critério: anon não lê dados internos; cada papel só opera seu escopo; Advisor sem `rls_disabled_in_public`.
- Rollback: migration inversa documentada, executável apenas se houver indisponibilidade e após avaliação de segurança.

## Etapa 2 — administração de identidade

- Esforço: médio/alto.
- Ações: allowlist chamador→papel destino, proibir elevação/equivalência indevida, restringir reset de senha, exigir senha temporária aleatória/expiração, registrar auditoria.
- Testes: secretaria não cria admin/não redefine admin; Grid chefe só gerencia manutenção; admin autorizado continua operando.
- Critério: nenhum papel operacional pode criar ou tomar conta de maior privilégio.

## Etapa 3 — governança do banco

- Esforço: alto.
- Ações: gerar baseline do estado real, reconciliar `00004–00012`, checksums, pipeline único e inventário de Edge Functions.
- Critério: ambiente vazio sobe até o mesmo schema; produção relata todas as migrations; deploy é repetível e revisável.

## Etapa 4 — Auth e configuração

- Esforço: médio.
- Ações: implementar PKCE/deep link, listener de Auth, bootstrap de config, remover fallbacks administrativos, ativar proteção de senha vazada.
- Critério: login, logout, refresh, restart e recuperação passam em web/Android/iOS; build sem `.env` falha com mensagem controlada no CI, não em runtime obscuro.

## Etapa 5 — dependências e release gates

- Esforço: médio/alto.
- Ações: alinhar SDK 54, substituir/encapsular `expo-three`, triagem dos advisories, zerar i18n e manter TypeScript/lint/testes verdes.
- Critério: Expo Doctor aprovado ou exceções documentadas; nenhum advisory crítico alcançável; export web e build nativo passam.

## Etapa 6 — testes e observabilidade

- Esforço: alto.
- Ações: testes de services/componentes, RLS/RPC, Edge Functions e E2E; logs estruturados sem PII; alertas de autorização negada/anomalias.
- Critério: cobertura das jornadas administrativas e evidência automática por release.

## Etapa 7 — Cloudinary, escala e UX

- Esforço: médio.
- Ações: upload assinado, paginação, métricas server-side, lazy loading, orçamento de bundle, acessibilidade e paridade móvel priorizada.
- Critério: upload validado por ownership; SAFE conta toda a base; listas grandes permanecem responsivas; jornadas críticas passam em aparelho físico.

## Riscos de execução

- Ativar RLS sem policies pode causar indisponibilidade; por isso a correção deve ser testada como conjunto.
- Reconciliar migrations aplicadas manualmente pode duplicar objetos; usar preconditions e checksums.
- Atualizações de Expo/Three podem exigir mudanças nativas; trabalhar em branch e build de staging.
- Alterar autenticação pode invalidar sessões; preparar comunicação e estratégia de reentrada.

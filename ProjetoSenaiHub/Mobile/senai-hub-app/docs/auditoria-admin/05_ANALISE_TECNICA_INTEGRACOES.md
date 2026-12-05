# Análise técnica de integrações

## Supabase

Projeto lido: `Senai Hub`, região `sa-east-1`, estado `ACTIVE_HEALTHY`, PostgreSQL 17.6. A base contém dados reais (por exemplo, 24 perfis, 111 alunos e registros Grid/chatbot), portanto foi tratada como produção/desconhecida.

### Auth

O cliente persiste sessão, renova token e usa a publishable/anon key. Pontos frágeis: ausência de listener de eventos, recuperação incompleta, mínimo de senha baixo, proteção contra senhas vazadas desativada e defaults de demonstração no código.

### RLS

- Todas as tabelas centrais declaram RLS, exceto seis tabelas expostas listadas em RISK-002.
- Cinco tabelas Grid têm policies permissivas paralelas às policies específicas; políticas permissivas são combinadas por OR, anulando as restrições.
- SAFE usa policies e RPCs específicas por AQV, professor e portaria; é o modelo mais próximo do desejado.
- Há 15 tabelas com RLS ligada mas sem policies, sobretudo legado público. Isso tende a bloquear o cliente, mas demonstra drift.

### Funções e migrations

O registro remoto reconhece somente migrations 00001–00003. Entretanto, tabelas/policies de chatbot e SAFE provam aplicação posterior por fora do histórico. Isso impede reproduzir o ambiente com confiança. O Advisor registra 39 `search_path` mutáveis, 11 `SECURITY DEFINER` executáveis por clientes, 65 FKs sem índice e 211 combinações de policies permissivas.

### Edge Functions

Publicadas: `create-user-profile` v25 e `translate-ui` v7, ambas com verificação JWT. No repositório também existem reset por código, salário, assinatura Cloudinary e notificação, mas não estão publicadas. `notify-email` e reset por código são stubs. A assinatura Cloudinary não autentica o solicitante; não deve ser publicada como está.

## Cloudinary

O mobile usa upload direto unsigned e grava metadados em `hub.arquivos`. Isso elimina segredo no cliente, mas torna as restrições do preset a principal barreira contra abuso. Não foram verificados nome do preset, quotas, allowed formats, tamanho máximo, folder ou moderação, pois não havia acesso seguro automatizável ao painel nesta execução. Nenhum upload real foi feito.

Recomendação: Edge Function autenticada com autorização por tipo de recurso, assinatura curta, folder derivado do usuário, limites de MIME/tamanho e limpeza transacional se o insert no Supabase falhar.

## Chatbot

O cliente usa `EXPO_PUBLIC_CHATBOT_API_URL` com fallback para `http://localhost:8000`, envia JWT e contexto. A API é externa ao app. Histórico e acompanhamento de planos existem no schema `hub`. Sem URL configurada, a UI abre, mas não responde. A cobertura atual testa concorrência/contexto, não a API real nem RLS.

## Azure Translator

A tradução usa Edge Function autenticada `translate-ui`; a chave privada fica em secrets remotos. É um desenho adequado. Deve-se adicionar limite de tamanho/rate limit e telemetria sem conteúdo sensível.

## Geolocalização

O app solicita localização em background e grava posições de alunos. Há coordenadas e raio fallback. Faltam no repositório política de consentimento, retenção, expurgo e evidência de finalidade. A validação precisa ocorrer em aparelhos físicos e com perfis separados.

## Dependências e build

Node 24.14 e npm 11.19 foram usados. Expo CLI 54.0.24, pacote Expo 54.0.34 e React Native 0.81.5. O Doctor pede versões mais novas dentro do SDK 54 e encontra duplicatas trazidas por `expo-three`. A exportação fecha com configuração válida, mas gera bundle grande e avisos de resolução do pacote `three`.

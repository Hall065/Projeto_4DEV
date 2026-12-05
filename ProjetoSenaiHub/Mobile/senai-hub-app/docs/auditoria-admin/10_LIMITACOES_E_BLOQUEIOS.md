# Limitações e bloqueios

## Credenciais e ambiente

- O prompt informa o e-mail administrativo, mas determina uso de senha apenas se fornecida separadamente por mecanismo seguro. Nenhuma senha segura estava disponível.
- Não houve tentativa de adivinhação, reset, criação de conta ou uso dos defaults embutidos no código.
- O Supabase contém dados reais e foi tratado como produção/desconhecido; todas as consultas foram de leitura.

## Testes não executados

- Login/logout real, refresh, revogação, restart e troca de perfil.
- CRUD administrativo, rollback e upload.
- E-mail de recuperação e alteração de senha.
- Permissões reais com contas separadas por papel.
- Android/iOS, localização em background e aparelho físico.
- Leitor de tela, teclado completo, tablet e modo escuro autenticado.

## Integrações

- Cloudinary: o painel estava aberto, mas não foi usado para upload ou alteração; as restrições do preset não foram confirmadas. A análise foi estática.
- Milanote: a aba autenticada existia, porém a automação não conseguiu assumi-la de forma estável. Nenhuma informação do quadro foi usada como fato confirmado.
- Supabase Logs: foram obtidas contagens de fontes nas últimas 24 horas, mas não conteúdo bruto, para evitar dados pessoais.

## Build local

- O clone auditado não possuía `.env`; por isso o primeiro export reproduziu crash de configuração.
- Um segundo export usou apenas URL/chave fictícias em variáveis do processo. Isso valida o bundle, não conectividade.
- A aplicação em `localhost:8081` estava sendo executada por outra sessão/local de trabalho do usuário; foi usada somente para observar o login e console, sem ler o `.env` aberto no editor.

## Confiança dos resultados

- Alta: policies/grants observados no catálogo, código da Edge Function implantada, Advisor, inventário remoto, comandos locais e comparação de rotas.
- Média: consequências de fluxos de recuperação, Cloudinary e escala, inferidas de código sem E2E.
- Baixa/pendente: comportamento autenticado, UX completa, aparelho físico, configuração Milanote e restrições do preset Cloudinary.

## Próximo passo permitido

Esperar autorização explícita para a Fase B. Nenhuma correção, migration, deploy, commit ou push do repositório de código foi realizado nesta fase.

# Redesign da tela de perfil do usuário

Data: 2026-11-03

## Objetivo

Elevar a tela global de perfil para uma experiência mais profissional, agradável e fácil de escanear, preservando a identidade visual do SENAI HUB e todas as funcionalidades existentes.

## Referências aplicadas

- Material Design 3: listas curtas, consistentes e segmentadas; hierarquia com níveis de superfície; ações prioritárias bem diferenciadas.
- Apple Human Interface Guidelines: configurações agrupadas logicamente, textos sucintos, controles fáceis de localizar e informações importantes no início da leitura.

## Solução

- Novo cabeçalho com identidade da conta e navegação compacta.
- Hero de perfil em azul-marinho com acento vermelho, status verificado, foto editável, papel e quantidade de acessos.
- Preferências transformadas em atalhos diretos de aparência e idioma.
- Dados pessoais apresentados em lista profissional com ícones e hierarquia tipográfica.
- Segurança, perfil de acesso, versão e aplicações consolidados em uma seção única.
- Encerramento de sessão separado visualmente como ação sensível.
- Layout responsivo, suporte a modo claro/escuro, safe area e acessibilidade semântica.

## Arquivos

- `app/perfil.tsx`
- `src/hooks/useI18n.ts`
- `tests/profile-design-contract.test.mjs`

## Validação

- TypeScript aprovado.
- Lint aprovado.
- Auditoria i18n estrita aprovada sem textos diretos.
- Suíte automatizada aprovada.
- Renderização autenticada verificada em `http://localhost:8082/perfil`.

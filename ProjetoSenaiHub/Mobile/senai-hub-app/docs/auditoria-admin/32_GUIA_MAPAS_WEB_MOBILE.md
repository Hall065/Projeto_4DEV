# Mapas do Grid e do Connect no mobile

Revisão de 05/12/2026. Checkout canônico em `C:\Users\gabri\OneDrive\Desktop\Senai\Projeto_4DEV\ProjetoSenaiHub`. Base Git verificada `350479b`.

## Arquitetura de referência

O web carrega quatro edifícios e a área externa com Three.js. O catálogo `Senai HUB/frontend/public/data/campus-rooms.json` contém 160 ambientes, IDs estáveis como `A-0-11`, andar e posição no espaço dos GLBs. As coordenadas estão em decímetros. O nível 2 representa o andar superior no catálogo atual. Os nomes dos nós do GLB determinam quais malhas pertencem a cada andar.

O Grid web resolve `campus_room_id` em uma posição do catálogo. O Connect web usa a data de `ConnectLessonSchedule` e a sala da aula para criar o marcador. O acesso aos dados no portal passa pelo Laravel. O mobile usa Expo, GLView e Supabase. Os dados do Laravel e do Supabase precisam ser alimentados no ambiente correspondente. Copiar os modelos fornece a mesma geometria e a mesma referência de salas.

## Plano e aplicação

| Etapa | Aplicação no mobile | Critério de aceite |
| --- | --- | --- |
| Modelos e catálogo | Copiar os cinco GLBs e o JSON do web, com comparação byte a byte. Empacotar em assets locais do Expo. | A, B, C, D e área externa carregam. As 160 salas têm IDs únicos e coordenadas finitas. |
| Renderização | Manter GLView e carregar o catálogo local. Marcar andares com o helper portado do web. Separar os gestos do canvas dos botões. | Alternar edifícios e andares, usar zoom, rotação, deslocamento com dois dedos e tela cheia. |
| Grid | Seletor por bloco e busca de ambiente em chamados e tarefas. Resolver a sala para o pin e herdar a localização do chamado quando necessário. | Salvar uma sala e reencontrar o registro na posição e andar corretos. Registros legados continuam visíveis por bloco quando o nome da sala é ambíguo. |
| Connect | Consultar `connect.lesson_schedules` por data e turmas disponíveis ao usuário. Excluir aulas canceladas. Administrador pode vincular sala a uma aula existente. | Mudar a data altera a lista e os pins. Selecionar aula focaliza sua sala. Nova tentativa de edição detecta atualização concorrente. |
| Banco | Duas colunas `campus_room_id` em padrões semanais e aulas, com trigger de herança para novas aulas. | Aula gerada a partir de padrão recebe a sala. Sala explícita da aula prevalece. |
| Verificação | Testes de catálogo, modelos, marcadores, calendário, SQL e interface com dados sintéticos. | Evidências descritas abaixo e validação Android física registrada separadamente. |

## Arquivos e contratos

- Modelos em `assets/models/campus/{BlocoA,BlocoB,BlocoC,BlocoD,Externo}.glb` e catálogo em `assets/data/campus-rooms.json`.
- Componentes em `src/components/maps/CampusMap3D.tsx` e `CampusRoomPicker.tsx`. O componente compartilhado `CrudModal` aceita o tipo `campus-room`.
- Resolução e andares em `src/utils/{campusRoomsCatalog,campusFloorLevels,campusTicketMarkers}.ts`.
- O Grid mantém os UUIDs de salas legadas quando o usuário não muda a localização. Ao escolher um ambiente do catálogo, o ID estável é guardado em `sala_texto` e o bloco em `bloco_texto`, campos existentes no Supabase. Os UUIDs legados de sala/bloco são limpos para evitar vínculos contraditórios. Todos os payloads de compatibilidade preservam a localização escolhida. A UI apresenta o rótulo humano e o mapa resolve o ID estável. Uma tarefa sem sala própria herda a do chamado. Esse contrato permite usar o catálogo sem uma alteração remota nas tabelas Grid.
- O serviço `src/services/campus-map.service.ts` lê o calendário com data, ordem estável e paginação de 200 linhas. Atualização da sala exige correspondência de `updated_at`.
- `app/connect/localizacao.tsx` mantém os pontos geográficos disponíveis e acrescenta as aulas do dia. Coordenadas GPS continuam aproximadas no modelo. Elas não determinam sala ou andar.
- O mapa Grid mantém busca, filtros, seleção e navegação para chamados/tarefas. A lista textual continua utilizável se a renderização falhar.

## Banco e autorização

A migration local `supabase/migrations/20261205161734_campus_rooms_mobile.sql` foi criada pela CLI e validada em PostgreSQL isolado em memória. O usuário autorizou explicitamente a aplicação no Supabase principal durante esta execução. A ferramenta registrou a versão remota `20261205162411`. A leitura posterior confirmou as duas colunas e o trigger `inherit_campus_room`, com função `SECURITY INVOKER`.

As salas já salvas em aulas anteriores continuam sem associação até o responsável escolher o ambiente. A herança atua na inserção de novas aulas. Editar uma sala de padrão semanal exige a UI ou serviço de agenda que grava aquele padrão. O mapa permite ajustar a sala da aula individual.

**Risco encontrado na inspeção remota** — `connect.class_weekly_patterns` e `connect.lesson_schedules` estão com RLS desativado e possuem grants de escrita para `anon`. As permissões observadas antes e depois desta migration são equivalentes. É necessário corrigir a proteção do calendário com autorização específica e testar os papéis antes do uso com dados reais. O filtro de turmas da interface melhora o recorte, mas a autorização dos registros precisa ser garantida no banco.

## Como repetir os testes

No diretório do app, executar em PowerShell.

```powershell
npm run typecheck
node --test tests/campus-map.test.mjs
npm test
npm run i18n:check
npm run supabase:verify
```

Para a interface, produzir um export sintético com endereços de teste e executar o teste que intercepta todas as requisições externas.

```powershell
$env:EXPO_NO_DOTENV = '1'
$env:EXPO_PUBLIC_SUPABASE_URL = 'https://senaihub-map-test.invalid'
$env:EXPO_PUBLIC_SUPABASE_ANON_KEY = 'sb_publishable_map_fixture'
$env:EXPO_PUBLIC_CHATBOT_API_URL = 'https://senaihub-nexus-test.invalid'
$mapOutput = Join-Path $env:TEMP 'senaihub-map-qa-export'
node node_modules/expo/bin/cli export --platform web --output-dir $mapOutput --max-workers 1
# Utiliza Playwright já instalado no frontend web.
$env:SENAI_QA_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
node tests/campus-map-web.cjs $mapOutput
```

O script usa autenticação fictícia. O teste da interface não confirma RLS remota. O teste SQL isolado verifica herança, override de sala, aplicação repetida e acesso ao padrão conforme as políticas simuladas.

O teste da migration pode ser repetido com o PostgreSQL em memória. A dependência de teste fica no diretório temporário.

```powershell
$mapTestDependencies = Join-Path $env:TEMP 'senaihub-campus-sql-qa'
npm install --prefix $mapTestDependencies --ignore-scripts --no-audit --no-fund @electric-sql/pglite
node tests/campus-map-migration.cjs (Join-Path $mapTestDependencies 'node_modules/@electric-sql/pglite')
```

## Evidências e pendências

- Cinco testes de mapa e catálogo aprovados. Os GLBs também foram interpretados pelo GLTFLoader nos testes.
- Suíte mobile com 76 testes aprovados na revisão final. TypeScript, lint dos arquivos alterados, i18n, manifesto Supabase e verificação de segredos do cliente aprovados.
- Migration aplicada e metadados remotos conferidos após autorização.
- Três jornadas de interface aprovadas em Chrome com WebGL por software e API simulada, a 390 e 320 px. Carregaram os cinco modelos, a seleção de andar e sala, o zoom, a restauração da vista geral, a tela cheia e a troca de sala da aula por data. A revisão visual corrigiu uma legenda sobreposta ao seletor de andar e o enquadramento do campus em tela estreita.
- Expo Web exportou 37 páginas. Entrada de 5.803.470 bytes e total de 6.741.008 bytes de JavaScript, dentro dos limites existentes de 6 MiB e 10 MiB.
- Expo Android gerou bundle Hermes e incluiu os cinco modelos nos assets. ADB sem aparelhos conectados durante a execução. O empacotamento não valida a renderização nativa no aparelho.
- A Data API respondeu HTTP 200 às consultas de `campus_room_id` com `limit=0` nas duas tabelas, confirmando o reconhecimento das colunas sem retornar registros.
- Testar GLView, multitoque, retomada do app e leitor de tela em Android físico. A instalação do APK continua adiada por decisão anterior do usuário.

## Atualização futura do mapa

1. Regenerar o catálogo no web pelo script `frontend/scripts/generate-campus-rooms.mjs` a partir das fontes do mapa.
2. Copiar os cinco GLBs e o JSON gerado para os assets do mobile.
3. Rodar o teste de equivalência e conferir IDs removidos ou alterados antes de atualizar registros.
4. Repetir as jornadas de Grid e Connect e exportar novamente. Os GLBs fazem parte do aplicativo distribuído.

Referências oficiais para manutenção do renderizador e dos dados.

- [Documentação Expo GL](https://docs.expo.dev/versions/v54.0.0/sdk/gl-view/)
- [Consultas com Supabase](https://supabase.com/docs/reference/javascript/select)
- [PGlite para validação PostgreSQL isolada](https://pglite.dev/docs/)

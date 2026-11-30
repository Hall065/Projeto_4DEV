---
name: Mapa salas Grid Connect
overview: Trocar os GLBs do campus, publicar um catálogo estável de salas a partir do mapa novo, e amarrar Grid (chamados/tarefas → marcadores na sala) e Connect (aulas por dia/sala → marcadores na grade do aluno/professor).
status: implemented-2026-11-30
created: 2026-11-30
estimate: 7-10h continuous (Fases 0-2 ~4-5h; Fase 3 ~2.5-3.5h)
todos:
  - id: swap-glbs
    content: Trocar GLBs A–D + Externo no public/models/campus e atualizar campusBlocks/assets
    status: completed
  - id: campus-rooms-catalog
    content: Gerar campus-rooms.json/helpers a partir de salas-geo.json (id estável + centróide dm)
    status: completed
  - id: grid-room-picker-markers
    content: CampusRoomPicker no Grid + campus_room_id + pins com position da sala
    status: completed
  - id: connect-lesson-rooms-map
    content: campus_room_id em patterns/lessons + mapa Connect filtrado por dia/grade
    status: completed
---

# Plano: mapa novo + salas no Grid e Connect

> **Para o agente no SENAI:** leia também [`HANDOFF_SENAI_IMPLEMENTAR_MAPA.md`](./HANDOFF_SENAI_IMPLEMENTAR_MAPA.md) e implemente **este plano completo** (Fases 0→3), sem pedir confirmação de escopo — o usuário já aprovou.

Sim, dá para implementar. O site **já tem** metade do caminho: tickets/tarefas com `block`/`room` (texto livre), pins 3D por bloco (`buildBlockPinMarkers` aceita `position` opcional), e Connect com `connect_lesson_schedules` / padrões semanais — **sem campo de sala**.

## Situação atual (âncoras)

- Modelos no site: `ProjetoSenaiHub/Senai HUB/frontend/src/constants/campusBlocks.ts` só A–D; sem `Externo.glb` no viewer (arquivo existe em `saida/blender/glb/`).
- Catálogo geométrico: `dados/salas-geo.json` (~143 salas com `codigo`/`nome`/`tipo`/loops). Objetos GLB novos: `"A0 — Cantina"` + extras `{bloco,nivel,nome,tipo,...}`.
- Backend já tem esboço em `Senai HUB/backend/config/hub.php` (`campus_blocks` / `campus_rooms`) usado por `ConnectCampusMapService` — hoje incompleto/mock; **substituir** pelo catálogo gerado de `salas-geo`.
- Grid: `room`/`block` string em tickets/tasks; Control tem select A–D; `GridTicketsPage.tsx` **omite D** no select/filtro; Tasks usam texto livre no bloco.
- Pins: `campusTicketMarkers.ts` — `room` só label; `buildBlockPinMarkers` jitter no teto do bloco (`position` genérico existe, tipo do marker ainda não).
- Connect: calendário/padrões sem sala; `LocationPage.tsx` já embute o mapa, mas pessoas vêm de mock (`MOCK_ROOMS` / hash) via `GET /connect/campus-people`.

```mermaid
flowchart LR
  subgraph catalog [CatalogoSalas]
    salasGeo[salas-geo.json]
    roomsJson[campus-rooms.json]
    salasGeo --> roomsJson
  end
  subgraph gridFlow [Grid]
    ticketForm[Form bloco e sala]
    ticketDB[grid_tickets campus_room_id]
    ticketForm --> ticketDB
    ticketDB --> markers[Pins 3D na sala]
  end
  subgraph connectFlow [Connect]
    pattern[weekly_patterns sala]
    lesson[lesson_schedules sala]
    pattern --> lesson
    lesson --> lessonMarkers[Pins aula do dia]
  end
  roomsJson --> ticketForm
  roomsJson --> pattern
  roomsJson --> markers
  roomsJson --> lessonMarkers
  newGlb[GLBs BlocoA-D + Externo] --> viewer[CampusMap3DViewer]
```

## Decisões fixadas neste plano

- **IDs de sala estáveis:** `A-0-11` = `{bloco}-{nivel}-{codigo}` (evita colisão de nomes iguais). Label: `11 — Sala Apoio`. Campo extra `glbObjectName`: `A0 — Sala Apoio` (para raycast futuro).
- **Coordenadas:** centróide do maior loop em `salas-geo` (m) × **10** → dm do viewer; Y = `piso_m * 10` + folga do pin.
- **Fonte única:** script gera JSON do frontend **e** regenera `hub.campus_rooms` / centros de `hub.campus_blocks` no Laravel (substitui o mock 101/102).
- **Grid:** `CampusRoomPicker` (bloco A–D + sala); `campus_room_id` + espelho `block`/`room`; corrigir selects que omitem D.
- **Connect:** `campus_room_id` no padrão semanal (copia ao gerar aulas) + override na aula; camada de pins de aula em `/connect/localizacao` com data (hoje) usando o calendário já escopado.
- **Ordem:** Fase 0–2 (GLB + catálogo + Grid) → Fase 3 (Connect).

## Fase 0 — Modelos 3D no site

- Copiar `BlocoA..D.glb` + `Externo.glb` de `saida/blender/glb/` → `Senai HUB/frontend/public/models/campus/`.
- Carregar Externo em `campusBlocks`/`campusMapAssets` como camada de contexto (não aparece no picker de chamado).
- Smoke `/grid/mapa`; checar offsets de simulação no D.

## Fase 1 — Catálogo `campus-rooms`

- Script Node lendo `dados/salas-geo.json` → gera:
  - `Senai HUB/frontend/public/data/campus-rooms.json` + helpers/tipos FE
  - atualização de `hub.campus_rooms` (e posições de bloco) em `backend/config/hub.php` ou include PHP gerado
- Campos: `id`, `blockId`, `level`, `code`, `name`, `type`, `label`, `glbObjectName`, `position`.
- Backend valida `campus_room_id` contra esse catálogo (lista em config).

## Fase 2 — Grid: formulário + marcador na sala

- `CampusRoomPicker` em Control, Tickets (incluir **D**), Tasks.
- Migration `campus_room_id` em `grid_tickets` / `grid_tasks`; seeders com IDs reais.
- `CampusTicketMarker.position` via catálogo; fallback bbox do bloco.
- Fluxo: bloco → sala → chamado → pin colorido na sala no `/grid/mapa`.

## Fase 3 — Connect: aula ↔ sala ↔ mapa do dia

- Migration `campus_room_id` em `connect_class_weekly_patterns` + `connect_lesson_schedules`; `ConnectScheduleService` copia do padrão.
- UI padrão/calendário com `CampusRoomPicker`; resources do calendar devolvem sala formatada.
- Em `LocationPage.tsx`: filtro de data + pins de aulas do dia (além/em vez do mock de pessoas quando houver sala real); resolver posição via `hub.campus_rooms` regenerado.

## Fora de escopo agora

- Clique na malha 3D da sala para selecionar (catálogo + select basta na v1).
- Navegação indoor por corredor.
- Troca de texturas/telhado do Blender.

## Ordem de validação com o usuário

1. GLBs novos no site (visual).
2. Abrir chamado com sala real → pin na sala no `/grid/mapa`.
3. Atribuir sala no padrão/aula → ver pin no Connect no dia certo.

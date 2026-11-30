# Handoff SENAI — implementar mapa + salas (Grid/Connect)

**Data:** 2026-11-30  
**Repo:** `Hall065/Projeto_4DEV` · branch `main`  
**Status:** plano aprovado pelo usuário; **implementação ainda não feita** — só documentação + mapa 3D aprovado (GLBs em `saida/blender/glb/`).

---

## O que o usuário vai pedir no SENAI

Depois do `git pull`, a mensagem típica é:

> Implementa o plano completo em `Arquivos/Map/Novo Projeto Mapa/PLANO_MAPA_SALAS_GRID_CONNECT.md` (Fases 0→3). Não peça confirmação de escopo — já foi aprovado. Valida no browser no final.

---

## Prompt pronto (copiar no Cursor do SENAI)

```
Após o git pull deste repo (Hall065/Projeto_4DEV, main):

1. Abra o workspace em ProjetoSenaiHub (ou Senai HUB + Novo Projeto Mapa).
2. Leia e SIGA na íntegra:
   ProjetoSenaiHub/Arquivos/Map/Novo Projeto Mapa/PLANO_MAPA_SALAS_GRID_CONNECT.md
3. Implemente Fases 0→3 sem reduzir escopo:
   - Trocar GLBs do site pelos de Novo Projeto Mapa/saida/blender/glb (A–D + Externo) e carregar Externo no viewer
   - Gerar catálogo campus-rooms a partir de dados/salas-geo.json (ids A-0-11, centróide ×10 dm) + atualizar hub.campus_rooms
   - Grid: CampusRoomPicker, campus_room_id, pins na sala; corrigir select que omite bloco D
   - Connect: campus_room_id em weekly patterns + lessons; pins de aula por dia em /connect/localizacao
4. Suba backend+frontend se precisar testar; login admin@senaihub.local / password; mapa Grid em /grid/mapa
5. Commit + push no final (se eu pedir) ou deixe pronto para eu revisar

Contexto extra: CONTEXTO.md neste mesmo pasta do mapa. Não regenere Blender a menos que eu peça.
```

---

## Paths no repositório

| O quê | Path |
|--------|------|
| Plano completo | `ProjetoSenaiHub/Arquivos/Map/Novo Projeto Mapa/PLANO_MAPA_SALAS_GRID_CONNECT.md` |
| Este handoff | `ProjetoSenaiHub/Arquivos/Map/Novo Projeto Mapa/HANDOFF_SENAI_IMPLEMENTAR_MAPA.md` |
| Contexto mapa | `ProjetoSenaiHub/Arquivos/Map/Novo Projeto Mapa/CONTEXTO.md` |
| GLBs novos | `ProjetoSenaiHub/Arquivos/Map/Novo Projeto Mapa/saida/blender/glb/*.glb` |
| Geometria salas | `ProjetoSenaiHub/Arquivos/Map/Novo Projeto Mapa/dados/salas-geo.json` |
| Site frontend | `ProjetoSenaiHub/Senai HUB/frontend/` |
| Site backend | `ProjetoSenaiHub/Senai HUB/backend/` |
| GLBs que o site carrega hoje | `ProjetoSenaiHub/Senai HUB/frontend/public/models/campus/` |
| Config salas mock | `ProjetoSenaiHub/Senai HUB/backend/config/hub.php` |

---

## Setup rápido no SENAI (se a máquina estiver limpa)

Requisitos: **Node 18+**, **PHP 8.4+**, **Composer**, PowerShell.

```powershell
cd ProjetoSenaiHub\Senai HUB\backend
copy .env.example .env   # se ainda não existir
composer install
php artisan key:generate
# sqlite: criar database/database.sqlite se .env usar sqlite
php artisan migrate --seed
php artisan serve

# outro terminal
cd ProjetoSenaiHub\Senai HUB\frontend
npm install   # se SSL corporativo falhar: npm config set strict-ssl false
npm run dev
```

- App: http://127.0.0.1:5173  
- API: http://127.0.0.1:8000  
- Admin: `admin@senaihub.local` / `password`  
- Mapa Grid: `/grid/mapa` · Connect mapa: `/connect/localizacao`

Na máquina de casa (2026-11-30) Node/PHP/Composer já foram instalados **user-local** (sem admin). No SENAI pode haver stack diferente — usar o que estiver no PATH.

---

## Já feito em casa (não refazer)

- Renders do campus aprovados; rampa A↔pátio = laje flat; rampa ao lado da escada **removida** (usuário pediu).
- Commit de mapa: `70f3408` (e este commit de handoff/plano).
- Workspace local de casa: `Desktop\SenaiHub_Mapa` (junctions `site` + `mapa`) — **não precisa** existir no SENAI; use o clone do repo.

---

## Critérios de pronto

1. Site carrega GLBs novos + Externo.
2. Criar chamado escolhendo bloco+sala do catálogo → pin na sala no `/grid/mapa`.
3. Padrão/aula Connect com sala → pin no mapa no dia selecionado (escopo aluno/professor).

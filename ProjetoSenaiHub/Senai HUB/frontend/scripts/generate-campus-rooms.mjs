/**
 * Gera catálogo estável de salas a partir de salas-geo.json.
 * Saídas:
 *  - frontend/public/data/campus-rooms.json
 *  - backend/config/campus_rooms.generated.php
 *  - atualiza centros de campus_blocks em hub.php (via campus_blocks.generated.php)
 *
 * ID: {bloco}-{nivel}-{codigo}  (ex.: A-0-11)
 * Coords: centróide do maior loop (m) × 10 → dm; Y = piso_m×10 + PIN_CLEARANCE_DM
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoMap = path.resolve(__dirname, '../../../Arquivos/Map/Novo Projeto Mapa')
const geoPath = path.join(repoMap, 'dados', 'salas-geo.json')
const feOut = path.resolve(__dirname, '../public/data/campus-rooms.json')
const beRoomsOut = path.resolve(__dirname, '../../backend/config/campus_rooms.generated.php')
const beBlocksOut = path.resolve(__dirname, '../../backend/config/campus_blocks.generated.php')

const PIN_CLEARANCE_DM = 18
const METERS_TO_DM = 10

function centroid(pts) {
  let sx = 0
  let sz = 0
  for (const [x, z] of pts) {
    sx += x
    sz += z
  }
  const n = pts.length || 1
  return { x: sx / n, z: sz / n }
}

function largestLoop(loops) {
  if (!Array.isArray(loops) || loops.length === 0) return null
  return loops.reduce((best, loop) => {
    const area = Number(loop.area_m2 ?? 0)
    const bestArea = Number(best?.area_m2 ?? -1)
    return area > bestArea ? loop : best
  }, loops[0])
}

function phpExport(value, indent = 0) {
  const pad = '    '.repeat(indent)
  const padInner = '    '.repeat(indent + 1)
  if (value === null) return 'null'
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '0'
  if (typeof value === 'string') return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    const isList = value.every((_, i) => Object.prototype.hasOwnProperty.call(value, i))
    if (isList && value.every((item) => item !== null && typeof item === 'object' && !Array.isArray(item))) {
      const rows = value.map((item) => `${padInner}${phpExport(item, indent + 1)},`).join('\n')
      return `[\n${rows}\n${pad}]`
    }
    const rows = value.map((item) => `${padInner}${phpExport(item, indent + 1)},`).join('\n')
    return `[\n${rows}\n${pad}]`
  }
  if (typeof value === 'object') {
    const rows = Object.entries(value)
      .map(([k, v]) => `${padInner}'${k}' => ${phpExport(v, indent + 1)},`)
      .join('\n')
    return `[\n${rows}\n${pad}]`
  }
  return 'null'
}

function writePhpArray(filePath, arrayValue, headerComment) {
  const body = `<?php\n\n// ${headerComment}\n// Gerado por frontend/scripts/generate-campus-rooms.mjs — não editar à mão.\n\nreturn ${phpExport(arrayValue)};\n`
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, body, 'utf8')
}

const geo = JSON.parse(fs.readFileSync(geoPath, 'utf8'))
const rooms = []
const blockAccum = {
  A: { sx: 0, sz: 0, n: 0 },
  B: { sx: 0, sz: 0, n: 0 },
  C: { sx: 0, sz: 0, n: 0 },
  D: { sx: 0, sz: 0, n: 0 },
}

for (const page of geo.paginas ?? []) {
  const blockId = String(page.bloco ?? '').toUpperCase()
  if (!['A', 'B', 'C', 'D'].includes(blockId)) continue
  const level = Number(page.nivel ?? 0)
  const pisoM = Number(page.piso_m ?? 0)

  for (const sala of page.salas ?? []) {
    const code = Number(sala.codigo)
    if (!Number.isFinite(code)) continue
    const name = String(sala.nome ?? '').trim() || `Sala ${code}`
    const type = String(sala.tipo ?? 'outro')
    const loop = largestLoop(sala.loops)
    if (!loop?.pts?.length) continue

    const c = centroid(loop.pts)
    const id = `${blockId}-${level}-${code}`
    const label = `${code} — ${name}`
    const glbObjectName = `${blockId}${level} — ${name}`
    const position = {
      x: Math.round(c.x * METERS_TO_DM * 1000) / 1000,
      y: Math.round((pisoM * METERS_TO_DM + PIN_CLEARANCE_DM) * 1000) / 1000,
      z: Math.round(c.z * METERS_TO_DM * 1000) / 1000,
    }

    rooms.push({
      id,
      blockId,
      level,
      code,
      name,
      type,
      label,
      glbObjectName,
      position,
    })

    blockAccum[blockId].sx += position.x
    blockAccum[blockId].sz += position.z
    blockAccum[blockId].n += 1
  }
}

rooms.sort((a, b) => a.id.localeCompare(b.id, 'en'))

const catalog = {
  generatedAt: new Date().toISOString().slice(0, 10),
  source: 'Arquivos/Map/Novo Projeto Mapa/dados/salas-geo.json',
  units: 'dm (metros × 10); Y = piso_m×10 + pin clearance',
  pinClearanceDm: PIN_CLEARANCE_DM,
  count: rooms.length,
  rooms,
}

fs.mkdirSync(path.dirname(feOut), { recursive: true })
fs.writeFileSync(feOut, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8')

const phpRooms = rooms.map((room) => ({
  id: room.id,
  block_id: room.blockId,
  level: room.level,
  code: room.code,
  name: room.name,
  type: room.type,
  label: room.label,
  glb_object_name: room.glbObjectName,
  room: room.label,
  position: room.position,
}))

writePhpArray(
  beRoomsOut,
  phpRooms,
  'Catálogo de salas do campus (IDs estáveis A-0-11).',
)

const blockNames = { A: 'Bloco A', B: 'Bloco B', C: 'Bloco C', D: 'Bloco D' }
const phpBlocks = ['A', 'B', 'C', 'D'].map((id) => {
  const acc = blockAccum[id]
  const x = acc.n ? Math.round((acc.sx / acc.n) * 1000) / 1000 : 0
  const z = acc.n ? Math.round((acc.sz / acc.n) * 1000) / 1000 : 0
  return {
    id,
    name: blockNames[id],
    position: { x, y: 0, z },
  }
})

writePhpArray(beBlocksOut, phpBlocks, 'Centros aproximados dos blocos (média dos centróides das salas).')

console.log(`OK: ${rooms.length} salas →`)
console.log(`  ${feOut}`)
console.log(`  ${beRoomsOut}`)
console.log(`  ${beBlocksOut}`)

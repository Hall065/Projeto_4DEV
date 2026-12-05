import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import test from 'node:test';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const mobile = path.resolve(import.meta.dirname, '..');
const web = path.resolve(mobile, '../../Senai HUB/frontend');
const blocks = ['A', 'B', 'C', 'D'];

function loadSource(relative, mocks = {}, cache = new Map()) {
  const file = path.resolve(mobile, relative);
  if (cache.has(file)) return cache.get(file);
  const module = { exports: {} };
  cache.set(file, module.exports);
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  new Function('require', 'module', 'exports', compiled)((name) => {
    if (name in mocks) return mocks[name];
    if (name.endsWith('campusBlocks')) return { CAMPUS_BLOCKS: blocks.map((id) => ({ id })) };
    const target = name.startsWith('@/') ? path.join(mobile, 'src', name.slice(2))
      : name.startsWith('.') ? path.resolve(path.dirname(file), name) : null;
    if (target?.endsWith('.json')) return require(target);
    if (target && fs.existsSync(target + '.ts')) return loadSource(path.relative(mobile, target + '.ts'), mocks, cache);
    return require(name);
  }, module, module.exports);
  return module.exports;
}

const catalog = loadSource('src/utils/campusRoomsCatalog.ts');
const floors = loadSource('src/utils/campusFloorLevels.ts');
const markers = loadSource('src/utils/campusTicketMarkers.ts');

test('os cinco modelos e as 160 salas são os mesmos da versão web', async () => {
  assert.equal(catalog.getCampusRoomsCatalogSync().count, 160);
  assert.deepEqual(
    fs.readFileSync(path.join(mobile, 'assets/data/campus-rooms.json')),
    fs.readFileSync(path.join(web, 'public/data/campus-rooms.json'))
  );
  const ids = new Set();
  for (const room of catalog.listCampusRoomsForBlock()) {
    assert.ok(!ids.has(room.id));
    ids.add(room.id);
    assert.ok(blocks.includes(room.blockId));
    assert.ok(Object.values(room.position).every(Number.isFinite));
  }
  const loader = new GLTFLoader();
  for (const name of [...blocks.map((id) => 'Bloco' + id), 'Externo']) {
    const buffer = fs.readFileSync(path.join(mobile, 'assets/models/campus', name + '.glb'));
    assert.deepEqual(buffer, fs.readFileSync(path.join(web, 'public/models/campus', name + '.glb')));
    const { scene } = await loader.parseAsync(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.length), '');
    assert.ok(scene.children.length);
    if (name !== 'Externo') {
      const block = name.at(-1);
      const levels = floors.tagBlockFloorLevels(scene, block);
      assert.deepEqual(levels, floors.listCatalogFloorsForBlock(block));
      floors.applyBlockFloorVisibility(scene, levels.at(-1));
      scene.traverse((object) => {
        if (typeof object.userData.floorLevel === 'number') {
          assert.equal(object.visible, object.userData.floorLevel === levels.at(-1));
        }
      });
    }
  }
});

test('andar e salas legadas resolvem sem escolher nomes ambíguos', () => {
  assert.equal(floors.parseGlbFloorLevel('A2_—_Sala', 'A'), 2);
  assert.equal(floors.parseGlbFloorLevel('B0 — Sala', 'A'), null);
  assert.equal(catalog.resolveCampusRoom(undefined, 'Bloco A', '11 — Sala Apoio').id, 'A-0-11');
  const grouped = Map.groupBy(catalog.listCampusRoomsForBlock('A'), (room) => room.name);
  const duplicate = [...grouped.values()].find((list) => list.length > 1);
  assert.ok(duplicate);
  assert.equal(catalog.resolveCampusRoom(undefined, 'A', duplicate[0].name), undefined);
});

test('Grid usa posição exata, herda a sala do chamado e conta registros sem bloco', () => {
  const room = catalog.getCampusRoomById('A-0-11');
  const ticket = { id: 't', titulo: 'Teste', codigo: 'CH-1', prioridade: 'media', status: 'aberto', sala_texto: room.id };
  const task = { id: 'task', chamado_id: 't', titulo: 'Atender', status: 'a_fazer' };
  const result = markers.buildCampusTicketMarkers([task], [ticket]);
  assert.equal(result.length, 2);
  for (const marker of result) {
    assert.deepEqual(marker.position, room.position);
    assert.equal(marker.blockId, 'A');
    assert.equal(marker.campusRoomId, room.id);
  }
  assert.equal(markers.countUnmappedGridRecords([task], [ticket, { ...ticket, id: 'unknown', sala_texto: '' }]), 1);
});

test('Connect exclui aulas canceladas e mantém data, sala e horário no pin', () => {
  const { lessonsToCampusPins } = loadSource('src/services/campus-map.service.ts', { '@/lib/supabase': { supabase: {} } });
  const lesson = { id: 'one', campus_room_id: 'A-0-11', scheduled_date: '2026-12-05',
    connect_class_id: 'class', subject: 'Eletrônica', start_time: '08:00:00', end_time: '10:00:00', status: 'scheduled' };
  const pins = lessonsToCampusPins([lesson, { ...lesson, id: 'two', status: 'cancelled' }, { ...lesson, id: 'three', campus_room_id: null }], new Map([['class', 'Turma A']]));
  assert.equal(pins.length, 1);
  assert.equal(pins[0].role, 'aula');
  assert.match(pins[0].detail, /2026-12-05.*08:00–10:00/);
  assert.deepEqual(pins[0].position, catalog.getCampusRoomById('A-0-11').position);
});

test('Connect filtra data e turmas permitidas, pagina e rejeita atualização concorrente', async () => {
  const calls = [];
  const pages = [Array.from({ length: 200 }, (_, index) => ({ id: String(index) })), [{ id: 'last' }]];
  const supabase = { schema: () => ({ from: () => {
    const query = {
      select: () => query,
      eq: (key, value) => { calls.push([key, value]); return query; },
      in: (key, value) => { calls.push([key, value]); return query; },
      order: () => query,
      range: async (from, to) => { calls.push(['range', from, to]); return { data: pages.shift(), error: null }; },
      update: () => query,
      maybeSingle: async () => ({ data: null, error: null }),
    };
    return query;
  } }) };
  const { campusMapService } = loadSource('src/services/campus-map.service.ts', { '@/lib/supabase': { supabase } });
  assert.deepEqual(await campusMapService.listLessons('2026-12-05', []), []);
  assert.equal((await campusMapService.listLessons('2026-12-05', ['allowed-class'])).length, 201);
  assert.ok(calls.some(([key, value]) => key === 'scheduled_date' && value === '2026-12-05'));
  assert.ok(calls.some(([key, value]) => key === 'connect_class_id' && value[0] === 'allowed-class'));
  await assert.rejects(campusMapService.setLessonRoom({ id: 'one', updated_at: 'expected' }, 'A-0-11'), /A aula mudou/);
  assert.ok(calls.some(([key, value]) => key === 'updated_at' && value === 'expected'));
});

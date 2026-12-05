// Run against a synthetic Expo export. All external requests are intercepted.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { Buffer } = require('node:buffer');
const { chromium } = require('../../../Senai HUB/frontend/node_modules/playwright');

const root = path.resolve(process.argv[2] || '');
const id = '10000000-0000-0000-0000-000000000001';
const classId = '20000000-0000-0000-0000-000000000001';
const ticketId = '30000000-0000-0000-0000-000000000001';
const lessonId = '40000000-0000-0000-0000-000000000001';
const catalog = require('../assets/data/campus-rooms.json');
const room = catalog.rooms.find((entry) => entry.blockId === 'A' && entry.level === 2);
const email = 'map-admin@example.invalid';
const date = '2026-12-05';
const failures = [];

async function main() {
  if (!process.argv[2]) throw new Error('Informe o diretório da exportação web sintética.');
  await fs.access(path.join(root, 'login.html'));
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary',
    '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.css': 'text/css' };
  const server = http.createServer(async (request, response) => {
    const route = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const absolute = path.resolve(root, '.' + route);
    if (!absolute.startsWith(root + path.sep) && absolute !== root) return response.writeHead(400).end();
    let file = path.extname(route) ? absolute : route === '/' ? path.join(root, 'index.html') : absolute + '.html';
    try {
      const contents = await fs.readFile(file).catch(async (error) => {
        if (error.code !== 'ENOENT') throw error;
        file = path.join(absolute, 'index.html');
        return fs.readFile(file);
      });
      response.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' }).end(contents);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.SENAI_QA_CHROME,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  const errors = [];
  const modelRequests = new Set();
  const mutations = [];
  const user = { id, email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} };
  const token = ['eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
    Buffer.from(JSON.stringify({ sub: id, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'), 'fixture'].join('.');
  let savedRoom = room.id;
  await context.addInitScript(() => {
    localStorage.setItem('@senai-hub/preferences', JSON.stringify({ themeMode: 'light', language: 'pt-BR' }));
  });
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin) {
      if (url.pathname.endsWith('.glb')) modelRequests.add(url.pathname);
      return route.continue();
    }
    if (url.hostname !== 'senaihub-map-test.invalid') return route.abort();
    const headers = { 'access-control-allow-origin': origin,
      'access-control-allow-methods': 'GET,HEAD,POST,PATCH,DELETE,OPTIONS',
      'access-control-allow-headers': request.headers()['access-control-request-headers'] || 'authorization,apikey,content-type,x-client-info,accept-profile,content-profile,prefer,range' };
    const json = (data, status = 200) => route.fulfill({ status, headers, json: data });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const resource = url.pathname.split('/').at(-1);
    if (url.pathname === '/auth/v1/token') return json({ access_token: token, refresh_token: 'test', token_type: 'bearer', expires_in: 3600, user });
    if (url.pathname === '/auth/v1/user') return json(user);
    if (resource === 'usuarios') return json([{ id, nome: 'Admin Sintético', email_institucional: email, tipo: 'admin', status: 'ativo' }]);
    if (resource === 'usuario_aplicacoes') return json([]);
    if (request.method() === 'HEAD') return route.fulfill({ status: 200, headers: { ...headers, 'content-range': '*/1' } });
    if (resource === 'turmas') return json([{ id: classId, nome: 'Turma Mapa QA', status: 'ativa' }]);
    if (resource === 'chamados') return json([{ id: ticketId, codigo: 'CH-MAPA-QA', titulo: 'Reparar sala do andar superior',
      solicitante_id: id, sala_texto: room.id, bloco_texto: 'A', status: 'aberto', prioridade: 'media' }]);
    if (resource === 'lesson_schedules') {
      if (request.method() === 'PATCH') {
        savedRoom = request.postDataJSON().campus_room_id;
        mutations.push(request.postDataJSON());
        return json({ id: lessonId });
      }
      const selectedDate = url.searchParams.get('scheduled_date');
      return json(selectedDate === 'eq.' + date ? [{
        id: lessonId, connect_class_id: classId, scheduled_date: date, subject: 'Aula Mapa QA',
        start_time: '08:00:00', end_time: '10:00:00', status: 'scheduled', campus_room_id: savedRoom,
        updated_at: '2026-12-05T10:00:00Z',
      }] : []);
    }
    return json([]);
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', (error) => errors.push(error.message));

  async function verify(name, action) {
    try { await action(); console.log('PASS ' + name); }
    catch (error) {
      failures.push(name);
      console.error('FAIL ' + name + '\n' + error.message.slice(0, 1200));
      console.error('SCREEN', (await page.locator('body').innerText()).slice(-1400));
    }
  }
  async function readyMap() {
    await page.waitForFunction(() =>
      document.querySelector('canvas') && !document.body.innerText.includes('Carregando mapa 3D...')
    , null, { timeout: 60000 });
    assert.equal(await page.getByText(/Nao foi possivel iniciar o mapa 3D/).count(), 0);
  }
  try {
    await page.goto(origin + '/login');
    await page.getByRole('textbox', { name: 'E-mail', exact: true }).fill(email);
    await page.getByLabel('Senha', { exact: true }).fill('SenhaFicticia123');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.waitForURL('**/hub');

    await verify('Grid carrega os cinco GLBs e seleciona o andar da sala', async () => {
      await page.goto(origin + '/grid/mapa-tarefas');
      await readyMap();
      await page.getByRole('button', { name: 'Bloco A', exact: true }).click();
      await page.getByRole('button', { name: 'Andar 2', exact: true }).click();
      assert.equal(await page.getByRole('button', { name: 'Andar 2', exact: true }).getAttribute('aria-pressed') ??
        await page.getByRole('button', { name: 'Andar 2', exact: true }).getAttribute('aria-selected'), 'true');
      assert.equal(modelRequests.size, 5);
      const list = page.getByRole('button').filter({ hasText: 'CH-MAPA-QA' });
      await list.first().click();
      await page.getByText('Atendimento selecionado', { exact: true }).waitFor();
      await page.locator('canvas').screenshot({ path: path.join(root, 'mapa-sala-qa.png') });
      await page.getByRole('button', { name: 'Aproximar mapa' }).click();
      await page.getByRole('button', { name: 'Redefinir mapa' }).click();
    });
    await verify('Mapa abre e fecha em tela cheia e mantém controles utilizáveis', async () => {
      await page.getByRole('button', { name: 'Todos os blocos', exact: true }).click();
      await page.setViewportSize({ width: 320, height: 740 });
      await page.getByRole('button', { name: 'Ampliar mapa' }).click();
      await page.getByRole('button', { name: 'Fechar mapa' }).waitFor();
      await readyMap();
      await page.getByRole('button', { name: 'Fechar mapa' }).click();
      await readyMap();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.locator('canvas').screenshot({ path: path.join(root, 'mapa-campus-qa.png') });
      await page.screenshot({ path: path.join(root, 'mapa-grid-qa.png'), fullPage: true });
    });
    await verify('Connect filtra aulas por data, foca a sala e salva outro ambiente', async () => {
      await page.goto(origin + '/connect/localizacao');
      await page.getByLabel('Data das aulas').fill('05/12/2026');
      await page.getByRole('button', { name: 'Mostrar aulas da data' }).click();
      await page.getByText('Aula Mapa QA', { exact: true }).first().waitFor();
      await readyMap();
      await page.getByRole('button').filter({ hasText: 'Aula Mapa QA' }).first().click();
      await page.getByRole('button', { name: 'Andar 2', exact: true }).waitFor();
      await page.getByRole('button', { name: 'Vincular sala à aula' }).click();
      const dialog = page.getByRole('dialog');
      await dialog.getByRole('button').filter({ hasText: room.label }).click();
      await dialog.getByRole('textbox', { name: 'Buscar sala por nome ou código' }).fill('A-0-11');
      await dialog.getByRole('button', { name: /A-0-11.*Sala Apoio/ }).click();
      await dialog.getByRole('button', { name: 'Salvar', exact: true }).click();
      await page.waitForFunction(() => document.querySelector('[role=dialog]') === null);
      assert.deepEqual(mutations.map(({ campus_room_id }) => campus_room_id), ['A-0-11']);
      await page.getByLabel('Data das aulas').fill('06/12/2026');
      await page.getByRole('button', { name: 'Mostrar aulas da data' }).click();
      await page.getByText('Nenhuma aula agendada para esta data.', { exact: true }).waitFor();
      assert.equal(await page.getByText('Aula Mapa QA', { exact: true }).count(), 0);
      await page.screenshot({ path: path.join(root, 'mapa-connect-qa.png'), fullPage: true });
    });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
  if (failures.length) process.exitCode = 1;
}

main().catch((error) => { console.error(error); process.exitCode = 1; });

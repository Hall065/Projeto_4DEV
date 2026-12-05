import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { buildAnalysisContext, getAssistantSuggestionById, getAssistantSuggestions } from '../src/lib/chatbotContext.ts';

const row = (id) => ({ id });

test('atalhos locais de contingência respeitam o módulo e têm identidade estável', () => {
  const grid = buildAnalysisContext('/grid/chamados', 'Chamados', { datasets: { chamados: [row('a')] } });
  const safe = buildAnalysisContext('/safe/autorizacoes', 'Autorizações', { datasets: { autorizacoes: [row('b')] } });
  assert.ok(getAssistantSuggestions(grid).every((item) => item.id.startsWith('grid_')));
  assert.ok(getAssistantSuggestions(safe).every((item) => item.id.startsWith('safe_')));
  assert.equal(getAssistantSuggestionById('grid_critical')?.kind, 'risk');
});

test('modal consulta sugestões autenticadas e renderiza o contrato estruturado', () => {
  const modal = fs.readFileSync(new URL('../src/components/chatbot/ChatbotModal.tsx', import.meta.url), 'utf8');
  const bubble = fs.readFileSync(new URL('../src/components/chatbot/ChatMessageBubble.tsx', import.meta.url), 'utf8');
  const service = fs.readFileSync(new URL('../src/services/chatbot.service.ts', import.meta.url), 'utf8');
  assert.match(modal, /chatbotService\.listSuggestions\(context\)/);
  assert.match(service, /request<SuggestionResponse>\('\/suggestions'/);
  for (const field of ['headline', 'summary', 'metrics', 'follow_up_suggestions']) assert.ok(bubble.includes(field));
});

test('identidade Nexus usa marca própria, tema escuro e movimento acessível', () => {
  const modal = fs.readFileSync(new URL('../src/components/chatbot/ChatbotModal.tsx', import.meta.url), 'utf8');
  const avatar = fs.readFileSync(new URL('../src/components/chatbot/NexusAvatar.tsx', import.meta.url), 'utf8');
  const floatingButton = fs.readFileSync(new URL('../src/components/chatbot/ChatbotFloatingButton.tsx', import.meta.url), 'utf8');
  const theme = fs.readFileSync(new URL('../src/constants/nexusTheme.ts', import.meta.url), 'utf8');

  assert.match(modal, /t\('Nexus'\)/);
  assert.match(modal, /useMotionPreference/);
  assert.match(avatar, /nexus-mark-v1\.png/);
  assert.match(avatar, /useMotionPreference/);
  assert.match(avatar, /shouldAnimate/);
  assert.match(floatingButton, /Animated\.spring/);
  assert.match(theme, /background:\s*'#07060D'/);
  assert.ok(fs.existsSync(new URL('../assets/images/nexus/nexus-mark-v1.png', import.meta.url)));
});

test('portal flutuante do Nexus não bloqueia as interações da página', () => {
  const floatingButton = fs.readFileSync(
    new URL('../src/components/chatbot/ChatbotFloatingButton.tsx', import.meta.url),
    'utf8',
  );

  assert.match(floatingButton, /<View pointerEvents="box-none" style=\{StyleSheet\.absoluteFill\}>/);
  assert.doesNotMatch(floatingButton, /style=\{\[StyleSheet\.absoluteFill, \{ pointerEvents:/);
});

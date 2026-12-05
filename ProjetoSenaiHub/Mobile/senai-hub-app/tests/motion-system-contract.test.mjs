import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

function source(path) {
  return fs.readFileSync(new URL(path, import.meta.url), 'utf8');
}

test('modais compartilhados usam uma transicao nativa e respeitam movimento reduzido', () => {
  const modal = source('../src/components/common/MotionModal.tsx');
  const preference = source('../src/hooks/useMotionPreference.ts');
  const confirm = source('../src/components/common/ConfirmDialog.tsx');
  const crud = source('../src/components/common/CrudModal.tsx');

  assert.match(modal, /animationType="none"/);
  assert.match(modal, /useMotionPreference/);
  assert.match(modal, /setMounted\(false\)/);
  assert.match(preference, /useReducedMotion/);
  assert.match(preference, /AppState\.addEventListener/);
  assert.match(confirm, /<MotionModal/);
  assert.match(crud, /<MotionModal/);
});

test('navegacao inferior tem indicador fluido sem perder semantica de abas', () => {
  const bottomNav = source('../src/components/layout/BottomNav.tsx');
  assert.match(bottomNav, /Animated\.spring/);
  assert.match(bottomNav, /styles\.indicator/);
  assert.match(bottomNav, /accessibilityRole="tab"/);
  assert.match(bottomNav, /accessibilityState=\{\{ selected: active \}\}/);
});

test('Nexus oferece speed dial que abre um rascunho contextual', () => {
  const floating = source('../src/components/chatbot/ChatbotFloatingButton.tsx');
  const portal = source('../src/components/chatbot/ChatbotPortal.tsx');
  const store = source('../src/stores/chatbot.store.ts');
  const input = source('../src/components/chatbot/ChatInput.tsx');

  for (const label of ['Analisar esta tela', 'Identificar gargalos', 'Criar plano de ação']) {
    assert.ok(floating.includes(label));
  }
  assert.match(floating, /accessibilityRole="menu"/);
  assert.match(portal, /onQuickAction=\{openWithDraft\}/);
  assert.match(store, /openWithDraft/);
  assert.match(input, /onDraftConsumed/);
});

test('listas, metricas e historico reutilizam primitivas de movimento', () => {
  const primitives = source('../src/components/common/MotionPrimitives.tsx');
  const listScreen = source('../src/components/screens/ModuleListScreen.tsx');
  const timeline = source('../src/components/common/MotionTimeline.tsx');
  const safeDetails = source('../src/components/safe/SafeAuthorizationDetailsModal.tsx');
  const visual = source('../src/components/common/VisualPrimitives.tsx');

  assert.match(primitives, /export function SkeletonList/);
  assert.match(listScreen, /<SkeletonList count=\{4\}/);
  assert.match(timeline, /useMotionPreference/);
  assert.match(safeDetails, /<MotionTimeline/);
  assert.match(visual, /<CountUp value=\{value\}/);
});

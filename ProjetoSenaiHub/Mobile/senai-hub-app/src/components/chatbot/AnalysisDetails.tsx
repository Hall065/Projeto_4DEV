import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AlertTriangle, BookOpenCheck, ChevronDown, ChevronUp, Save, Target, X } from 'lucide-react-native';
import { MotionModal } from '@/components/common/MotionModal';
import { AnimatedPressable } from '@/components/common/VisualPrimitives';
import { nexusTheme } from '@/constants/nexusTheme';
import { useI18n } from '@/hooks/useI18n';
import { useChatbotStore } from '@/stores/chatbot.store';
import { useChatbotTaskDraftStore } from '@/stores/chatbot-task-draft.store';
import { useAuthStore } from '@/stores/auth.store';
import type { ChatMessage } from '@/services/chatbot.service';

type Evidence = { id: string; label: string; route: string; record_id?: string; record?: Record<string, unknown>; summary?: Record<string, unknown> };
type Action = { title: string; evidence_ids: string[]; priority: string; rationale: string; owner_role: string; deadline: string; dependencies: string; indicator: string; success_criterion: string; review_at: string };

function evidenceText(value: unknown, indent = ''): string {
  if (value === null || value === undefined) return 'Não informado';
  if (Array.isArray(value)) return value.map((item) => evidenceText(item, indent)).join('\n');
  if (typeof value === 'object') return Object.entries(value as Record<string, unknown>).map(([key, item]) => `${indent}${key.replace(/_/g, ' ')}: ${item !== null && typeof item === 'object' ? '\n' + evidenceText(item, indent + '  ') : evidenceText(item)}`).join('\n');
  return String(value);
}

export function AnalysisDetails({ message }: { message: ChatMessage }) {
  const { t } = useI18n();
  const router = useRouter();
  const role = useAuthStore((state) => state.session?.perfil?.tipo);
  const savePlan = useChatbotStore((state) => state.savePlan);
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [expandedAction, setExpandedAction] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const metadata = message.metadata ?? {};
  const [note, setNote] = useState(String(metadata.plan_note ?? ''));
  const [status, setStatus] = useState(String(metadata.plan_status ?? 'proposto'));
  const actions = (Array.isArray(metadata.actions) ? metadata.actions : []) as Action[];
  const evidence = (Array.isArray(metadata.evidence) ? metadata.evidence : []) as Evidence[];
  const limitations = (Array.isArray(metadata.limitations) ? metadata.limitations : []).filter((item): item is string => typeof item === 'string');
  const freshness = typeof metadata.freshness === 'string' ? metadata.freshness : '';
  const context = metadata.page_context as { title?: string; route?: string; filters?: Record<string, unknown>; captured_at?: string } | undefined;
  const canCreate = ['admin', 'direcao', 'gerente_manutencao', 'grid_chefe'].includes(role ?? '') && context?.route?.startsWith('/grid');

  const persist = async () => {
    if (!message.id || busy) return;
    setBusy(true);
    try { await savePlan(message.id, true, note, status); } finally { setBusy(false); }
  };

  return (
    <View style={styles.wrap}>
      {context ? (
        <View style={styles.contextCard}>
          <Text style={styles.cardEyebrow}>{t('FONTE DA ANÁLISE')}</Text>
          <Text style={styles.cardTitle}>{context.title}</Text>
          <Text style={styles.mutedText}>{Object.entries(context.filters ?? {}).filter(([, value]) => value !== '' && value != null).map(([key, value]) => `${key}: ${value}`).join(' • ') || t('Sem filtros adicionais')}</Text>
          <Text style={styles.mutedText}>{freshness || `${t('Consultado em')}: ${String(metadata.queried_at ?? context.captured_at ?? '')}`}</Text>
        </View>
      ) : null}

      {limitations.length ? (
        <View style={styles.limitationsCard}>
          <AlertTriangle size={16} color={nexusTheme.warning} />
          <View style={styles.flexCopy}>
            <Text style={styles.sectionTitle}>{t('Limitações desta análise')}</Text>
            {limitations.map((item, index) => <Text key={`${index}-${item}`} style={styles.mutedText}>• {item}</Text>)}
          </View>
        </View>
      ) : null}

      {evidence.length ? (
        <AnimatedPressable accessibilityRole="button" style={styles.secondaryButton} onPress={() => setEvidenceOpen(true)}>
          <BookOpenCheck size={15} color={nexusTheme.purpleLight} />
          <Text style={styles.secondaryButtonText}>{t('Ver evidências utilizadas')} ({evidence.length})</Text>
        </AnimatedPressable>
      ) : null}

      {actions.length ? (
        <View style={styles.sectionHeading}>
          <Target size={15} color={nexusTheme.purpleLight} />
          <Text style={styles.cardEyebrow}>{t('PLANO RECOMENDADO')}</Text>
        </View>
      ) : null}

      {actions.map((action, index) => {
        const expanded = expandedAction === index;
        return (
          <View key={`${index}-${action.title}`} style={styles.actionCard}>
            <AnimatedPressable accessibilityRole="button" accessibilityState={{ expanded }} style={styles.actionHeader} onPress={() => setExpandedAction(expanded ? null : index)}>
              <View style={styles.actionIndex}><Text style={styles.actionIndexText}>{index + 1}</Text></View>
              <View style={styles.flexCopy}>
                <Text style={styles.actionTitle}>{action.title}</Text>
                <View style={styles.priorityBadge}><Text style={styles.priorityText}>{t('Prioridade')} {action.priority}</Text></View>
              </View>
              {expanded ? <ChevronUp size={17} color={nexusTheme.purpleLight} /> : <ChevronDown size={17} color={nexusTheme.textSubtle} />}
            </AnimatedPressable>
            <Text style={styles.actionRationale}>{action.rationale}</Text>
            {expanded ? (
              <View style={styles.actionDetails}>
                <Detail label={t('Responsável sugerido')} value={action.owner_role} />
                <Detail label={t('Prazo proposto')} value={action.deadline} />
                <Detail label={t('Dependências')} value={action.dependencies} />
                <Detail label={t('Indicador')} value={action.indicator} />
                <Detail label={t('Critério de sucesso')} value={action.success_criterion} />
                <Detail label={t('Reavaliar em')} value={action.review_at} />
                {canCreate ? (
                  <AnimatedPressable accessibilityRole="button" style={styles.primaryButton} onPress={() => {
                    const ticket = evidence.find((item) => action.evidence_ids.includes(item.id) && item.id.startsWith('chamados:') && item.record_id);
                    useChatbotTaskDraftStore.getState().setDraft({ titulo: action.title, descricao: `${action.rationale}\n${action.indicator}\n${action.success_criterion}`, prioridade: action.priority, chamado_id: ticket?.record_id, observacao: `Sugestão do Nexus. Prazo proposto: ${action.deadline}. Reavaliação: ${action.review_at}. Evidências: ${action.evidence_ids.join(', ')}` });
                    useChatbotStore.getState().close();
                    router.push('/grid/tarefas' as never);
                  }}>
                    <Text style={styles.primaryButtonText}>{t('Revisar como nova tarefa')}</Text>
                  </AnimatedPressable>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}

      {actions.length ? (
        <View style={styles.planCard}>
          <View style={styles.sectionHeading}>
            <Save size={15} color={nexusTheme.purpleLight} />
            <Text style={styles.sectionTitle}>{metadata.plan_saved === true ? t('Plano salvo nesta conversa') : t('Salvar plano e acompanhar')}</Text>
          </View>
          <TextInput accessibilityLabel={t('Notas de acompanhamento do plano')} placeholder={t('Notas de acompanhamento')} placeholderTextColor={nexusTheme.textSubtle} value={note} onChangeText={setNote} maxLength={1600} multiline style={styles.noteInput} />
          <View style={styles.statusRow}>{['proposto', 'em_andamento', 'concluido'].map((value) => {
            const selected = status === value;
            return <AnimatedPressable key={value} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setStatus(value)} style={[styles.statusButton, selected && styles.statusButtonSelected]}><Text style={[styles.statusText, selected && styles.statusTextSelected]}>{t(value === 'proposto' ? 'Proposto' : value === 'em_andamento' ? 'Em andamento' : 'Concluído')}</Text></AnimatedPressable>;
          })}</View>
          <AnimatedPressable accessibilityRole="button" disabled={busy} onPress={() => void persist()} style={styles.primaryButton}>
            <Save size={14} color={nexusTheme.text} />
            <Text style={styles.primaryButtonText}>{busy ? t('Salvando...') : t('Salvar acompanhamento')}</Text>
          </AnimatedPressable>
        </View>
      ) : null}

      <MotionModal
        visible={evidenceOpen}
        placement="bottom"
        dismissOnBackdrop
        onRequestClose={() => setEvidenceOpen(false)}
        statusBarTranslucent
        contentStyle={styles.evidenceSheet}
      >
            <View style={styles.evidenceHeader}>
              <View>
                <Text style={styles.cardEyebrow}>{t('RASTREABILIDADE')}</Text>
                <Text style={styles.evidenceTitle}>{t('Evidências utilizadas')}</Text>
              </View>
              <AnimatedPressable accessibilityRole="button" accessibilityLabel={t('Fechar evidências')} style={styles.closeButton} onPress={() => setEvidenceOpen(false)}><X size={18} color={nexusTheme.textMuted} /></AnimatedPressable>
            </View>
            <ScrollView contentContainerStyle={styles.evidenceList}>
              <Text style={styles.mutedText}>{t('Evidências registradas no momento da consulta. Atualize a análise para verificar mudanças.')}</Text>
              {evidence.map((item) => <View key={item.id} style={styles.evidenceCard}><Text style={styles.cardTitle}>{item.label}</Text><Text selectable style={styles.evidenceId}>{item.id}</Text><Text selectable style={styles.bodyText}>{evidenceText(item.record ?? item.summary)}</Text></View>)}
            </ScrollView>
      </MotionModal>
    </View>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <View style={styles.detailRow}><Text style={styles.detailLabel}>{label}</Text><Text style={styles.detailValue}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  wrap: { gap: 9, marginTop: 4 },
  flexCopy: { flex: 1, minWidth: 0, gap: 3 },
  contextCard: { borderRadius: 13, borderWidth: 1, borderColor: nexusTheme.line, backgroundColor: nexusTheme.surfaceSoft, padding: 10, gap: 3 },
  cardEyebrow: { color: nexusTheme.purpleLight, fontSize: 8, fontWeight: '900', letterSpacing: 1.05 },
  cardTitle: { color: nexusTheme.text, fontSize: 12, lineHeight: 17, fontWeight: '800' },
  mutedText: { color: nexusTheme.textMuted, fontSize: 10, lineHeight: 15, fontWeight: '600' },
  bodyText: { color: nexusTheme.text, fontSize: 11, lineHeight: 17, fontWeight: '600' },
  limitationsCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(251,191,36,0.28)', backgroundColor: 'rgba(251,191,36,0.06)', padding: 10 },
  sectionTitle: { color: nexusTheme.text, fontSize: 11, fontWeight: '900' },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  secondaryButton: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 12, borderWidth: 1, borderColor: nexusTheme.lineStrong, backgroundColor: nexusTheme.surfaceAccent, paddingHorizontal: 10 },
  secondaryButtonText: { color: nexusTheme.purpleLight, fontSize: 10, fontWeight: '800' },
  actionCard: { borderWidth: 1, borderColor: nexusTheme.line, borderRadius: 14, backgroundColor: nexusTheme.surfaceSoft, padding: 10, gap: 8 },
  actionHeader: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionIndex: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: nexusTheme.violetSoft, borderWidth: 1, borderColor: nexusTheme.lineStrong },
  actionIndexText: { color: nexusTheme.purpleLight, fontSize: 11, fontWeight: '900' },
  actionTitle: { color: nexusTheme.text, fontSize: 12, lineHeight: 16, fontWeight: '900' },
  actionRationale: { color: nexusTheme.textMuted, fontSize: 10, lineHeight: 15, fontWeight: '600' },
  priorityBadge: { alignSelf: 'flex-start', borderRadius: 8, backgroundColor: nexusTheme.violetSoft, paddingHorizontal: 6, paddingVertical: 2 },
  priorityText: { color: nexusTheme.purpleLight, fontSize: 8, fontWeight: '800', textTransform: 'uppercase' },
  actionDetails: { borderTopWidth: 1, borderTopColor: nexusTheme.line, paddingTop: 8, gap: 7 },
  detailRow: { gap: 2 },
  detailLabel: { color: nexusTheme.textSubtle, fontSize: 8, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.5 },
  detailValue: { color: nexusTheme.text, fontSize: 10, lineHeight: 15, fontWeight: '600' },
  primaryButton: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, backgroundColor: nexusTheme.purpleStrong, borderWidth: 1, borderColor: nexusTheme.purpleLight, paddingHorizontal: 10 },
  primaryButtonText: { color: nexusTheme.text, fontSize: 10, fontWeight: '900' },
  planCard: { gap: 9, borderRadius: 14, borderWidth: 1, borderColor: nexusTheme.lineStrong, backgroundColor: nexusTheme.surfaceAccent, padding: 11 },
  noteInput: { minHeight: 68, color: nexusTheme.text, fontSize: 11, lineHeight: 17, borderColor: nexusTheme.line, borderWidth: 1, backgroundColor: nexusTheme.surfaceRaised, padding: 9, borderRadius: 11, textAlignVertical: 'top' },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  statusButton: { minHeight: 36, justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: nexusTheme.line, backgroundColor: nexusTheme.surfaceRaised, paddingHorizontal: 10 },
  statusButtonSelected: { borderColor: nexusTheme.purple, backgroundColor: nexusTheme.violetSoft },
  statusText: { color: nexusTheme.textMuted, fontSize: 9, fontWeight: '700' },
  statusTextSelected: { color: nexusTheme.purpleLight, fontWeight: '900' },
  evidenceSheet: { maxHeight: '86%', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: nexusTheme.lineStrong, backgroundColor: nexusTheme.background, padding: 16 },
  evidenceHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  evidenceTitle: { color: nexusTheme.text, fontSize: 18, fontWeight: '900', marginTop: 2 },
  closeButton: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: nexusTheme.line, backgroundColor: nexusTheme.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  evidenceList: { paddingVertical: 14, gap: 12 },
  evidenceCard: { gap: 5, borderWidth: 1, borderColor: nexusTheme.line, borderRadius: 14, padding: 11, backgroundColor: nexusTheme.surfaceRaised },
  evidenceId: { color: nexusTheme.purpleLight, fontSize: 9, fontWeight: '700' },
});

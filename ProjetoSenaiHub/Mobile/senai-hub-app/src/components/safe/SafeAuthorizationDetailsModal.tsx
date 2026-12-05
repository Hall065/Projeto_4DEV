import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';

import { MotionModal } from '@/components/common/MotionModal';
import { MotionTimeline } from '@/components/common/MotionTimeline';
import { AnimatedPressable, FeedbackMessage, ListRow } from '@/components/common/VisualPrimitives';
import { colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';
import { useThemeColors } from '@/hooks/useThemeColors';
import { safeService } from '@/services/safe.service';
import type { SafeAuthorization, SafeAuthorizationLog } from '@/types/safe.types';
import { getSafeStatusLabel } from './SafeAuthorizationRow';

function formatDate(value: string | null) {
  if (!value) return 'Nao informado';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}

export function SafeAuthorizationDetailsModal({
  item,
  onClose,
}: {
  item: SafeAuthorization | null;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const theme = useThemeColors();
  const [logs, setLogs] = useState<SafeAuthorizationLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!item) {
      setLogs([]);
      setError(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    safeService
      .listAuthorizationLogs(item.id)
      .then((nextLogs) => {
        if (active) setLogs(nextLogs);
      })
      .catch(() => {
        if (active) setError('Nao foi possivel carregar o historico desta autorizacao.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [item]);

  return (
    <MotionModal
      visible={Boolean(item)}
      placement="bottom"
      dismissOnBackdrop
      onRequestClose={onClose}
      contentStyle={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.line }]}
    >
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={[styles.title, { color: theme.text }]}>{t('Detalhes da autorizacao')}</Text>
              <Text style={[styles.subtitle, { color: theme.textMuted }]}>{item?.protocolo}</Text>
            </View>
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={t('Fechar')}
              onPress={onClose}
              style={[styles.close, { borderColor: theme.line }]}
            >
              <X size={17} color={theme.text} />
            </AnimatedPressable>
          </View>

          {item ? (
            <ScrollView contentContainerStyle={styles.content}>
              <ListRow title="Aluno" meta={item.aluno_nome} initials="AL" accent={colors.blue} />
              <ListRow title="Turma" meta={item.turma_nome} initials="TU" accent={colors.purple} />
              <ListRow title="Status" meta={getSafeStatusLabel(item.status)} initials="ST" accent={colors.orange} />
              <ListRow title="Tipo" meta={item.tipo === 'entrada' ? 'Entrada' : 'Saida'} initials="TP" accent={colors.green} />
              <ListRow title="Agendada para" meta={formatDate(item.agendada_em)} initials="AG" accent={colors.red} />
              <View style={[styles.textBlock, { borderColor: theme.line, backgroundColor: theme.surfaceSoft }]}>
                <Text style={[styles.blockLabel, { color: theme.textMuted }]}>{t('Motivo')}</Text>
                <Text style={[styles.blockText, { color: theme.text }]}>{item.motivo}</Text>
                {item.observacoes ? (
                  <>
                    <Text style={[styles.blockLabel, { color: theme.textMuted }]}>{t('Observacoes')}</Text>
                    <Text style={[styles.blockText, { color: theme.text }]}>{item.observacoes}</Text>
                  </>
                ) : null}
              </View>

              <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('Historico')}</Text>
              {loading ? <ActivityIndicator color={theme.textMuted} /> : null}
              {error ? <FeedbackMessage variant="warning" message={error} /> : null}
              {!loading && !error && logs.length === 0 ? (
                <Text style={[styles.empty, { color: theme.textMuted }]}>{t('Nenhum evento registrado.')}</Text>
              ) : null}
              {logs.length ? (
                <MotionTimeline
                  items={logs.map((log, index) => ({
                    id: log.id,
                    title: log.acao,
                    date: formatDate(log.created_at),
                    status: index === logs.length - 1 ? 'active' : 'complete',
                    accent: colors.purple,
                  }))}
                />
              ) : null}
            </ScrollView>
          ) : null}
    </MotionModal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    padding: 16,
  },
  header: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerCopy: { flex: 1 },
  title: { fontSize: 17, fontWeight: '900' },
  subtitle: { marginTop: 3, fontSize: 11, fontWeight: '700' },
  close: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingTop: 14, paddingBottom: 24, gap: 8 },
  textBlock: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 6 },
  blockLabel: { marginTop: 4, fontSize: 10, fontWeight: '900', textTransform: 'uppercase' },
  blockText: { fontSize: 13, lineHeight: 19 },
  sectionTitle: { marginTop: 8, fontSize: 15, fontWeight: '900' },
  empty: { paddingVertical: 10, fontSize: 12, fontWeight: '700' },
});

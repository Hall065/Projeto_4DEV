import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChartBar, ChartLine, ChartNoAxesCombined, ChartPie, Database } from 'lucide-react-native';
import { EmptyState } from '@/components/common/EmptyState';
import { FeedbackMessage, LoadingState, SurfaceCard } from '@/components/common/VisualPrimitives';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/designTokens';
import { useI18n } from '@/hooks/useI18n';
import { useThemeColors } from '@/hooks/useThemeColors';
import { reportColors } from './reportColors';

interface ChartCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  empty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  loading?: boolean;
  error?: string | null;
  summary?: string;
  tone?: 'light' | 'dark';
  reportKind?: 'bar' | 'line' | 'composition';
}

export function ChartCard({
  title,
  subtitle,
  children,
  empty,
  emptyTitle = 'Nenhum dado para exibir',
  emptyDescription = 'Ajuste os filtros ou cadastre novos registros.',
  loading = false,
  error,
  summary,
  tone = 'light',
  reportKind,
}: ChartCardProps) {
  const theme = useThemeColors();
  const { t } = useI18n();
  const dark = tone === 'dark' || theme.isDark;
  const Icon = reportKind === 'bar' ? ChartBar : reportKind === 'line' ? ChartLine : reportKind === 'composition' ? ChartPie : ChartNoAxesCombined;
  const palette = reportColors[dark ? 'dark' : 'light'];

  return (
    <SurfaceCard tone={tone}>
      <View style={[styles.header, { borderBottomColor: theme.line }]}>
        <View importantForAccessibility="no-hide-descendants" aria-hidden style={[styles.headerIcon, reportKind && { backgroundColor: theme.surfaceSoft }]}>
          <Icon size={20} color={reportKind ? palette.muted : colors.white} />
        </View>
        <View style={styles.headerCopy}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>{t(title)}</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>{t(subtitle)}</Text>
        </View>
      </View>

      {summary && !loading && !error && !empty && reportKind ? (
        <Text style={[styles.reportSummary, { color: theme.textMuted }]}>{summary}</Text>
      ) : summary && !loading && !error && !empty ? (
        <View style={[styles.summary, { backgroundColor: dark ? theme.surfaceSoft : '#F3F7FD', borderColor: theme.line }]}>
          <View style={styles.summaryIcon}>
            <Database size={13} color={colors.primary} />
          </View>
          <Text style={[styles.summaryText, { color: theme.textMuted }]}>{summary}</Text>
        </View>
      ) : null}

      <View style={!reportKind && [styles.stage, { backgroundColor: dark ? theme.surfaceSoft : '#F8FAFD', borderColor: theme.line }]}>
        {loading ? (
          <LoadingState label={t('Carregando dados do gráfico...')} tone={tone} />
        ) : error ? (
          <FeedbackMessage message={error} variant="danger" tone={tone} />
        ) : empty ? (
          <EmptyState title={t(emptyTitle)} description={t(emptyDescription)} />
        ) : (
          children
        )}
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderBottomWidth: 1, paddingBottom: spacing.md, marginBottom: spacing.md },
  headerIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  headerCopy: { flex: 1, minWidth: 0 },
  title: { fontSize: 17, lineHeight: 21, fontWeight: '900', letterSpacing: -0.35 },
  subtitle: { marginTop: 3, fontSize: 12, lineHeight: 17 },
  summary: { minHeight: 44, borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  summaryIcon: { width: 26, height: 26, borderRadius: 9, backgroundColor: '#E4EDFF', alignItems: 'center', justifyContent: 'center' },
  summaryText: { flex: 1, fontSize: 12, lineHeight: 17, fontWeight: '800' },
  reportSummary: { fontSize: 13, marginBottom: spacing.md },
  stage: { borderWidth: 1, borderRadius: radius.xl, padding: spacing.sm, overflow: 'hidden' },
});

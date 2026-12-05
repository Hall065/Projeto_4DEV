import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { Sparkles } from 'lucide-react-native';
import { AtmosphericGlow } from '@/components/common/AnimataPrimitives';
import { EmptyState } from '@/components/common/EmptyState';
import { GradientSurface, getAccentGradient } from '@/components/common/GradientSurface';
import { Reveal, SkeletonList } from '@/components/common/MotionPrimitives';
import { AppButton, FeedbackMessage, SurfaceCard } from '@/components/common/VisualPrimitives';
import { colors } from '@/constants/colors';
import { radius, shadow } from '@/constants/designTokens';
import { useChatbotPageContext } from '@/hooks/useChatbotPageContext';
import { useI18n } from '@/hooks/useI18n';
import { useThemeColors } from '@/hooks/useThemeColors';
import type { PageAnalysis } from '@/lib/chatbotContext';

interface ModuleListScreenProps<T> {
  analysis?: PageAnalysis;
  title: string;
  description: string;
  kicker?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  tone?: 'light' | 'dark';
  isLoading?: boolean;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  header?: ReactNode;
  footer?: ReactNode;
  listTitle?: string;
  listSubtitle?: string;
  listError?: string | null;
  data: readonly T[];
  renderItem: ListRenderItem<T>;
  keyExtractor: (item: T, index: number) => string;
  extraData?: unknown;
}

function resolveModuleAccent(title: string) {
  if (/safe|autoriza|portaria|aprova/i.test(title)) return colors.purple;
  if (/grid|chamado|tarefa|estoque|manuten/i.test(title)) return colors.orange;
  if (/connect|aluno|turma|curso|frequ|contrato|professor|empresa/i.test(title)) return colors.green;
  return colors.red;
}

export function ModuleListScreen<T>({
  analysis,
  title,
  description,
  kicker,
  actionLabel,
  onActionPress,
  tone = 'light',
  isLoading = false,
  isEmpty = false,
  emptyTitle = 'Nenhum registro encontrado',
  emptyMessage = 'Ajuste os filtros ou cadastre novos registros.',
  header,
  footer,
  listTitle,
  listSubtitle,
  listError,
  data,
  renderItem,
  keyExtractor,
  extraData,
}: ModuleListScreenProps<T>) {
  useChatbotPageContext(title, analysis, isLoading);
  const theme = useThemeColors();
  const { t } = useI18n();
  const dark = tone === 'dark' || theme.isDark;
  const accent = resolveModuleAccent(`${kicker ?? ''} ${title}`);
  const showEmpty = !isLoading && !listError && (isEmpty || data.length === 0);

  return (
    <FlashList
      accessibilityRole="list"
      style={{ flex: 1, backgroundColor: dark ? theme.appBackground : colors.background }}
      contentContainerStyle={styles.content}
      data={isLoading || isEmpty ? [] : data}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      extraData={extraData}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={(
        <>
          <Reveal>
            <View style={styles.hero}>
              <GradientSurface colors={getAccentGradient(accent)} />
              <AtmosphericGlow accent={accent} />
              <View style={styles.heroContent}>
                <View style={styles.kickerPill}>
                  <Sparkles size={12} color={accent} />
                  <Text style={[styles.kicker, { color: accent }]}>{t(kicker ?? 'SENAI HUB')}</Text>
                </View>
                <Text accessibilityRole="header" style={styles.title}>{t(title)}</Text>
                <Text style={styles.description}>{t(description)}</Text>
                <View style={styles.heroMeta}>
                  <View style={styles.onlineDot} />
                  <Text style={styles.heroMetaText}>{t('Dados sincronizados · SENAI HUB MOBILE')}</Text>
                </View>
                {actionLabel ? (
                  <AppButton
                    label={actionLabel}
                    onPress={onActionPress}
                    disabled={!onActionPress}
                    accent={accent}
                    tone="dark"
                    style={styles.actionButton}
                    textStyle={styles.actionButtonText}
                  />
                ) : null}
              </View>
            </View>
          </Reveal>

          {isLoading ? (
            <View style={styles.loadingStack}>
              <Text accessibilityLiveRegion="polite" style={{ color: theme.textMuted }}>{t('Carregando registros...')}</Text>
              <SkeletonList count={4} />
            </View>
          ) : isEmpty && !listError ? null : (
            <Reveal delay={80}>
              {header}
              {listTitle ? (
                <SurfaceCard title={listTitle} subtitle={listSubtitle}>
                  {listError ? <FeedbackMessage variant="danger" message={listError} /> : null}
                </SurfaceCard>
              ) : listError ? (
                <FeedbackMessage variant="danger" message={listError} />
              ) : null}
            </Reveal>
          )}
        </>
      )}
      ListEmptyComponent={showEmpty ? (
        <View style={[styles.emptySurface, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <EmptyState title={t(emptyTitle)} description={t(emptyMessage)} />
        </View>
      ) : null}
      ListFooterComponent={!isLoading && !showEmpty && footer ? <View style={styles.footer}>{footer}</View> : null}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, paddingBottom: 38 },
  hero: {
    minHeight: 176,
    marginBottom: 16,
    overflow: 'hidden',
    borderRadius: radius.hero,
    backgroundColor: colors.navy,
    ...shadow.lg,
  },
  heroContent: { flex: 1, padding: 18, justifyContent: 'flex-end' },
  kickerPill: {
    alignSelf: 'flex-start',
    minHeight: 28,
    marginBottom: 10,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.13)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kicker: { fontSize: 12, fontWeight: '900', letterSpacing: 1.1, textTransform: 'uppercase' },
  title: { color: colors.white, fontSize: 26, lineHeight: 31, fontWeight: '900', letterSpacing: -0.8, maxWidth: 330 },
  description: { maxWidth: 560, color: 'rgba(255,255,255,0.82)', fontSize: 14, lineHeight: 20, marginTop: 6, fontWeight: '600' },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#86EFAC', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' },
  heroMetaText: { color: 'rgba(255,255,255,0.72)', fontSize: 12, fontWeight: '800', letterSpacing: 0.35 },
  actionButton: { alignSelf: 'flex-start', minHeight: 44, marginTop: 12, paddingHorizontal: 16 },
  actionButtonText: { fontSize: 13 },
  loadingStack: { gap: 12 },
  emptySurface: { minHeight: 220, borderRadius: radius.card, borderWidth: 1, ...shadow.sm },
  footer: { paddingTop: 10, paddingBottom: 6 },
});

import { useChatbotPageContext } from '@/hooks/useChatbotPageContext';
import type { PageAnalysis } from '@/lib/chatbotContext';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { AtmosphericGlow } from '@/components/common/AnimataPrimitives';
import { SkeletonCard } from '@/components/common/SkeletonCard';
import { Reveal } from '@/components/common/MotionPrimitives';
import { AppButton } from '@/components/common/VisualPrimitives';
import { GradientSurface, getAccentGradient } from '@/components/common/GradientSurface';
import { EmptyState } from '@/components/common/EmptyState';
import { colors } from '@/constants/colors';
import { radius, shadow } from '@/constants/designTokens';
import { useI18n } from '@/hooks/useI18n';
import { useThemeColors } from '@/hooks/useThemeColors';

interface ModuleScreenProps {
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
  heroVariant?: 'dashboard' | 'compact';
  showSyncMessage?: boolean;
  children?: ReactNode;
}

function resolveModuleAccent(title: string) {
  if (/safe|autoriza|portaria|aprova/i.test(title)) return colors.purple;
  if (/grid|chamado|tarefa|estoque|manuten/i.test(title)) return colors.orange;
  if (/connect|aluno|turma|curso|frequ|contrato|professor|empresa/i.test(title)) return colors.green;
  return colors.red;
}

export function ModuleScreen({
  analysis,
  title,
  description,
  kicker,
  actionLabel,
  onActionPress,
  tone = 'light',
  isLoading,
  isEmpty,
  emptyTitle = 'Nenhum registro encontrado',
  heroVariant = 'compact',
  showSyncMessage = true,
  children,
}: ModuleScreenProps) {
  useChatbotPageContext(title, analysis, Boolean(isLoading));
  const theme = useThemeColors();
  const { t } = useI18n();
  const dark = tone === 'dark' || theme.isDark;
  const accent = resolveModuleAccent(`${kicker ?? ''} ${title}`);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: dark ? theme.appBackground : colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Reveal>
        <View style={[styles.hero, heroVariant === 'dashboard' && styles.heroDashboard]}>
          <GradientSurface colors={getAccentGradient(accent)} />
          <AtmosphericGlow accent={accent} />
          <View style={[styles.heroContent, heroVariant === 'dashboard' && styles.heroContentDashboard]}>
            <View style={[styles.kickerPill, heroVariant === 'dashboard' && styles.kickerPillDashboard]}>
              <Sparkles size={12} color={accent} />
              <Text style={[styles.kicker, { color: accent }]}>{t(kicker ?? 'SENAI HUB')}</Text>
            </View>
            <Text accessibilityRole="header" style={[styles.title, heroVariant === 'dashboard' && styles.titleDashboard]}>{t(title)}</Text>
            <Text style={styles.description}>{t(description)}</Text>
            {showSyncMessage && !isLoading ? <View style={styles.heroMeta}>
              <View style={styles.onlineDot} />
              <Text style={styles.heroMetaText}>{t('Dados sincronizados · SENAI HUB MOBILE')}</Text>
            </View> : null}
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
          <SkeletonCard rows={3} />
          <SkeletonCard rows={2} />
          <SkeletonCard rows={4} />
        </View>
      ) : isEmpty ? (
        <View style={[styles.emptySurface, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <EmptyState title={emptyTitle} description="Os dados aparecerão após conectar o Supabase." />
        </View>
      ) : (
        <Reveal delay={80} style={styles.body}>{children}</Reveal>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, paddingBottom: 38 },
  hero: {
    minHeight: 176,
    marginBottom: 16,
    overflow: 'hidden',
    borderRadius: radius.hero,
    backgroundColor: colors.navy,
    ...shadow.lg,
  },
  heroDashboard: { minHeight: 224, marginBottom: 22 },
  heroContent: { flex: 1, padding: 18, justifyContent: 'flex-end' },
  heroContentDashboard: { padding: 22 },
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
  kickerPillDashboard: { marginBottom: 16 },
  kicker: { fontSize: 12, fontWeight: '900', letterSpacing: 1.1, textTransform: 'uppercase' },
  title: { color: colors.white, fontSize: 26, lineHeight: 31, fontWeight: '900', letterSpacing: -0.8, maxWidth: 330 },
  titleDashboard: { fontSize: 31, lineHeight: 35, letterSpacing: -1.2 },
  description: { maxWidth: 560, color: 'rgba(255,255,255,0.82)', fontSize: 14, lineHeight: 20, marginTop: 6, fontWeight: '600' },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#86EFAC', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' },
  heroMetaText: { color: 'rgba(255,255,255,0.72)', fontSize: 12, fontWeight: '800', letterSpacing: 0.35 },
  actionButton: { alignSelf: 'flex-start', minHeight: 44, marginTop: 12, paddingHorizontal: 16 },
  actionButtonText: { fontSize: 13 },
  body: { flex: 1 },
  loadingStack: { gap: 12 },
  emptySurface: { minHeight: 240, borderRadius: radius.card, borderWidth: 1, ...shadow.sm },
});

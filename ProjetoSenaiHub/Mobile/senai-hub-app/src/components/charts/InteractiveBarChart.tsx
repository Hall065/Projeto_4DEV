import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { BarChart3 } from 'lucide-react-native';
import { GradientSurface, getAccentGradient } from '@/components/common/GradientSurface';
import { colors } from '@/constants/colors';
import { chartPalette, radius, shadow, spacing } from '@/constants/designTokens';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useThemeColors } from '@/hooks/useThemeColors';
import { notifySelection } from '@/utils/feedback';
import type { ChartDatum } from './types';
import { useI18n } from '@/hooks/useI18n';
import { reportColors } from './reportColors';

interface InteractiveBarChartProps {
  data: ChartDatum[];
  formatValue?: (value: number) => string;
  tone?: 'light' | 'dark';
  variant?: 'report' | 'columns';
  reportTotal?: number;
}

function AnimatedBar({ percent, color, delay }: { percent: number; color: string; delay: number }) {
  const { shouldAnimate } = useMotionPreference();
  const progress = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;
  const target = percent > 0 ? Math.max(percent, 4) : 0;

  useEffect(() => {
    progress.stopAnimation();
    if (!shouldAnimate) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 620,
      delay,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, progress, shouldAnimate]);

  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', `${target}%`],
  });

  return (
    <Animated.View style={[styles.fill, { width }]}>
      <GradientSurface colors={getAccentGradient(color)} decorative={false} />
      <View style={styles.fillShine} />
    </Animated.View>
  );
}

export function InteractiveBarChart({
  data,
  formatValue = (value) => String(value),
  tone = 'light',
  variant,
  reportTotal,
}: InteractiveBarChartProps) {
  const { t } = useI18n();
  const theme = useThemeColors();
  const dark = tone === 'dark' || theme.isDark;
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const normalizedData = useMemo(
    () =>
      data.map((item, index) => ({
        ...item,
        value: Number.isFinite(item.value) ? Math.max(0, item.value) : 0,
        color: item.color ?? chartPalette[index % chartPalette.length],
      })),
    [data]
  );
  const maxValue = useMemo(() => Math.max(1, ...normalizedData.map((item) => item.value)), [normalizedData]);
  const total = useMemo(() => normalizedData.reduce((sum, item) => sum + item.value, 0), [normalizedData]);
  const selected = normalizedData.find((item) => item.label === selectedLabel) ?? normalizedData[0];

  const selectLabel = (label: string) => {
    setSelectedLabel(label);
    void notifySelection();
  };

  if (!normalizedData.length) {
    return <Text style={[styles.empty, { color: theme.textMuted }]}>{t('Nenhum dado para exibir.')}</Text>;
  }

  const selectedPercent = selected && total ? Math.round((selected.value / total) * 100) : 0;

  if (variant) {
    const palette = reportColors[dark ? 'dark' : 'light'];
    if (variant === 'columns') {
      return (
        <View style={styles.columnList}>
          {normalizedData.map((item) => (
            <View key={item.label} style={styles.columnItem}>
              <View aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.columnTrack, { borderBottomColor: palette.track }]}>
                <View style={[styles.columnFill, { height: `${item.value / maxValue * 100}%`, backgroundColor: palette.series }]} />
              </View>
              <Text style={[styles.reportMeta, { color: theme.textMuted }]}>{item.label}</Text>
              <Text style={[styles.reportValue, { color: theme.text }]}>{formatValue(item.value)}</Text>
            </View>
          ))}
        </View>
      );
    }
    const denominator = reportTotal ?? total;
    return (
      <View style={styles.reportRows}>
        {normalizedData.map((item) => {
          const percent = denominator ? Math.round(item.value / denominator * 100) : 0;
          return (
            <View key={item.label} style={styles.reportRow}>
              <View style={styles.reportHeader}>
                <Text style={[styles.reportLabel, { color: theme.text }]}>{item.label}</Text>
                <Text style={[styles.reportValue, { color: theme.text }]}>{formatValue(item.value)}</Text>
              </View>
              <View aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.reportTrack, { backgroundColor: palette.track }]}>
                <View style={[styles.fill, { width: `${item.value / maxValue * 100}%`, backgroundColor: palette.series }]} />
              </View>
              <Text style={[styles.reportMeta, { color: theme.textMuted }]}>{item.meta ?? `${percent}%`}</Text>
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={[styles.insight, { backgroundColor: dark ? theme.surface : colors.white, borderColor: theme.line }]}>
        <View style={[styles.insightIcon, { backgroundColor: selected.color }]}>
          <BarChart3 size={18} color={colors.white} />
        </View>
        <View style={styles.insightCopy}>
          <Text numberOfLines={1} style={[styles.insightLabel, { color: theme.textMuted }]}>{selected.label}</Text>
          <Text style={[styles.insightValue, { color: theme.text }]}>{formatValue(selected.value)}</Text>
        </View>
        <View style={[styles.percentBadge, { borderColor: selected.color }]}>
          <Text style={[styles.percentBadgeText, { color: selected.color }]}>{selectedPercent}%</Text>
        </View>
      </View>

      <View style={[styles.rows, { backgroundColor: dark ? theme.surface : colors.white, borderColor: theme.line }]}>
        {normalizedData.map((item, index) => {
          const active = selected.label === item.label;
          const widthPercent = item.value === 0 ? 0 : Math.round((item.value / maxValue) * 100);
          const percent = total ? Math.round((item.value / total) * 100) : 0;

          return (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              accessibilityLabel={`${item.label}: ${formatValue(item.value)}, ${percent}%`}
              accessibilityState={{ selected: active }}
              accessibilityValue={{ min: 0, max: maxValue, now: item.value, text: `${percent}%` }}
              onPress={() => selectLabel(item.label)}
              style={({ pressed }) => [
                styles.row,
                index > 0 && { borderTopColor: theme.line, borderTopWidth: 1 },
                active && { backgroundColor: dark ? theme.surfaceSoft : colors.panelSoft },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.rowHeader}>
                <View style={styles.labelWrap}>
                  <View style={[styles.rank, { backgroundColor: item.color }]}>
                    <Text style={styles.rankText}>{String(index + 1).padStart(2, '0')}</Text>
                  </View>
                  <Text numberOfLines={1} style={[styles.label, { color: theme.text }]}>{item.label}</Text>
                </View>
                <Text style={[styles.value, { color: item.color }]}>{formatValue(item.value)}</Text>
              </View>
              <View style={[styles.track, { backgroundColor: dark ? theme.surfaceSoft : '#E8EEF6' }]}>
                <AnimatedBar percent={widthPercent} color={item.color} delay={index * 70} />
              </View>
              {active ? (
                <Text style={[styles.meta, { color: theme.textMuted }]}>
                  {item.meta ?? `${percent}${t('% do total analisado')}`}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  columnList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  columnItem: { flexGrow: 1, flexBasis: 72, minWidth: 0, alignItems: 'center', gap: 5 },
  columnTrack: { height: 88, width: '100%', borderBottomWidth: 1, alignItems: 'center', justifyContent: 'flex-end' },
  columnFill: { width: '48%', maxWidth: 34, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  reportRows: { gap: spacing.md },
  reportRow: { gap: 6 },
  reportHeader: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: spacing.sm },
  reportLabel: { flexGrow: 1, flexShrink: 1, fontSize: 14, fontWeight: '600' },
  reportValue: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  reportTrack: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  reportMeta: { fontSize: 12 },
  wrap: { gap: spacing.md },
  insight: {
    minHeight: 72,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadow.sm,
  },
  insightIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  insightCopy: { flex: 1, minWidth: 0 },
  insightLabel: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  insightValue: { marginTop: 2, fontSize: 22, fontWeight: '900', letterSpacing: -0.6 },
  percentBadge: { minWidth: 54, height: 34, paddingHorizontal: 9, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  percentBadgeText: { fontSize: 12, fontWeight: '900' },
  rows: { borderRadius: radius.xl, borderWidth: 1, overflow: 'hidden' },
  row: { minHeight: 74, paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  pressed: { opacity: 0.8 },
  rowHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, marginBottom: 10 },
  labelWrap: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rank: { width: 28, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  rankText: { color: colors.white, fontSize: 12, fontWeight: '900' },
  label: { flex: 1, fontSize: 12, fontWeight: '900' },
  value: { fontSize: 13, fontWeight: '900' },
  track: { height: 12, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill, overflow: 'hidden' },
  fillShine: { position: 'absolute', left: 5, right: 5, top: 2, height: 2, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.38)' },
  meta: { marginTop: spacing.sm, fontSize: 12, fontWeight: '800' },
  empty: { fontSize: 12, fontWeight: '700' },
});

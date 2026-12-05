import { useId, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { GradientSurface, getAccentGradient } from '@/components/common/GradientSurface';
import { Reveal } from '@/components/common/MotionPrimitives';
import { colors } from '@/constants/colors';
import { chartPalette, radius, shadow, spacing } from '@/constants/designTokens';
import { useThemeColors } from '@/hooks/useThemeColors';
import { notifySelection } from '@/utils/feedback';
import type { ChartDatum } from './types';
import { useI18n } from '@/hooks/useI18n';

interface DonutStatusChartProps {
  data: ChartDatum[];
  size?: number;
  formatValue?: (value: number) => string;
  tone?: 'light' | 'dark';
}

interface Point {
  x: number;
  y: number;
}

function ellipsePoint(cx: number, cy: number, rx: number, ry: number, angle: number): Point {
  return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
}

function annulusSectorPath(
  cx: number,
  cy: number,
  outerX: number,
  outerY: number,
  innerX: number,
  innerY: number,
  start: number,
  end: number
) {
  const safeEnd = end - start >= Math.PI * 2 ? end - 0.0001 : end;
  const startOuter = ellipsePoint(cx, cy, outerX, outerY, start);
  const endOuter = ellipsePoint(cx, cy, outerX, outerY, safeEnd);
  const endInner = ellipsePoint(cx, cy, innerX, innerY, safeEnd);
  const startInner = ellipsePoint(cx, cy, innerX, innerY, start);
  const large = safeEnd - start > Math.PI ? 1 : 0;

  return [
    `M ${startOuter.x} ${startOuter.y}`,
    `A ${outerX} ${outerY} 0 ${large} 1 ${endOuter.x} ${endOuter.y}`,
    `L ${endInner.x} ${endInner.y}`,
    `A ${innerX} ${innerY} 0 ${large} 0 ${startInner.x} ${startInner.y}`,
    'Z',
  ].join(' ');
}

function darken(hex: string, factor = 0.58) {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return colors.navy;
  const channel = (start: number) => Math.round(parseInt(clean.slice(start, start + 2), 16) * factor).toString(16).padStart(2, '0');
  return `#${channel(0)}${channel(2)}${channel(4)}`;
}

export function DonutStatusChart({
  data,
  size = 176,
  formatValue = (value) => String(value),
  tone = 'light',
}: DonutStatusChartProps) {
  const { t } = useI18n();
  const theme = useThemeColors();
  const dark = tone === 'dark' || theme.isDark;
  const rawId = useId();
  const gradientRoot = `donut-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const visibleData = useMemo(
    () =>
      data
        .map((item, index) => ({
          ...item,
          value: Number.isFinite(item.value) ? Math.max(0, item.value) : 0,
          color: item.color ?? chartPalette[index % chartPalette.length],
        }))
        .filter((item) => item.value > 0),
    [data]
  );
  const total = useMemo(() => visibleData.reduce((sum, item) => sum + item.value, 0), [visibleData]);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const selected = visibleData.find((item) => item.label === selectedLabel) ?? visibleData[0];

  const arcs = useMemo(() => {
    let angle = -Math.PI / 2;
    return visibleData.map((item, index) => {
      const sweep = total ? (item.value / total) * Math.PI * 2 : 0;
      const arc = { ...item, index, start: angle, end: angle + sweep };
      angle += sweep;
      return arc;
    });
  }, [total, visibleData]);

  const selectLabel = (label: string) => {
    setSelectedLabel(label);
    void notifySelection();
  };

  if (!visibleData.length) {
    return <Text style={[styles.empty, { color: theme.textMuted }]}>{t('Nenhum dado para exibir.')}</Text>;
  }

  const centerX = 180;
  const centerY = 94;
  const outerX = Math.min(116, size * 0.66);
  const outerY = Math.min(52, size * 0.3);
  const innerX = outerX * 0.54;
  const innerY = outerY * 0.5;
  const depth = 13;
  const selectedPercent = total ? Math.round((selected.value / total) * 100) : 0;

  return (
    <View style={styles.wrap}>
      <Reveal>
        <View style={[styles.donutStage, { backgroundColor: dark ? theme.surface : colors.white, borderColor: theme.line }]}>
        <Svg
          width="100%"
          height={208}
          viewBox="0 0 360 208"
          accessible
          accessibilityLabel={`Distribuição. Total ${total}. ${visibleData.map((item) => `${item.label}: ${item.value}`).join(', ')}`}
        >
          <Defs>
            <RadialGradient id={`${gradientRoot}-floor`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={selected.color} stopOpacity={dark ? 0.28 : 0.16} />
              <Stop offset="1" stopColor={selected.color} stopOpacity={0} />
            </RadialGradient>
            {arcs.map((arc) => {
              const palette = getAccentGradient(arc.color);
              return (
                <LinearGradient key={`top-gradient-${arc.index}`} id={`${gradientRoot}-top-${arc.index}`} x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={palette[0]} />
                  <Stop offset="0.55" stopColor={palette[1]} />
                  <Stop offset="1" stopColor={palette[2]} />
                </LinearGradient>
              );
            })}
          </Defs>

          <Ellipse cx={centerX} cy={centerY + 52} rx={142} ry={32} fill={`url(#${gradientRoot}-floor)`} />
          <G opacity={0.9}>
            {arcs.map((arc) => (
              <Path
                key={`depth-${arc.index}`}
                d={annulusSectorPath(centerX, centerY + depth, outerX, outerY, innerX, innerY, arc.start, arc.end)}
                fill={darken(arc.color)}
              />
            ))}
          </G>
          {arcs.map((arc) => (
            <Path
              key={`top-${arc.index}`}
              d={annulusSectorPath(centerX, centerY, outerX, outerY, innerX, innerY, arc.start, arc.end)}
              fill={`url(#${gradientRoot}-top-${arc.index})`}
              stroke="rgba(255,255,255,0.72)"
              strokeWidth={1.2}
              onPress={() => selectLabel(arc.label)}
            />
          ))}
          <SvgText x={centerX} y={centerY - 1} textAnchor="middle" fill={dark ? colors.white : colors.navy} fontSize={23} fontWeight="900">
            {formatValue(total)}
          </SvgText>
          <SvgText x={centerX} y={centerY + 17} textAnchor="middle" fill={theme.textMuted} fontSize={12} fontWeight="800">
            {t('Total').toUpperCase()}
          </SvgText>
        </Svg>

        <View style={[styles.focusCard, { borderColor: selected.color, backgroundColor: dark ? theme.surfaceSoft : colors.panelSoft }]}>
          <View style={[styles.focusDot, { backgroundColor: selected.color }]} />
          <View style={styles.focusCopy}>
            <Text numberOfLines={1} style={[styles.focusLabel, { color: theme.text }]}>{selected.label}</Text>
            <Text style={[styles.focusHint, { color: theme.textMuted }]}>{formatValue(selected.value)} / {formatValue(total)}</Text>
          </View>
          <Text style={[styles.focusPercent, { color: selected.color }]}>{selectedPercent}%</Text>
        </View>
        </View>
      </Reveal>

      <Reveal delay={80} style={styles.legendGrid}>
        {visibleData.map((item) => {
          const active = selected.label === item.label;
          const percent = total ? Math.round((item.value / total) * 100) : 0;
          return (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              accessibilityLabel={`${item.label}: ${formatValue(item.value)}, ${percent}%`}
              accessibilityState={{ selected: active }}
              accessibilityValue={{ min: 0, max: total, now: item.value, text: `${percent}%` }}
              onPress={() => selectLabel(item.label)}
              style={({ pressed }) => [
                styles.legendCard,
                { borderColor: active ? item.color : theme.line, backgroundColor: dark ? theme.surface : colors.white },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.legendHeader}>
                <GradientSurface colors={getAccentGradient(item.color)} decorative={false} />
                <Text numberOfLines={2} style={styles.legendLabel}>{item.label}</Text>
              </View>
              <View style={styles.legendBody}>
                <Text style={[styles.legendValue, { color: theme.text }]}>{formatValue(item.value)}</Text>
                <Text style={[styles.legendPercent, { color: item.color }]}>{percent}%</Text>
              </View>
            </Pressable>
          );
        })}
      </Reveal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  donutStage: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.md, paddingTop: 2, ...shadow.sm },
  focusCard: { minHeight: 58, marginTop: -9, borderRadius: radius.lg, borderWidth: 1, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  focusDot: { width: 10, height: 10, borderRadius: radius.pill },
  focusCopy: { flex: 1, minWidth: 0 },
  focusLabel: { fontSize: 12, fontWeight: '900' },
  focusHint: { marginTop: 2, fontSize: 12, fontWeight: '700' },
  focusPercent: { fontSize: 18, fontWeight: '900', letterSpacing: -0.5 },
  legendGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  legendCard: { width: '48%', minHeight: 82, borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden', ...shadow.sm },
  legendHeader: { minHeight: 38, paddingHorizontal: 10, paddingVertical: 7, justifyContent: 'center', overflow: 'hidden' },
  legendLabel: { color: colors.white, fontSize: 12, lineHeight: 16, fontWeight: '900' },
  legendBody: { minHeight: 38, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  legendValue: { fontSize: 13, fontWeight: '900' },
  legendPercent: { fontSize: 12, fontWeight: '900' },
  pressed: { opacity: 0.8 },
  empty: { fontSize: 12, fontWeight: '700' },
});

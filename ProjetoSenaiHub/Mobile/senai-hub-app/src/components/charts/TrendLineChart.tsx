import { useEffect, useId, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { TrendingUp } from 'lucide-react-native';
import { GradientSurface, getAccentGradient } from '@/components/common/GradientSurface';
import { Reveal } from '@/components/common/MotionPrimitives';
import { colors } from '@/constants/colors';
import { radius, shadow, spacing } from '@/constants/designTokens';
import { useThemeColors } from '@/hooks/useThemeColors';
import { notifySelection } from '@/utils/feedback';
import type { TimeSeriesDatum } from './types';
import { useI18n } from '@/hooks/useI18n';
import { reportColors } from './reportColors';

interface TrendLineChartProps {
  data: TimeSeriesDatum[];
  color?: string;
  formatValue?: (value: number) => string;
  tone?: 'light' | 'dark';
  variant?: 'report';
}

interface ChartPoint extends TimeSeriesDatum {
  x: number;
  y: number;
}

function smoothPath(points: ChartPoint[]) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  return points.slice(1).reduce((path, point, index) => {
    const previous = points[index];
    const controlX = (previous.x + point.x) / 2;
    return `${path} C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`;
  }, `M ${points[0].x} ${points[0].y}`);
}

export function TrendLineChart({
  data,
  color = colors.blue,
  formatValue = (value) => String(value),
  tone = 'light',
  variant,
}: TrendLineChartProps) {
  const { t } = useI18n();
  const theme = useThemeColors();
  const dark = tone === 'dark' || theme.isDark;
  const rawId = useId();
  const gradientId = `area-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const normalizedData = useMemo(
    () => data.map((item) => ({ ...item, value: Number.isFinite(item.value) ? Math.max(0, item.value) : 0 })),
    [data]
  );
  const [selectedIndex, setSelectedIndex] = useState(Math.max(0, normalizedData.length - 1));

  useEffect(() => {
    setSelectedIndex(Math.max(0, normalizedData.length - 1));
  }, [normalizedData.length]);

  const chart = useMemo(() => {
    const width = 360;
    const height = 210;
    const left = 24;
    const right = 14;
    const top = 22;
    const bottom = 40;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const max = Math.max(1, ...normalizedData.map((item) => item.value));
    const step = normalizedData.length > 1 ? plotWidth / (normalizedData.length - 1) : 0;
    const points: ChartPoint[] = normalizedData.map((item, index) => ({
      ...item,
      x: normalizedData.length > 1 ? left + index * step : left + plotWidth / 2,
      y: top + plotHeight - (item.value / max) * plotHeight,
    }));
    const line = smoothPath(points);
    const baseline = top + plotHeight;
    const area = points.length ? `${line} L ${points[points.length - 1].x} ${baseline} L ${points[0].x} ${baseline} Z` : '';
    return { width, height, left, right, top, bottom, plotHeight, baseline, max, points, line, area };
  }, [normalizedData]);

  if (!normalizedData.length) {
    return <Text style={[styles.empty, { color: theme.textMuted }]}>{t('Nenhum dado para exibir.')}</Text>;
  }

  if (variant === 'report') {
    const palette = reportColors[dark ? 'dark' : 'light'];
    return (
      <View style={styles.wrap}>
        <View aria-hidden importantForAccessibility="no-hide-descendants">
          <Svg width="100%" height={150} viewBox={`0 0 ${chart.width} ${chart.height - 24}`}>
            {[0, 0.5, 1].map((position) => {
              const y = chart.top + chart.plotHeight * position;
              return <Line key={position} x1={chart.left} x2={chart.width - chart.right} y1={y} y2={y} stroke={theme.line} />;
            })}
            {chart.points.slice(1).map((point, index) => {
              const previous = chart.points[index];
              const gap = point.dateKey && previous.dateKey
                ? Date.parse(point.dateKey) - Date.parse(previous.dateKey) > 86_400_000
                : false;
              return (
                <Line key={index} x1={previous.x} y1={previous.y} x2={point.x} y2={point.y}
                  stroke={palette.series} strokeWidth={3} strokeLinecap="round" strokeDasharray={gap ? '4 5' : undefined} />
              );
            })}
            {chart.points.map((point, index) => (
              <Circle key={index} cx={point.x} cy={point.y} r={4.5} fill={theme.surface} stroke={palette.series} strokeWidth={2.5} />
            ))}
          </Svg>
        </View>
        <View style={styles.reportValues}>
          {normalizedData.map((item, index) => (
            <View key={`${item.label}-${index}`} style={[styles.reportPoint, { borderColor: theme.line }]}>
              <Text style={[styles.reportDate, { color: theme.textMuted }]}>{item.label}</Text>
              <Text style={[styles.reportValue, { color: theme.text }]}>{formatValue(item.value)}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  const selected = normalizedData[selectedIndex] ?? normalizedData[normalizedData.length - 1];
  const first = normalizedData[0]?.value ?? 0;
  const delta = selected.value - first;
  const selectIndex = (index: number) => {
    setSelectedIndex(index);
    void notifySelection();
  };
  const palette = getAccentGradient(color);

  return (
    <View style={styles.wrap}>
      <Reveal>
        <View style={[styles.chartStage, { backgroundColor: dark ? theme.surface : colors.white, borderColor: theme.line }]}>
        <Svg
          width="100%"
          height={chart.height}
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          accessible
          accessibilityLabel={normalizedData.map((item) => `${item.label}: ${formatValue(item.value)}`).join(', ')}
        >
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={palette[0]} stopOpacity={0.48} />
              <Stop offset="0.6" stopColor={palette[1]} stopOpacity={0.18} />
              <Stop offset="1" stopColor={palette[2]} stopOpacity={0.015} />
            </LinearGradient>
          </Defs>

          {[0, 0.33, 0.66, 1].map((position, index) => {
            const y = chart.top + chart.plotHeight * position;
            return (
              <Line key={`grid-${index}`} x1={chart.left} x2={chart.width - chart.right} y1={y} y2={y} stroke={theme.line} strokeWidth={1} strokeDasharray="5 6" />
            );
          })}
          <Path d={chart.area} fill={`url(#${gradientId})`} />
          <Path d={chart.line} fill="none" stroke={color} strokeWidth={8} strokeOpacity={0.11} strokeLinecap="round" strokeLinejoin="round" />
          <Path d={chart.line} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />

          {chart.points.map((point, index) => {
            const active = index === selectedIndex;
            const showLabel = normalizedData.length <= 6 || index === 0 || index === normalizedData.length - 1;
            return (
              <G key={`point-wrap-${point.label}-${index}`}>
                {active ? <Circle cx={point.x} cy={point.y} r={9} fill={color} opacity={0.18} /> : null}
                <Circle
                  cx={point.x}
                  cy={point.y}
                  r={active ? 5.5 : 4}
                  fill={active ? color : colors.white}
                  stroke={color}
                  strokeWidth={2.5}
                  onPress={() => selectIndex(index)}
                />
                {showLabel ? (
                  <SvgText x={point.x} y={chart.height - 13} textAnchor="middle" fill={theme.textMuted} fontSize={9} fontWeight="700">
                    {point.label.length > 8 ? `${point.label.slice(0, 7)}…` : point.label}
                  </SvgText>
                ) : null}
              </G>
            );
          })}
        </Svg>

        <View style={styles.touchLayer} pointerEvents="box-none">
          {normalizedData.map((point, index) => (
            <Pressable
              key={`touch-${point.label}-${index}`}
              accessibilityRole="radio"
              accessibilityState={{ selected: index === selectedIndex }}
              accessibilityLabel={`${point.label}: ${formatValue(point.value)}`}
              onPress={() => selectIndex(index)}
              style={styles.touchPoint}
            />
          ))}
        </View>
        </View>
      </Reveal>

      <Reveal delay={80}>
        <View style={styles.insight}>
          <GradientSurface colors={getAccentGradient(color)} />
          <View style={styles.insightIcon}>
            <TrendingUp size={19} color={colors.white} />
          </View>
          <View style={styles.insightCopy}>
            <Text numberOfLines={1} style={styles.insightLabel}>{selected.label}</Text>
            <Text style={styles.insightValue}>{formatValue(selected.value)}</Text>
          </View>
          <View style={styles.deltaBadge}>
            <Text style={styles.deltaText}>{delta > 0 ? '+' : ''}{formatValue(delta)}</Text>
          </View>
        </View>
      </Reveal>
    </View>
  );
}

const styles = StyleSheet.create({
  reportValues: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  reportPoint: { flexGrow: 1, flexBasis: 60, borderTopWidth: 1, paddingTop: spacing.sm, alignItems: 'center', gap: 3 },
  reportDate: { fontSize: 12 },
  reportValue: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  wrap: { gap: spacing.md },
  chartStage: { minHeight: 210, borderRadius: radius.xl, borderWidth: 1, overflow: 'hidden', ...shadow.sm },
  touchLayer: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', paddingLeft: 12, paddingRight: 8, paddingTop: 12, paddingBottom: 34 },
  touchPoint: { flex: 1 },
  insight: { minHeight: 76, borderRadius: radius.xl, padding: spacing.md, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: spacing.md, ...shadow.md },
  insightIcon: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  insightCopy: { flex: 1, minWidth: 0 },
  insightLabel: { color: 'rgba(255,255,255,0.84)', fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  insightValue: { marginTop: 2, color: colors.white, fontSize: 23, fontWeight: '900', letterSpacing: -0.6 },
  deltaBadge: { minWidth: 52, minHeight: 34, borderRadius: radius.md, paddingHorizontal: 8, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  deltaText: { color: colors.white, fontSize: 12, fontWeight: '900' },
  empty: { fontSize: 12, fontWeight: '700' },
});

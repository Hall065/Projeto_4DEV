import { StyleSheet, Text, View } from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { reportColors } from './reportColors';
import type { ChartDatum } from './types';

export function StatusCompositionChart({ data }: { data: ChartDatum[] }) {
  const theme = useThemeColors();
  const palette = reportColors[theme.isDark ? 'dark' : 'light'];
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (!total) return null;

  return (
    <View style={styles.wrap}>
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={styles.track}>
        {data.filter((item) => item.value > 0).map((item) => (
          <View key={item.label} style={{ flex: item.value, backgroundColor: item.color ?? palette.series }} />
        ))}
      </View>
      {data.map((item) => (
        <View key={item.label} style={styles.row}>
          <View aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.swatch, { backgroundColor: item.color ?? palette.series }]} />
          <Text style={[styles.label, { color: theme.text }]}>{item.label}</Text>
          <Text style={[styles.value, { color: theme.text }]}>{item.value} · {Math.round(item.value / total * 100)}%</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  track: { height: 14, borderRadius: 7, overflow: 'hidden', flexDirection: 'row', gap: 2, marginBottom: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  swatch: { width: 10, height: 10, borderRadius: 2 },
  label: { flexGrow: 1, flexShrink: 1, fontSize: 14 },
  value: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
});

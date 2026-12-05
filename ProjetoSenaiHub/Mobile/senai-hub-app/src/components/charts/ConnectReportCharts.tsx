import { useMemo, useState, type KeyboardEvent } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { useI18n } from '@/hooks/useI18n';
import { useThemeColors } from '@/hooks/useThemeColors';
import { buildAttendanceReport } from '@/utils/attendanceReport';
import { InteractiveBarChart } from './InteractiveBarChart';
import { reportColors } from './reportColors';
import { ReportTransition } from './ReportTransition';
import type { ChartDatum } from './types';

const periods = [7, 30, 90] as const;
const plot = { left: 38, right: 304, top: 12, bottom: 117 };

function Choice({ label, active, onPress, disabled = false }: { label: string; active: boolean; onPress: () => void; disabled?: boolean }) {
  const theme = useThemeColors();
  const palette = reportColors[theme.isDark ? 'dark' : 'light'];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        { borderColor: active ? palette.series : theme.line, backgroundColor: active ? theme.surfaceSoft : theme.surface },
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      <Text style={{ color: theme.text, fontWeight: active ? '700' : '500' }}>{label}</Text>
    </Pressable>
  );
}

export function AttendanceReportChart({ records }: { records: Parameters<typeof buildAttendanceReport>[0] }) {
  const { t } = useI18n();
  const theme = useThemeColors();
  const palette = reportColors[theme.isDark ? 'dark' : 'light'];
  const [period, setPeriod] = useState<(typeof periods)[number]>(7);
  const [metric, setMetric] = useState<'records' | 'rate'>('records');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showDates, setShowDates] = useState(false);
  const days = useMemo(() => buildAttendanceReport(records, period), [records, period]);
  const selectedIndex = days.findIndex((day) => day.key === selectedDate);
  const index = selectedIndex >= 0 ? selectedIndex : days.length - 1;
  const selected = days[index];
  const maximum = metric === 'rate' ? 100 : Math.max(2, Math.ceil(Math.max(0, ...days.map((day) => day.records ?? 0)) / 2) * 2);
  const x = (i: number) => plot.left + i * (plot.right - plot.left) / Math.max(1, days.length - 1);
  const y = (value: number) => plot.bottom - value / maximum * (plot.bottom - plot.top);
  const format = (value: number) => metric === 'rate' ? `${Math.round(value)}%` : String(value);
  const datum = (day: (typeof days)[number]) => {
    const value = day[metric];
    return value === null ? t('Sem dados') : format(value);
  };
  const move = (offset: number) => {
    const next = days[index + offset];
    if (next) setSelectedDate(next.key);
  };
  const keyboard = Platform.OS === 'web' ? {
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (selectedDate || showDates)) {
        event.preventDefault();
        setSelectedDate(null);
        setShowDates(false);
      }
    },
  } : {};

  if (!selected) return <Text style={{ color: theme.textMuted }}>{t('Nenhum lançamento com data válida.')}</Text>;

  let previousHasValue = false;
  const line = days.map((day, i) => {
    const value = day[metric];
    const command = previousHasValue ? 'L' : 'M';
    previousHasValue = value !== null;
    return value === null ? '' : `${command} ${x(i)} ${y(value)}`;
  }).join(' ');
  const visibleValues = days.filter((day) => day[metric] !== null).length;
  const selectedValue = selected[metric];

  return (
    <View style={styles.group} {...keyboard}>
      <View style={styles.choices}>
        {periods.map((days) => (
          <Choice key={days} label={`${days} ${t('dias')}`} active={period === days} onPress={() => { setPeriod(days); setSelectedDate(null); }} />
        ))}
      </View>
      <View style={styles.choices}>
        <Choice label={t('Lançamentos')} active={metric === 'records'} onPress={() => setMetric('records')} />
        <Choice label={t('Taxa de presença')} active={metric === 'rate'} onPress={() => setMetric('rate')} />
      </View>
      <Text style={{ color: theme.textMuted }}>
        {days[0].label} – {days[days.length - 1].label} · {t('Recorte dos registros carregados')}
      </Text>
      {visibleValues ? (
        <ReportTransition revision={`${period}:${metric}:${days[days.length - 1].key}`}>
          <View aria-hidden importantForAccessibility="no-hide-descendants">
            <Svg width="100%" height={152} viewBox="0 0 320 132">
              {[0, maximum / 2, maximum].map((tick) => (
                <Line key={tick} x1={plot.left} x2={plot.right} y1={y(tick)} y2={y(tick)} stroke={theme.line} />
              ))}
              {[0, maximum / 2, maximum].map((tick) => (
                <SvgText key={tick} x={plot.left - 5} y={y(tick) + 3} textAnchor="end" fontSize={9} fill={theme.textMuted}>{format(tick)}</SvgText>
              ))}
              <Path d={line} fill="none" stroke={palette.series} strokeWidth={2.5} />
              {days.map((day, i) => {
                const value = day[metric];
                return value === null ? null : <Circle key={day.key} cx={x(i)} cy={y(value)} r={period === 90 ? 1.5 : 2.5} fill={palette.series} />;
              })}
              <Line x1={x(index)} x2={x(index)} y1={plot.top} y2={plot.bottom} stroke={palette.muted} strokeDasharray="3 4" />
              {selectedValue !== null && <Circle cx={x(index)} cy={y(selectedValue)} r={4.5} fill={palette.series} />}
            </Svg>
          </View>
        </ReportTransition>
      ) : <Text style={{ color: theme.textMuted }}>{t('Sem dados para este indicador.')}</Text>}
      <View style={styles.choices}>
        <Choice label={t('Dia anterior')} active={false} disabled={index <= 0} onPress={() => move(-1)} />
        <Choice label={t('Próximo dia')} active={false} disabled={index >= days.length - 1} onPress={() => move(1)} />
      </View>
      <View accessibilityLiveRegion="polite" aria-live="polite" style={[styles.detail, { borderColor: theme.line }]}>
        <Text style={[styles.value, { color: theme.text }]}>{selected.label} · {datum(selected)}</Text>
        <Text style={{ color: theme.textMuted }}>
          {selected.records === null ? t('Nenhum lançamento nesta data.') : `${selected.present} ${t('presenças')} · ${selected.classified}/${selected.records} ${t('registros classificados')}`}
        </Text>
      </View>
      <Choice label={t(showDates ? 'Ocultar dados por dia' : 'Ver dados por dia')} active={showDates} onPress={() => setShowDates(!showDates)} />
      {showDates && days.map((day) => (
        <Choice key={day.key} label={`${day.label} · ${datum(day)}`} active={day.key === selected.key} onPress={() => setSelectedDate(day.key)} />
      ))}
    </View>
  );
}

export function CourseRankingChart({ data }: { data: ChartDatum[] }) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? data : data.slice(0, 5);
  return (
    <View style={styles.group}>
      <ReportTransition revision={expanded ? 'all' : 'top-five'}>
        <InteractiveBarChart data={visible} variant="report" reportTotal={data.reduce((sum, item) => sum + item.value, 0)} />
      </ReportTransition>
      {data.length > 5 && <Choice label={t(expanded ? 'Mostrar 5 cursos' : 'Ver todos os cursos')} active={expanded} onPress={() => setExpanded(!expanded)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderRadius: 8 },
  detail: { gap: 4, borderWidth: 1, borderRadius: 10, padding: 10 },
  value: { fontWeight: '700', fontVariant: ['tabular-nums'] },
});

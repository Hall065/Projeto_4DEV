import { lazy, Suspense } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@/hooks/useI18n';
import { useThemeColors } from '@/hooks/useThemeColors';
import type { CampusMap3DContainerProps } from './CampusMap3D';

const LazyCampusMap = lazy(() =>
  import('./CampusMap3D').then((module) => ({ default: module.CampusMap3DContainer }))
);

export function LazyCampusMap3DContainer(props: CampusMap3DContainerProps) {
  const { t } = useI18n();
  const theme = useThemeColors();
  const fallback = props.fallback ?? (
    <View
      accessible
      accessibilityLabel={t('Carregando mapa 3D...')}
      style={[
        styles.fallback,
        {
          minHeight: props.minHeight ?? 380,
          backgroundColor: theme.surfaceSoft,
          borderColor: theme.line,
        },
      ]}
    >
      <ActivityIndicator color={theme.textMuted} />
      <Text style={[styles.label, { color: theme.textMuted }]}>{t('Carregando mapa 3D...')}</Text>
    </View>
  );

  return (
    <Suspense fallback={fallback}>
      <LazyCampusMap {...props} />
    </Suspense>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
  },
  label: { fontSize: 12, fontWeight: '700' },
});

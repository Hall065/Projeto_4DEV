import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { colors } from '@/constants/colors';
import { motion, radius, spacing } from '@/constants/designTokens';
import { useI18n } from '@/hooks/useI18n';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useThemeColors } from '@/hooks/useThemeColors';

export interface TimelineItem {
  id: string;
  title: string;
  description?: string;
  date?: string;
  status?: 'complete' | 'active' | 'pending';
  accent?: string;
}

export function MotionTimeline({ items }: { items: TimelineItem[] }) {
  const theme = useThemeColors();
  const { t } = useI18n();
  const { shouldAnimate } = useMotionPreference();
  const progress = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;

  useEffect(() => {
    progress.stopAnimation();
    progress.setValue(shouldAnimate ? 0 : 1);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: shouldAnimate ? motion.slow : 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [items, progress, shouldAnimate]);

  return (
    <View accessibilityRole="list" style={styles.timeline}>
      {items.map((item, index) => {
        const accent = item.accent ?? colors.blue;
        const complete = item.status === 'complete';
        const reached = complete || item.status === 'active';
        return (
          <Animated.View
            key={item.id}
            accessibilityRole="summary"
            style={[
              styles.item,
              {
                opacity: progress,
                transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8 + index * 2, 0] }) }],
              },
            ]}
          >
            <View style={styles.track}>
              <View
                style={[
                  styles.dot,
                  {
                    borderColor: reached ? accent : theme.line,
                    backgroundColor: reached ? accent : theme.surface,
                  },
                ]}
              >
                {complete ? <Check size={11} color={colors.white} strokeWidth={3} /> : null}
              </View>
              {index < items.length - 1 ? (
                <View style={[styles.line, { backgroundColor: complete ? accent : theme.line }]} />
              ) : null}
            </View>
            <View style={[styles.card, { backgroundColor: theme.surfaceSoft, borderColor: reached ? accent : theme.line }]}>
              <View style={styles.heading}>
                <Text style={[styles.title, { color: theme.text }]}>{t(item.title)}</Text>
                {item.date ? <Text style={[styles.date, { color: theme.textMuted }]}>{item.date}</Text> : null}
              </View>
              {item.description ? (
                <Text style={[styles.description, { color: theme.textMuted }]}>{t(item.description)}</Text>
              ) : null}
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  timeline: { gap: 0 },
  item: { minHeight: 70, flexDirection: 'row', gap: spacing.md },
  track: { width: 22, alignItems: 'center' },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  line: { width: 2, flex: 1, minHeight: 44 },
  card: { flex: 1, minWidth: 0, alignSelf: 'flex-start', borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  heading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  title: { flex: 1, minWidth: 0, fontSize: 12, fontWeight: '900' },
  date: { fontSize: 10, fontWeight: '700' },
  description: { marginTop: 4, fontSize: 11, lineHeight: 16, fontWeight: '600' },
});

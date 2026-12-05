import { useEffect, useRef } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, ArrowUpRight, BarChart3, CheckSquare2, Clock3, Route, Search, ShieldCheck, Sparkles, UsersRound } from 'lucide-react-native';
import { AnimataPressable } from '@/components/common/AnimataPrimitives';
import { nexusTheme } from '@/constants/nexusTheme';
import { useI18n } from '@/hooks/useI18n';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import type { AssistantSuggestion } from '@/lib/chatbotContext';

function SuggestionIcon({ name }: { name: string }) {
  const props = { size: 16, color: nexusTheme.purpleLight };
  if (name === 'alert') return <AlertTriangle {...props} />;
  if (name === 'chart') return <BarChart3 {...props} />;
  if (name === 'checklist') return <CheckSquare2 {...props} />;
  if (name === 'clock') return <Clock3 {...props} />;
  if (name === 'route') return <Route {...props} />;
  if (name === 'search') return <Search {...props} />;
  if (name === 'shield') return <ShieldCheck {...props} />;
  if (name === 'users') return <UsersRound {...props} />;
  return <Sparkles {...props} />;
}

export function QuickSuggestionRail({
  suggestions,
  disabled,
  onSelect,
}: {
  suggestions: AssistantSuggestion[];
  disabled?: boolean;
  onSelect: (suggestion: AssistantSuggestion) => void;
}) {
  const { t } = useI18n();
  const { shouldAnimate } = useMotionPreference();
  const reveal = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    reveal.setValue(shouldAnimate ? 0 : 1);
    const animation = Animated.timing(reveal, {
      toValue: 1,
      duration: shouldAnimate ? 360 : 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [reveal, shouldAnimate, suggestions]);

  if (!suggestions.length) return null;
  return (
    <View style={styles.wrap}>
      <View style={styles.heading}>
        <View style={styles.headingIcon}><Sparkles size={13} color={nexusTheme.purpleLight} /></View>
        <View>
          <Text style={styles.eyebrow}>{t('ATALHOS INTELIGENTES')}</Text>
          <Text style={styles.helper}>{t('Escolha uma ação para começar mais rápido')}</Text>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        {suggestions.map((suggestion, index) => (
          <Animated.View
            key={suggestion.id}
            style={{
              opacity: reveal,
              transform: [{ translateX: reveal.interpolate({ inputRange: [0, 1], outputRange: [16 + index * 4, 0] }) }],
            }}
          >
            <AnimataPressable
              accessibilityRole="button"
              accessibilityLabel={`${t(suggestion.label)}, ${suggestion.estimated_seconds} ${t('segundos estimados')}`}
              accessibilityState={{ disabled }}
              disabled={disabled}
              rippleColor={nexusTheme.violetGlow}
              style={styles.card}
              onPress={() => onSelect(suggestion)}
            >
              <View style={styles.cardTop}>
                <View style={styles.icon}><SuggestionIcon name={suggestion.icon} /></View>
                <ArrowUpRight size={14} color={nexusTheme.textSubtle} />
              </View>
              <Text style={styles.label}>{t(suggestion.label)}</Text>
              <Text style={styles.time}>~{suggestion.estimated_seconds}s</Text>
            </AnimataPressable>
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: 9 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headingIcon: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: nexusTheme.violetSoft, borderWidth: 1, borderColor: nexusTheme.lineStrong },
  eyebrow: { color: nexusTheme.purpleLight, fontSize: 8, fontWeight: '900', letterSpacing: 1.05 },
  helper: { color: nexusTheme.textSubtle, fontSize: 9, fontWeight: '600', marginTop: 1 },
  rail: { gap: 9, paddingRight: 4 },
  card: { width: 154, minHeight: 112, borderRadius: 17, borderWidth: 1, borderColor: nexusTheme.line, backgroundColor: nexusTheme.surfaceRaised, padding: 11, gap: 8 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  icon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: nexusTheme.violetSoft, borderWidth: 1, borderColor: nexusTheme.lineStrong },
  label: { flex: 1, color: nexusTheme.text, fontSize: 12, lineHeight: 16, fontWeight: '800' },
  time: { color: nexusTheme.textSubtle, fontSize: 9, fontWeight: '700' },
});

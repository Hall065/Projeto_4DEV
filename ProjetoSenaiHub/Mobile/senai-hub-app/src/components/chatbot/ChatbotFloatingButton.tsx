import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { ListChecks, Search, Sparkles, WandSparkles, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimataPressable } from '@/components/common/AnimataPrimitives';
import { NexusAvatar } from '@/components/chatbot/NexusAvatar';
import { motion } from '@/constants/designTokens';
import { nexusTheme } from '@/constants/nexusTheme';
import { useI18n } from '@/hooks/useI18n';
import { useMotionPreference } from '@/hooks/useMotionPreference';

interface ChatbotFloatingButtonProps {
  onPress: () => void;
  onQuickAction: (draft: string) => void;
}

interface QuickAction {
  label: string;
  prompt: string;
  icon: ReactNode;
}

export function ChatbotFloatingButton({ onPress, onQuickAction }: ChatbotFloatingButtonProps) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { shouldAnimate } = useMotionPreference();
  const [expanded, setExpanded] = useState(false);
  const entrance = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;
  const float = useRef(new Animated.Value(0)).current;
  const dial = useRef(new Animated.Value(0)).current;

  const quickActions: QuickAction[] = [
    {
      label: 'Analisar esta tela',
      prompt: 'Analise esta página e destaque os dados mais importantes, riscos e próximos passos.',
      icon: <Search size={15} color={nexusTheme.purpleLight} />,
    },
    {
      label: 'Identificar gargalos',
      prompt: 'Identifique os principais gargalos desta página e priorize o que precisa de atenção.',
      icon: <ListChecks size={15} color={nexusTheme.purpleLight} />,
    },
    {
      label: 'Criar plano de ação',
      prompt: 'Crie um plano de ação objetivo para esta página, com prioridades, responsáveis sugeridos e critérios de sucesso.',
      icon: <WandSparkles size={15} color={nexusTheme.purpleLight} />,
    },
  ];

  useEffect(() => {
    const intro = Animated.spring(entrance, {
      toValue: 1,
      friction: 8,
      tension: 70,
      useNativeDriver: true,
    });
    intro.start();
    if (!shouldAnimate) return () => intro.stop();
    const idle = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 2100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 2100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    idle.start();
    return () => { intro.stop(); idle.stop(); };
  }, [entrance, float, shouldAnimate]);

  useEffect(() => {
    dial.stopAnimation();
    dial.setValue(shouldAnimate && expanded ? 0 : expanded ? 1 : 0);
    if (!expanded) return;
    const animation = Animated.timing(dial, {
      toValue: 1,
      duration: shouldAnimate ? motion.base : 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [dial, expanded, shouldAnimate]);

  const handlePrimaryPress = () => {
    setExpanded(false);
    onPress();
  };

  const handleQuickAction = (prompt: string) => {
    setExpanded(false);
    onQuickAction(t(prompt));
  };

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          styles.buttonPosition,
          {
            bottom: Math.max(insets.bottom + 72, 84),
            opacity: entrance,
            transform: [
              { translateY: Animated.add(entrance.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }), float.interpolate({ inputRange: [0, 1], outputRange: [0, -4] })) },
              { scale: entrance.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] }) },
            ],
          },
        ]}
      >
        {expanded ? (
          <Animated.View
            accessibilityRole="menu"
            style={[
              styles.quickActions,
              {
                opacity: dial,
                transform: [
                  { translateY: dial.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) },
                  { scale: dial.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
                ],
              },
            ]}
          >
            {quickActions.map((action, index) => (
              <Animated.View
                key={action.label}
                style={{ transform: [{ translateY: dial.interpolate({ inputRange: [0, 1], outputRange: [8 + index * 4, 0] }) }] }}
              >
                <AnimataPressable
                  accessibilityRole="menuitem"
                  accessibilityLabel={t(action.label)}
                  wrapperStyle={styles.quickActionWrapper}
                  rippleColor={nexusTheme.violetGlow}
                  style={styles.quickAction}
                  onPress={() => handleQuickAction(action.prompt)}
                >
                  <View style={styles.quickActionIcon}>{action.icon}</View>
                  <Text style={styles.quickActionLabel}>{t(action.label)}</Text>
                </AnimataPressable>
              </Animated.View>
            ))}
          </Animated.View>
        ) : null}

        <View style={styles.mainRow}>
          <AnimataPressable
            accessibilityRole="button"
            accessibilityLabel={t('Abrir Nexus, copiloto do SENAI HUB')}
            wrapperStyle={styles.buttonWrapper}
            rippleColor={nexusTheme.violetGlow}
            style={styles.button}
            onPress={handlePrimaryPress}
          >
            <NexusAvatar size={38} />
            <View style={styles.copy}>
              <Text style={styles.label}>{t('Nexus')}</Text>
              <View style={styles.captionRow}>
                <Sparkles size={10} color={nexusTheme.purpleLight} />
                <Text style={styles.caption}>{t('Pergunte agora')}</Text>
              </View>
            </View>
          </AnimataPressable>
          <AnimataPressable
            accessibilityRole="button"
            accessibilityLabel={t(expanded ? 'Fechar ações rápidas' : 'Abrir ações rápidas do Nexus')}
            accessibilityState={{ expanded }}
            wrapperStyle={styles.dialButtonWrapper}
            rippleColor={nexusTheme.violetGlow}
            style={[styles.dialButton, expanded && styles.dialButtonActive]}
            onPress={() => setExpanded((current) => !current)}
          >
            {expanded ? <X size={18} color={nexusTheme.text} /> : <Sparkles size={18} color={nexusTheme.purpleLight} />}
          </AnimataPressable>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  buttonPosition: { position: 'absolute', right: 16, width: 186, zIndex: 999, elevation: 30 },
  mainRow: { height: 58, flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  buttonWrapper: { flex: 1, height: '100%' },
  button: {
    width: '100%', height: '100%', borderRadius: 19, borderWidth: 1,
    borderColor: nexusTheme.lineStrong, backgroundColor: nexusTheme.surfaceRaised,
    alignItems: 'center', justifyContent: 'flex-start', flexDirection: 'row', gap: 9, paddingHorizontal: 9,
    ...(Platform.OS === 'web'
      ? { boxShadow: '0 12px 30px rgba(32,16,72,0.42)' }
      : { shadowColor: nexusTheme.purple, shadowOpacity: 0.32, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 30 }),
  },
  dialButtonWrapper: { width: 46, height: 58 },
  dialButton: { width: 46, height: 58, borderRadius: 17, borderWidth: 1, borderColor: nexusTheme.lineStrong, backgroundColor: nexusTheme.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  dialButtonActive: { borderColor: nexusTheme.purpleLight, backgroundColor: nexusTheme.surfaceAccent },
  quickActions: { position: 'absolute', right: 0, bottom: 68, alignItems: 'flex-end', gap: 8 },
  quickActionWrapper: { width: 186 },
  quickAction: {
    width: 186, minHeight: 46, borderRadius: 15, borderWidth: 1,
    borderColor: nexusTheme.lineStrong, backgroundColor: nexusTheme.surfaceRaised,
    flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 9,
    ...(Platform.OS === 'web'
      ? { boxShadow: '0 8px 22px rgba(19,10,42,0.34)' }
      : { shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 16 }),
  },
  quickActionIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: nexusTheme.violetSoft, borderWidth: 1, borderColor: nexusTheme.lineStrong },
  quickActionLabel: { flex: 1, color: nexusTheme.text, fontSize: 11, lineHeight: 15, fontWeight: '800' },
  copy: { flex: 1, minWidth: 0 },
  label: { color: nexusTheme.text, fontSize: 13, fontWeight: '900', letterSpacing: -0.2 },
  captionRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  caption: { color: nexusTheme.textMuted, fontSize: 8, fontWeight: '700' },
});

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  View,
} from 'react-native';
import { motion } from '@/constants/designTokens';
import { useI18n } from '@/hooks/useI18n';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useThemeColors } from '@/hooks/useThemeColors';

interface MotionModalProps {
  visible: boolean;
  onRequestClose: () => void;
  children: ReactNode;
  placement?: 'center' | 'bottom';
  dismissOnBackdrop?: boolean;
  keyboardAvoiding?: boolean;
  statusBarTranslucent?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

/** Shared reduced-motion-safe modal motion inspired by Animata overlays. */
export function MotionModal({
  visible,
  onRequestClose,
  children,
  placement = 'center',
  dismissOnBackdrop = false,
  keyboardAvoiding = false,
  statusBarTranslucent,
  containerStyle,
  contentStyle,
}: MotionModalProps) {
  const theme = useThemeColors();
  const { t } = useI18n();
  const { shouldAnimate, duration, fastDuration } = useMotionPreference();
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    progress.stopAnimation();

    if (visible && !mounted) {
      setMounted(true);
      return;
    }

    if (visible && mounted) {
      progress.setValue(shouldAnimate ? 0 : 1);
      const animation = Animated.timing(progress, {
        toValue: 1,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });
      animation.start();
      return () => animation.stop();
    }

    if (!visible && mounted) {
      if (!shouldAnimate) {
        progress.setValue(0);
        setMounted(false);
        return;
      }
      const animation = Animated.timing(progress, {
        toValue: 0,
        duration: fastDuration,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      });
      animation.start(({ finished }) => {
        if (finished) setMounted(false);
      });
      return () => animation.stop();
    }
  }, [duration, fastDuration, mounted, progress, shouldAnimate, visible]);

  const container = (
    <View
      style={[
        styles.container,
        placement === 'bottom' ? styles.bottom : styles.center,
        containerStyle,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: theme.overlay, opacity: progress }]}
      />
      {dismissOnBackdrop ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Fechar janela')}
          style={StyleSheet.absoluteFill}
          onPress={onRequestClose}
        />
      ) : null}
      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.content,
          contentStyle,
          {
            opacity: progress,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [placement === 'bottom' ? motion.modalOffset : 12, 0],
                }),
              },
              {
                scale: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [placement === 'bottom' ? 0.985 : 0.96, 1],
                }),
              },
            ],
          },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent={statusBarTranslucent}
      onRequestClose={onRequestClose}
    >
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {container}
        </KeyboardAvoidingView>
      ) : container}
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboard: { flex: 1 },
  container: { flex: 1, padding: 20 },
  center: { alignItems: 'center', justifyContent: 'center' },
  bottom: { justifyContent: 'flex-end', paddingHorizontal: 0, paddingBottom: 0 },
  content: { width: '100%', zIndex: 1 },
});

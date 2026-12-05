import { useEffect, useRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  StyleSheet,
  Text,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { CheckCircle2, XCircle } from 'lucide-react-native';
import { AnimataPressable } from '@/components/common/AnimataPrimitives';
import { colors } from '@/constants/colors';
import { motion, radius, spacing, touchTarget } from '@/constants/designTokens';
import { useI18n } from '@/hooks/useI18n';
import { useMotionPreference } from '@/hooks/useMotionPreference';

export type ButtonStatus = 'idle' | 'loading' | 'success' | 'error';

interface StatusButtonProps {
  label: string;
  loadingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  status?: ButtonStatus;
  accent?: string;
  icon?: ReactNode;
  disabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  wrapperStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export function StatusButton({
  label,
  loadingLabel = label,
  successLabel = label,
  errorLabel = label,
  status = 'idle',
  accent = colors.red,
  icon,
  disabled,
  onPress,
  style,
  wrapperStyle,
  textStyle,
}: StatusButtonProps) {
  const { t } = useI18n();
  const { shouldAnimate } = useMotionPreference();
  const reveal = useRef(new Animated.Value(1)).current;
  const busy = status === 'loading';
  const blocked = Boolean(disabled || busy || status === 'success');

  useEffect(() => {
    reveal.stopAnimation();
    reveal.setValue(shouldAnimate ? 0 : 1);
    const animation = Animated.timing(reveal, {
      toValue: 1,
      duration: shouldAnimate ? motion.fast : 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [reveal, shouldAnimate, status]);

  const currentLabel = status === 'loading'
    ? loadingLabel
    : status === 'success'
      ? successLabel
      : status === 'error'
        ? errorLabel
        : label;
  const backgroundColor = status === 'success'
    ? colors.green
    : status === 'error'
      ? colors.red
      : accent;

  return (
    <AnimataPressable
      accessibilityRole="button"
      accessibilityLabel={t(currentLabel)}
      accessibilityState={{ disabled: blocked, busy }}
      disabled={blocked}
      wrapperStyle={wrapperStyle}
      style={[styles.button, { backgroundColor, borderColor: backgroundColor }, style]}
      onPress={onPress}
    >
      <Animated.View
        style={[
          styles.content,
          {
            opacity: reveal,
            transform: [{ scale: reveal.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
          },
        ]}
      >
        {status === 'loading' ? <ActivityIndicator size="small" color={colors.white} /> : null}
        {status === 'success' ? <CheckCircle2 size={17} color={colors.white} /> : null}
        {status === 'error' ? <XCircle size={17} color={colors.white} /> : null}
        {status === 'idle' ? icon : null}
        <Text style={[styles.label, textStyle]}>{t(currentLabel)}</Text>
      </Animated.View>
    </AnimataPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget.min,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  label: { color: colors.white, fontSize: 13, fontWeight: '900' },
});

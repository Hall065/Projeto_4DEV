import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing } from 'react-native';
import { useMotionPreference } from '@/hooks/useMotionPreference';

export function ReportTransition({ revision, children }: { revision: string; children: ReactNode }) {
  const { shouldAnimate } = useMotionPreference();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    opacity.setValue(1);
    if (!shouldAnimate) return;
    opacity.setValue(0.55);
    const transition = Animated.timing(opacity, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    transition.start();
    return () => transition.stop();
  }, [opacity, revision, shouldAnimate]);

  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}

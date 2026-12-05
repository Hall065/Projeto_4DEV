import { Image } from 'expo-image';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { nexusTheme } from '@/constants/nexusTheme';
import { useMotionPreference } from '@/hooks/useMotionPreference';

const nexusMark = require('../../../assets/images/nexus/nexus-mark-v1.png');

export function NexusAvatar({ size = 40, animated = true }: { size?: number; animated?: boolean }) {
  const { shouldAnimate } = useMotionPreference();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animated || !shouldAnimate) {
      pulse.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animated, pulse, shouldAnimate]);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    >
      <Animated.View
        style={[
          styles.aura,
          {
            borderRadius: size * 0.36,
            opacity: animated ? pulse.interpolate({ inputRange: [0, 1], outputRange: [0.34, 0.74] }) : 0.42,
            transform: [{ scale: animated ? pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.08] }) : 1 }],
          },
        ]}
      />
      <View style={[styles.frame, { borderRadius: size * 0.3 }]}>
        <Image source={nexusMark} contentFit="contain" transition={animated && shouldAnimate ? 220 : 0} style={styles.image} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  aura: {
    position: 'absolute',
    inset: -3,
    backgroundColor: nexusTheme.purple,
  },
  frame: {
    flex: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: nexusTheme.background,
    borderWidth: 1,
    borderColor: nexusTheme.lineStrong,
  },
  image: { width: '92%', height: '92%' },
});

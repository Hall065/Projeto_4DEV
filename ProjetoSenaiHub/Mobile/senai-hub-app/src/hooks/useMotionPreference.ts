import { useEffect, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { motion } from '@/constants/designTokens';

export function useMotionPreference() {
  const reduceMotion = useReducedMotion();
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', setAppState);
    return () => subscription.remove();
  }, []);

  const appIsActive = appState === 'active';
  const shouldAnimate = !reduceMotion && appIsActive;

  return {
    reduceMotion,
    appIsActive,
    shouldAnimate,
    duration: reduceMotion ? 0 : motion.base,
    fastDuration: reduceMotion ? 0 : motion.fast,
    slowDuration: reduceMotion ? 0 : motion.slow,
  };
}

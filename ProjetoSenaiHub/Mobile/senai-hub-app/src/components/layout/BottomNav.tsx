import { cloneElement, isValidElement, useEffect, useRef, useState, type ReactElement } from 'react';
import { Animated, type LayoutChangeEvent, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname, useRouter } from 'expo-router';
import { AnimataPressable } from '@/components/common/AnimataPrimitives';
import { colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useThemeColors } from '@/hooks/useThemeColors';

export interface NavItem {
  label: string;
  route: string;
  icon: ReactElement<{ color?: string; size?: number }>;
}

interface BottomNavProps {
  items: NavItem[];
  accentColor?: string;
}

function isRootModuleRoute(route: string) {
  return route.split('/').filter(Boolean).length <= 1;
}

function isActiveRoute(pathname: string, route: string) {
  if (pathname === route) return true;
  if (isRootModuleRoute(route)) return false;
  return pathname.startsWith(`${route}/`);
}

export function BottomNav({ items, accentColor = colors.navy }: BottomNavProps) {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const theme = useThemeColors();
  const { t } = useI18n();
  const { shouldAnimate } = useMotionPreference();
  const activeIndex = Math.max(0, items.findIndex((item) => isActiveRoute(pathname, item.route)));
  const position = useRef(new Animated.Value(activeIndex)).current;
  const [availableWidth, setAvailableWidth] = useState(0);
  const itemWidth = items.length ? availableWidth / items.length : 0;

  useEffect(() => {
    position.stopAnimation();
    if (!shouldAnimate) {
      position.setValue(activeIndex);
      return;
    }
    const animation = Animated.spring(position, {
      toValue: activeIndex,
      friction: 9,
      tension: 95,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [activeIndex, position, shouldAnimate]);

  const handleLayout = (event: LayoutChangeEvent) => {
    setAvailableWidth(Math.max(0, event.nativeEvent.layout.width - 16));
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.container,
        {
          paddingBottom: insets.bottom + 8,
          backgroundColor: theme.isDark ? theme.nav : colors.white,
          borderTopColor: theme.isDark ? theme.line : colors.border,
        },
      ]}
    >
      {itemWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.indicator,
            {
              width: itemWidth,
              backgroundColor: accentColor,
              transform: [{ translateX: Animated.multiply(position, itemWidth) }],
            },
          ]}
        />
      ) : null}
      {items.map((item) => {
        const active = isActiveRoute(pathname, item.route);
        const iconColor = active ? colors.white : theme.isDark ? theme.textMuted : colors.grayText;
        const icon = isValidElement(item.icon)
          ? cloneElement(item.icon, { color: iconColor, size: active ? 22 : 20 })
          : item.icon;
        return (
          <AnimataPressable
            key={item.route}
            accessibilityLabel={t(item.label)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            wrapperStyle={styles.itemWrap}
            style={styles.item}
            onPress={() => router.push(item.route as never)}
          >
            {icon}
            <Text style={[styles.label, { color: theme.isDark ? theme.textMuted : colors.grayText }, active && { color: colors.white, fontWeight: '900' }]}>
              {t(item.label)}
            </Text>
          </AnimataPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingHorizontal: 8,
    marginHorizontal: 10,
    marginTop: 7,
    marginBottom: 7,
    ...(Platform.OS === 'web'
      ? { boxShadow: '0 -3px 12px rgba(0,0,0,0.08)' }
      : { shadowColor: colors.black, shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: -3 }, elevation: 8 }),
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  indicator: {
    position: 'absolute',
    left: 8,
    top: 8,
    height: 48,
    borderRadius: 16,
  },
  itemWrap: { flex: 1, zIndex: 1 },
  item: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  label: { fontSize: 12, color: colors.grayText, fontWeight: '700' },
});

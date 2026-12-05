import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors } from '@/constants/colors';

type GradientTuple = readonly [string, string, string];

function colorKey(color: string) {
  return color.trim().toLowerCase();
}

function mixHex(hex: string, target: '#000000' | '#FFFFFF', amount: number) {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return hex;
  const targetValue = target === '#FFFFFF' ? 255 : 0;
  const channel = (start: number) => {
    const value = parseInt(clean.slice(start, start + 2), 16);
    return Math.round(value + (targetValue - value) * amount).toString(16).padStart(2, '0');
  };
  return `#${channel(0)}${channel(2)}${channel(4)}`;
}

export function getAccentGradient(accent: string): GradientTuple {
  const key = colorKey(accent);

  if (key === colorKey(colors.green)) return ['#34D399', '#059669', '#065F46'];
  if (key === colorKey(colors.blue) || key === colorKey(colors.primaryLight) || key === colorKey(colors.primary)) {
    return ['#38BDF8', '#4F46E5', '#312E81'];
  }
  if (key === colorKey(colors.orange) || key === colorKey(colors.warning)) {
    return ['#F8B84E', '#F97316', '#C2410C'];
  }
  if (key === colorKey(colors.purple)) return ['#D946EF', '#8B5CF6', '#5B21B6'];
  if (key === colorKey(colors.red) || key === colorKey(colors.secondary) || key === colorKey(colors.danger)) {
    return ['#FF667D', '#F04444', '#B91C1C'];
  }
  if (key === colorKey(colors.cyan) || key === colorKey(colors.info)) {
    return ['#22D3EE', '#0EA5E9', '#1D4ED8'];
  }

  if (/^#[0-9a-f]{6}$/i.test(accent)) {
    return [mixHex(accent, '#FFFFFF', 0.22), accent, mixHex(accent, '#000000', 0.28)];
  }

  return ['#173B63', '#082440', '#031426'];
}

interface GradientSurfaceProps {
  colors?: GradientTuple;
  accent?: string;
  decorative?: boolean;
}

/** Lightweight SVG gradient shared by native and web without another Expo dependency. */
export function GradientSurface({ colors: gradientColors, accent = colors.navy, decorative = true }: GradientSurfaceProps) {
  const rawId = useId();
  const gradientId = `surface-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const palette = gradientColors ?? getAccentGradient(accent);

  return (
    <Svg
      pointerEvents="none"
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
    >
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={palette[0]} />
          <Stop offset="0.54" stopColor={palette[1]} />
          <Stop offset="1" stopColor={palette[2]} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
      {decorative ? (
        <>
          <Circle cx="94%" cy="-2%" r="48%" fill="#FFFFFF" opacity={0.09} />
          <Circle cx="5%" cy="115%" r="54%" fill="#FFFFFF" opacity={0.055} />
          <Path
            d="M-30 105 C 35 70, 85 146, 150 100 S 270 60, 430 122"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.4"
            opacity={0.2}
          />
          <Path
            d="M-20 122 C 48 88, 102 157, 170 112 S 300 76, 440 136"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1"
            opacity={0.12}
          />
        </>
      ) : null}
    </Svg>
  );
}

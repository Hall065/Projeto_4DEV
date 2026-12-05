import { Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Bell, Menu } from 'lucide-react-native';
import { AnimataPressable, AttentionRing } from '@/components/common/AnimataPrimitives';
import { getBrandAsset, type BrandArea } from '@/constants/brandAssets';
import { colors } from '@/constants/colors';
import { radius, shadow, touchTarget } from '@/constants/designTokens';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/app.store';
import { useAuthStore } from '@/stores/auth.store';
import { GradientSurface } from '@/components/common/GradientSurface';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showMenu?: boolean;
  notificationCount?: number;
  onNotificationsPress?: () => void;
  accentColor?: string;
  brandArea?: BrandArea;
  profileRoute?: string;
}

export function AppHeader({
  title,
  subtitle,
  showMenu = true,
  notificationCount = 0,
  onNotificationsPress,
  accentColor = colors.navy,
  brandArea,
  profileRoute = '/perfil',
}: AppHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const session = useAuthStore((s) => s.session);
  const moduleName = title.replace('SENAI ', '');
  const initials = session?.perfil?.nome
    ?.split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() ?? 'SH';
  const moduleSubtitle =
    subtitle ??
    (title.includes('Grid')
      ? 'Gestão de manutenção e infraestrutura'
      : title.includes('Connect')
        ? 'Ensino conectado e gestão acadêmica'
        : title.includes('Safe')
          ? 'Controle seguro de entradas e saídas'
        : 'Hub Unificado de Infraestrutura e Serviços');
  const resolvedBrandArea =
    brandArea ?? (title.includes('Grid') ? 'grid' : title.includes('Connect') || title.includes('Aluno') ? 'connect' : title.includes('Safe') ? 'safe' : 'hub');
  const brandLogo = getBrandAsset(resolvedBrandArea, 'slogan', true);
  const headerColor = colors.navy;
  const headerBorderColor = 'rgba(255,255,255,0.10)';
  const headerIconColor = colors.white;
  const headerIconBackground = 'rgba(255,255,255,0.11)';
  const headerIconBorder = 'rgba(255,255,255,0.16)';
  const avatarBackground = colors.white;
  const avatarTextColor = accentColor;

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top + 8, backgroundColor: headerColor, borderBottomColor: headerBorderColor },
      ]}
    >
      <GradientSurface colors={['#0D3155', '#061B33', '#031225']} decorative={false} />
      <View style={[styles.accentLine, { backgroundColor: accentColor }]} />
      <View style={styles.row}>
        {showMenu ? (
          <AnimataPressable
            accessibilityLabel={t("Abrir menu")}
            accessibilityRole="button"
            style={[styles.iconButton, { backgroundColor: headerIconBackground, borderColor: headerIconBorder }]}
            onPress={toggleSidebar}
            hitSlop={8}
          >
            <Menu color={headerIconColor} size={21} />
          </AnimataPressable>
        ) : (
          <View style={styles.spacer} />
        )}
        <View style={styles.brandWrap}>
          <Image
            source={brandLogo}
            style={styles.brandLogo}
            resizeMode="contain"
            accessibilityLabel={`${t(moduleName)}. ${t(moduleSubtitle)}`}
          />
        </View>
        <AnimataPressable
          accessibilityLabel={t("Abrir notificações")}
          accessibilityRole="button"
          accessibilityHint={notificationCount > 0 ? `${notificationCount} ${t('Não lidas')}` : undefined}
          style={[styles.iconButton, { backgroundColor: headerIconBackground, borderColor: headerIconBorder }]}
          onPress={onNotificationsPress}
          hitSlop={8}
        >
          <AttentionRing active={notificationCount > 0} color={colors.red} size={42} />
          <Bell color={headerIconColor} size={22} />
          {notificationCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {notificationCount > 99 ? '99+' : notificationCount}
              </Text>
            </View>
          ) : null}
        </AnimataPressable>
        <AnimataPressable
          accessibilityLabel={t("Abrir perfil")}
          accessibilityRole="button"
          style={[styles.profile, { backgroundColor: headerIconBackground, borderColor: headerIconBorder }]}
          onPress={() => router.push(profileRoute as never)}
          hitSlop={8}
        >
          <View style={[styles.avatar, { backgroundColor: avatarBackground }]}>
            {session?.perfil?.foto_url ? (
              <Image source={{ uri: session.perfil.foto_url }} style={styles.avatarImage} />
            ) : (
              <Text style={[styles.avatarText, { color: avatarTextColor }]}>{initials}</Text>
            )}
          </View>
        </AnimataPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingBottom: 11,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    ...shadow.md,
  },
  accentLine: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spacer: { width: 36 },
  iconButton: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  brandWrap: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandLogo: { width: '100%', maxWidth: 150, height: 38 },
  badge: {
    position: 'absolute',
    top: 3,
    right: 4,
    backgroundColor: colors.red,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.white, fontSize: 12, fontWeight: '900' },
  profile: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.82)',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarText: { color: colors.navy, fontSize: 13, fontWeight: '900' },
});

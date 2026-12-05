import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { MotionModal } from '@/components/common/MotionModal';
import { AnimatedPressable } from '@/components/common/VisualPrimitives';
import { colors } from '@/constants/colors';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useI18n } from '@/hooks/useI18n';

interface FormBottomSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function FormBottomSheet({ visible, title, onClose, children }: FormBottomSheetProps) {
  const theme = useThemeColors();
  const { t } = useI18n();
  return (
    <MotionModal
      visible={visible}
      placement="bottom"
      keyboardAvoiding
      dismissOnBackdrop
      onRequestClose={onClose}
      contentStyle={[styles.sheet, { backgroundColor: theme.surface }]}
    >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>{t(title)}</Text>
        <AnimatedPressable accessibilityLabel={t('Fechar')} accessibilityRole="button" style={[styles.closeButton, { backgroundColor: theme.surfaceSoft }]} onPress={onClose}>
          <X size={18} color={theme.text} />
        </AnimatedPressable>
      </View>
      <ScrollView style={styles.content}>{children}</ScrollView>
    </MotionModal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    maxHeight: '85%',
    backgroundColor: colors.white,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.navy },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: colors.panelSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flexGrow: 0 },
});

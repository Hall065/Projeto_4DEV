import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, MessageCircle, Plus } from 'lucide-react-native';
import { AnimatedPressable } from '@/components/common/VisualPrimitives';
import { nexusTheme } from '@/constants/nexusTheme';
import { useI18n } from '@/hooks/useI18n';
import type { ChatConversation } from '@/services/chatbot.service';
import { getAppLocale } from '@/utils/locale';

interface ConversationListProps {
  conversations: ChatConversation[];
  activeConversationId: string | null;
  loading?: boolean;
  disabled?: boolean;
  onSelect: (id: string) => void;
  onCreate: () => void;
}

function formatDate(value: string | undefined, locale: string) {
  if (!value) return '';
  return new Date(value).toLocaleDateString(locale, { day: '2-digit', month: 'short' });
}

export function ConversationList({ conversations, activeConversationId, loading, disabled, onSelect, onCreate }: ConversationListProps) {
  const { language, t } = useI18n();
  const locale = getAppLocale(language);

  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <View>
          <Text style={styles.eyebrow}>{t('HISTÓRICO')}</Text>
          <Text style={styles.label}>{t('Suas conversas')}</Text>
        </View>
        <AnimatedPressable accessibilityRole="button" accessibilityLabel={t('Criar nova conversa')} style={styles.newButton} disabled={disabled} onPress={onCreate}>
          <Plus size={15} color={nexusTheme.text} />
          <Text style={styles.newButtonText}>{t('Nova')}</Text>
        </AnimatedPressable>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.list} nestedScrollEnabled>
        {loading ? <ActivityIndicator color={nexusTheme.purpleLight} /> : null}
        {!loading && conversations.length === 0 ? <Text style={styles.empty}>{t('Nenhuma conversa ainda')}</Text> : null}
        {conversations.map((conversation) => {
          const active = conversation.id === activeConversationId;
          return (
            <AnimatedPressable
              key={conversation.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled }}
              disabled={disabled}
              style={[styles.item, active && styles.itemActive]}
              onPress={() => onSelect(conversation.id)}
            >
              <View style={[styles.itemIcon, active && styles.itemIconActive]}>
                <MessageCircle size={15} color={active ? nexusTheme.purpleLight : nexusTheme.textMuted} />
              </View>
              <View style={styles.itemCopy}>
                <Text numberOfLines={1} style={[styles.itemTitle, active && styles.itemTitleActive]}>{conversation.titulo || t('Nova conversa')}</Text>
                <Text style={styles.itemDate}>{formatDate(conversation.updated_at ?? conversation.created_at, locale)}</Text>
              </View>
              <ChevronRight size={15} color={active ? nexusTheme.purpleLight : nexusTheme.textSubtle} />
            </AnimatedPressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 9 },
  top: { minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { color: nexusTheme.purpleLight, fontSize: 8, fontWeight: '900', letterSpacing: 1.1 },
  label: { color: nexusTheme.text, fontSize: 13, fontWeight: '900', marginTop: 2 },
  newButton: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 11, borderWidth: 1, borderColor: nexusTheme.lineStrong, backgroundColor: nexusTheme.surfaceAccent, paddingHorizontal: 10 },
  newButtonText: { color: nexusTheme.text, fontSize: 10, fontWeight: '800' },
  scroll: { maxHeight: 190 },
  list: { gap: 7, paddingBottom: 2 },
  empty: { color: nexusTheme.textMuted, fontSize: 11, fontWeight: '700', paddingVertical: 10 },
  item: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 13, borderWidth: 1, borderColor: nexusTheme.line, backgroundColor: nexusTheme.surfaceRaised, paddingHorizontal: 9, paddingVertical: 7 },
  itemActive: { borderColor: nexusTheme.purple, backgroundColor: nexusTheme.surfaceAccent },
  itemIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: nexusTheme.surfaceSoft },
  itemIconActive: { backgroundColor: nexusTheme.violetSoft },
  itemCopy: { flex: 1, minWidth: 0 },
  itemTitle: { color: nexusTheme.textMuted, fontSize: 11, fontWeight: '800' },
  itemTitleActive: { color: nexusTheme.text },
  itemDate: { color: nexusTheme.textSubtle, fontSize: 9, fontWeight: '600', marginTop: 3 },
});

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  AccessibilityInfo,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Archive, History, LockKeyhole, X } from 'lucide-react-native';
import { AnimataPressable } from '@/components/common/AnimataPrimitives';
import { AppButton, FeedbackMessage } from '@/components/common/VisualPrimitives';
import { ChatInput } from '@/components/chatbot/ChatInput';
import { ChatMessageBubble } from '@/components/chatbot/ChatMessageBubble';
import { ConversationList } from '@/components/chatbot/ConversationList';
import { NexusAvatar } from '@/components/chatbot/NexusAvatar';
import { QuickSuggestionRail } from '@/components/chatbot/QuickSuggestionRail';
import { nexusTheme } from '@/constants/nexusTheme';
import { useI18n } from '@/hooks/useI18n';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { useConfirmDialog } from '@/hooks/useConfirmDialog';
import { getAssistantSuggestions, type AssistantSuggestion } from '@/lib/chatbotContext';
import { getOperationalShortcuts } from '@/lib/operationalShortcuts';
import { chatbotService } from '@/services/chatbot.service';
import { useChatbotContextStore } from '@/stores/chatbot-context.store';
import { useChatbotStore } from '@/stores/chatbot.store';
import { useAuthStore } from '@/stores/auth.store';

export function ChatbotModal() {
  const pathname = usePathname();
  const router = useRouter();
  const session = useAuthStore((state) => state.session);
  const shortcuts = getOperationalShortcuts(session, pathname);
  const storedContext = useChatbotContextStore((state) => state.context);
  const context = storedContext?.route === pathname ? storedContext : null;
  const [suggestions, setSuggestions] = useState<AssistantSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const { t } = useI18n();
  const { shouldAnimate } = useMotionPreference();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const wasSendingRef = useRef(false);
  const panelProgress = useRef(new Animated.Value(1)).current;
  const historyProgress = useRef(new Animated.Value(1)).current;
  const { confirm } = useConfirmDialog();
  const isWide = width >= 720;
  const {
    isOpen,
    draft,
    conversations,
    activeConversationId,
    messages,
    loadingConversations,
    loadingMessages,
    isSending,
    archivingConversationId,
    error,
    success,
    close,
    loadConversations,
    selectConversation,
    createConversation,
    archiveActiveConversation,
    sendMessage,
    clearSuccess,
    clearDraft,
  } = useChatbotStore();

  useEffect(() => {
    if (!isOpen) return;
    panelProgress.setValue(shouldAnimate ? 0 : 1);
    const entrance = Animated.timing(panelProgress, {
      toValue: 1,
      duration: shouldAnimate ? 420 : 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    entrance.start();
    void loadConversations();
    return () => entrance.stop();
  }, [isOpen, loadConversations, panelProgress, shouldAnimate]);

  useEffect(() => {
    if (!historyOpen) return;
    historyProgress.setValue(shouldAnimate ? 0 : 1);
    const entrance = Animated.timing(historyProgress, {
      toValue: 1,
      duration: shouldAnimate ? 260 : 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    entrance.start();
    return () => entrance.stop();
  }, [historyOpen, historyProgress, shouldAnimate]);

  useEffect(() => {
    let cancelled = false;
    if (!isOpen || !context || context.loading) {
      setSuggestions([]);
      setLoadingSuggestions(false);
      return () => { cancelled = true; };
    }
    setLoadingSuggestions(true);
    void chatbotService.listSuggestions(context).then((response) => {
      if (!cancelled && response.context_fingerprint === context.fingerprint) setSuggestions(response.suggestions);
    }).catch(() => {
      if (!cancelled) setSuggestions(getAssistantSuggestions(context));
    }).finally(() => {
      if (!cancelled) setLoadingSuggestions(false);
    });
    return () => { cancelled = true; };
  }, [context, isOpen]);

  useEffect(() => {
    if (isOpen) setTimeout(() => scrollRef.current?.scrollToEnd({ animated: shouldAnimate }), 80);
  }, [isOpen, messages.length, isSending, shouldAnimate]);

  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(clearSuccess, 4500);
    return () => clearTimeout(timer);
  }, [clearSuccess, success]);

  useEffect(() => {
    const finished = wasSendingRef.current && !isSending;
    wasSendingRef.current = isSending;
    if (!isOpen || !finished || error || messages[messages.length - 1]?.role !== 'assistant' || Platform.OS === 'web') return;
    let active = true;
    void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => {
      if (active && enabled) AccessibilityInfo.announceForAccessibility(t('Resposta do Nexus disponível. Navegue até a conversa para ler.'));
    });
    return () => { active = false; };
  }, [error, isOpen, isSending, messages, t]);

  const handleArchive = async () => {
    if (!activeConversationId) return;
    const confirmed = await confirm({
      title: t('Arquivar conversa'),
      message: t('A conversa saira do historico ativo, mas suas mensagens nao serao apagadas definitivamente.'),
      confirmLabel: t('Arquivar'),
    });
    if (confirmed) await archiveActiveConversation();
  };

  const handleSuggestion = (suggestion: AssistantSuggestion) => {
    void sendMessage(suggestion.query, suggestion.id);
  };

  const filters = context
    ? Object.entries(context.filters).filter(([, value]) => value !== '' && value !== null)
    : [];

  return (
    <Modal visible={isOpen} transparent animationType={shouldAnimate ? 'fade' : 'none'} onRequestClose={close} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Animated.View style={[styles.backdropGlowTop, { opacity: panelProgress }]} />
          <Animated.View style={[styles.backdropGlowBottom, { opacity: panelProgress }]} />
        </View>

        <Animated.View
          style={[
            styles.sheet,
            {
              width: isWide ? 640 : '100%',
              height: isWide ? '92%' : '97%',
              maxHeight: isWide ? '92%' : '97%',
              opacity: panelProgress,
              transform: [
                { translateY: panelProgress.interpolate({ inputRange: [0, 1], outputRange: [34, 0] }) },
                { scale: panelProgress.interpolate({ inputRange: [0, 1], outputRange: [0.975, 1] }) },
              ],
            },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.titleWrap}>
              <NexusAvatar size={48} />
              <View style={styles.titleCopy}>
                <Text style={styles.eyebrow}>{t('INTELIGÊNCIA CONTEXTUAL')}</Text>
                <View style={styles.nameRow}>
                  <Text accessibilityRole="header" style={styles.title}>{t('Nexus')}</Text>
                  <View style={styles.onlineBadge}>
                    <View style={styles.onlineDot} />
                    <Text style={styles.onlineText}>{t('Pronto')}</Text>
                  </View>
                </View>
                <Text style={styles.subtitle}>{t('Seu copiloto no SENAI HUB')}</Text>
              </View>
            </View>
            <View style={styles.actions}>
              <AnimataPressable
                accessibilityRole="button"
                accessibilityLabel={t('Abrir histórico de conversas')}
                accessibilityState={{ expanded: historyOpen }}
                rippleColor={nexusTheme.violetGlow}
                style={[styles.iconButton, historyOpen && styles.iconButtonActive]}
                onPress={() => setHistoryOpen((value) => !value)}
              >
                <History size={18} color={historyOpen ? nexusTheme.text : nexusTheme.textMuted} />
              </AnimataPressable>
              {activeConversationId ? (
                <AnimataPressable
                  accessibilityRole="button"
                  accessibilityLabel={t('Arquivar conversa ativa')}
                  accessibilityState={{ disabled: Boolean(archivingConversationId || isSending) }}
                  disabled={Boolean(archivingConversationId || isSending)}
                  rippleColor={nexusTheme.violetGlow}
                  style={styles.iconButton}
                  onPress={() => void handleArchive()}
                >
                  {archivingConversationId ? <ActivityIndicator size="small" color={nexusTheme.textMuted} /> : <Archive size={18} color={nexusTheme.warning} />}
                </AnimataPressable>
              ) : null}
              <AnimataPressable accessibilityRole="button" accessibilityLabel={t('Fechar Nexus')} rippleColor={nexusTheme.violetGlow} style={styles.iconButton} onPress={close}>
                <X size={19} color={nexusTheme.textMuted} />
              </AnimataPressable>
            </View>
          </View>

          <View style={styles.contextCard}>
            <View style={[styles.statusDot, { backgroundColor: context && !context.loading ? nexusTheme.success : nexusTheme.warning }]} />
            <View style={styles.contextCopy}>
              <Text style={styles.contextLabel}>{t('ANALISANDO AGORA')}</Text>
              <Text style={styles.contextTitle}>{context?.title ?? t('Preparando contexto da página')}</Text>
              <Text style={styles.contextText}>
                {context?.loading ? t('Carregando dados') : filters.length ? filters.map(([key, value]) => `${key}: ${value}`).join(' • ') : t('Sem filtros adicionais')}
              </Text>
            </View>
            <View style={styles.secureBadge}>
              <LockKeyhole size={12} color={nexusTheme.purpleLight} />
              <Text style={styles.secureText}>{t('Protegido')}</Text>
            </View>
          </View>

          {historyOpen ? (
            <Animated.View
              style={[
                styles.historyPanel,
                {
                  opacity: historyProgress,
                  transform: [{ translateY: historyProgress.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }],
                },
              ]}
            >
              <ConversationList
                conversations={conversations}
                activeConversationId={activeConversationId}
                loading={loadingConversations}
                disabled={Boolean(archivingConversationId || isSending)}
                onCreate={() => void createConversation()}
                onSelect={(id) => { setHistoryOpen(false); void selectConversation(id); }}
              />
              <AnimataPressable accessibilityRole="button" accessibilityLabel={t(savedOnly ? 'Ver todas as mensagens' : 'Ver apenas planos salvos')} accessibilityState={{ selected: savedOnly }} rippleColor={nexusTheme.violetGlow} onPress={() => setSavedOnly((value) => !value)} style={styles.savedToggle}>
                <Text style={styles.savedText}>{savedOnly ? t('Ver todas as mensagens') : t('Ver apenas planos salvos')}</Text>
              </AnimataPressable>
            </Animated.View>
          ) : null}

          {error ? <FeedbackMessage variant="warning" message={error} /> : null}
          {success ? <FeedbackMessage variant="success" message={success} /> : null}

          <ScrollView ref={scrollRef} style={styles.messages} contentContainerStyle={styles.messagesContent} keyboardShouldPersistTaps="handled">
            {loadingMessages ? (
              <View style={styles.loading}>
                <ActivityIndicator color={nexusTheme.purpleLight} />
                <Text style={styles.loadingText}>{t('Carregando conversa...')}</Text>
              </View>
            ) : null}

            {!loadingMessages && messages.length === 0 ? (
              <View style={styles.emptyState}>
                <NexusAvatar size={72} />
                <Text style={styles.emptyEyebrow}>{t('PERGUNTE, ENTENDA E AJA')}</Text>
                <Text style={styles.emptyTitle}>{t('O que você quer resolver agora?')}</Text>
                <Text style={styles.emptyText}>{t('O Nexus usa o contexto desta tela para encontrar respostas, evidências e próximos passos com mais rapidez.')}</Text>
                {loadingSuggestions ? <ActivityIndicator color={nexusTheme.purpleLight} /> : <QuickSuggestionRail suggestions={suggestions} disabled={isSending || !context} onSelect={handleSuggestion} />}
              </View>
            ) : null}

            {!savedOnly && shortcuts.map(({ label, pathname: target, params }) => (
              <AppButton
                key={label}
                label={label}
                variant="secondary"
                accent={nexusTheme.purpleLight}
                onPress={() => {
                  close();
                  router.push({ pathname: target, params });
                }}
              />
            ))}

            {messages.filter((message) => !savedOnly || message.metadata?.plan_saved === true).map((message, index) => (
              <ChatMessageBubble key={message.id ?? `${message.role}-${index}`} message={message} sending={isSending} onSuggestion={handleSuggestion} />
            ))}

            {isSending ? (
              <View accessibilityLiveRegion="polite" style={styles.typing}>
                <NexusAvatar size={28} />
                <View style={styles.typingCopy}>
                  <Text style={styles.typingTitle}>{t('Nexus está analisando')}</Text>
                  <Text style={styles.typingText}>{t('Consultando as evidências deste recorte...')}</Text>
                </View>
                <ActivityIndicator size="small" color={nexusTheme.purpleLight} />
              </View>
            ) : null}
          </ScrollView>

          <ChatInput
            disabled={Boolean(isSending || loadingMessages || archivingConversationId || !context || context.loading)}
            draft={draft}
            onDraftConsumed={clearDraft}
            onSend={sendMessage}
          />
          <Text style={styles.disclaimer}>{t('O Nexus prepara análises e rascunhos. Ações sensíveis continuam sob sua confirmação.')}</Text>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: nexusTheme.overlay },
  backdropGlowTop: { position: 'absolute', width: 320, height: 320, borderRadius: 160, right: -140, top: -120, backgroundColor: nexusTheme.violetGlow },
  backdropGlowBottom: { position: 'absolute', width: 240, height: 240, borderRadius: 120, left: -120, bottom: -90, backgroundColor: nexusTheme.violetSoft },
  sheet: { overflow: 'hidden', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderColor: nexusTheme.lineStrong, backgroundColor: nexusTheme.background, padding: 16, gap: 12 },
  header: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  titleWrap: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 },
  titleCopy: { flex: 1, minWidth: 0 },
  eyebrow: { color: nexusTheme.purpleLight, fontSize: 8, fontWeight: '900', letterSpacing: 1.4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 1 },
  title: { color: nexusTheme.text, fontSize: 22, lineHeight: 26, fontWeight: '900', letterSpacing: -0.5 },
  subtitle: { color: nexusTheme.textMuted, fontSize: 10, fontWeight: '700', marginTop: 1 },
  onlineBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 12, backgroundColor: 'rgba(52,211,153,0.10)', paddingHorizontal: 7, paddingVertical: 3 },
  onlineDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: nexusTheme.success },
  onlineText: { color: nexusTheme.success, fontSize: 8, fontWeight: '900' },
  actions: { flexDirection: 'row', gap: 6 },
  iconButton: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, borderColor: nexusTheme.line, backgroundColor: nexusTheme.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  iconButtonActive: { borderColor: nexusTheme.purple, backgroundColor: nexusTheme.surfaceAccent },
  contextCard: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 17, borderWidth: 1, borderColor: nexusTheme.line, backgroundColor: nexusTheme.surfaceRaised, paddingHorizontal: 12, paddingVertical: 10 },
  statusDot: { width: 8, height: 8, borderRadius: 4, shadowColor: nexusTheme.success, shadowOpacity: 0.5, shadowRadius: 5 },
  contextCopy: { flex: 1, minWidth: 0 },
  contextLabel: { color: nexusTheme.purpleLight, fontSize: 8, fontWeight: '900', letterSpacing: 1.1 },
  contextTitle: { color: nexusTheme.text, fontSize: 12, fontWeight: '900', marginTop: 2 },
  contextText: { color: nexusTheme.textMuted, fontSize: 10, lineHeight: 14, fontWeight: '600', marginTop: 2 },
  secureBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: nexusTheme.lineStrong, backgroundColor: nexusTheme.surfaceSoft, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 5 },
  secureText: { color: nexusTheme.purpleLight, fontSize: 8, fontWeight: '900' },
  historyPanel: { borderRadius: 16, borderWidth: 1, borderColor: nexusTheme.line, backgroundColor: nexusTheme.surface, padding: 10 },
  savedToggle: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 4 },
  savedText: { color: nexusTheme.purpleLight, fontSize: 11, fontWeight: '800' },
  messages: { flex: 1, minHeight: 0, borderRadius: 20, borderWidth: 1, borderColor: nexusTheme.line, backgroundColor: nexusTheme.surface },
  messagesContent: { padding: 13, paddingBottom: 20 },
  loading: { minHeight: 200, alignItems: 'center', justifyContent: 'center', gap: 9 },
  loadingText: { color: nexusTheme.textMuted, fontSize: 12, fontWeight: '800' },
  emptyState: { minHeight: 330, alignItems: 'flex-start', justifyContent: 'center', gap: 10 },
  emptyEyebrow: { color: nexusTheme.purpleLight, fontSize: 9, fontWeight: '900', letterSpacing: 1.25, marginTop: 4 },
  emptyTitle: { color: nexusTheme.text, fontSize: 22, lineHeight: 27, fontWeight: '900', letterSpacing: -0.45 },
  emptyText: { color: nexusTheme.textMuted, fontSize: 13, lineHeight: 19, fontWeight: '600', maxWidth: 510, marginBottom: 4 },
  typing: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 3, borderWidth: 1, borderColor: nexusTheme.line, backgroundColor: nexusTheme.surfaceRaised, borderRadius: 15, padding: 8 },
  typingCopy: { flex: 1, gap: 1 },
  typingTitle: { color: nexusTheme.text, fontSize: 11, fontWeight: '900' },
  typingText: { color: nexusTheme.textMuted, fontSize: 9, fontWeight: '600' },
  disclaimer: { color: nexusTheme.textSubtle, fontSize: 9, lineHeight: 13, textAlign: 'center', fontWeight: '600' },
});

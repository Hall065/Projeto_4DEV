import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { UserRound } from 'lucide-react-native';
import { AnalysisDetails } from '@/components/chatbot/AnalysisDetails';
import { NexusAvatar } from '@/components/chatbot/NexusAvatar';
import { QuickSuggestionRail } from '@/components/chatbot/QuickSuggestionRail';
import { nexusTheme } from '@/constants/nexusTheme';
import { useI18n } from '@/hooks/useI18n';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { getAssistantSuggestionById, type AssistantSuggestion } from '@/lib/chatbotContext';
import type { AssistantMetric, ChatMessage } from '@/services/chatbot.service';

interface ChatMessageBubbleProps {
  message: ChatMessage;
  sending?: boolean;
  onSuggestion?: (suggestion: AssistantSuggestion) => void;
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

export function ChatMessageBubble({ message, sending, onSuggestion }: ChatMessageBubbleProps) {
  const { t } = useI18n();
  const { shouldAnimate } = useMotionPreference();
  const entrance = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;
  const isUser = message.role === 'user';
  const metadata = message.metadata ?? {};
  const headline = typeof metadata.headline === 'string' ? metadata.headline : '';
  const summary = stringList(metadata.summary);
  const metrics = (Array.isArray(metadata.metrics) ? metadata.metrics : []) as AssistantMetric[];
  const followUps = stringList(metadata.follow_up_suggestions)
    .map(getAssistantSuggestionById)
    .filter((item): item is AssistantSuggestion => Boolean(item));

  useEffect(() => {
    const animation = Animated.timing(entrance, {
      toValue: 1,
      duration: shouldAnimate ? 280 : 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [entrance, shouldAnimate]);

  return (
    <Animated.View
      style={[
        styles.row,
        isUser ? styles.rowUser : styles.rowAssistant,
        {
          opacity: entrance,
          transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
        },
      ]}
    >
      {!isUser ? <NexusAvatar size={32} /> : null}
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssistant]}>
        {!isUser && headline ? <Text selectable style={styles.headline}>{headline}</Text> : null}
        {!isUser && summary.length ? (
          <View style={styles.summary}>
            {summary.map((item, index) => (
              <View key={`${index}-${item}`} style={styles.summaryRow}>
                <View style={styles.bullet} />
                <Text selectable style={styles.summaryText}>{item}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {!isUser && metrics.length ? (
          <View style={styles.metrics}>
            {metrics.map((metric) => (
              <View key={`${metric.label}-${metric.evidence_id}`} style={styles.metric}>
                <Text style={styles.metricLabel}>{metric.label}</Text>
                <Text selectable style={styles.metricValue}>{metric.value}</Text>
                {metric.detail ? <Text style={styles.metricDetail}>{metric.detail}</Text> : null}
              </View>
            ))}
          </View>
        ) : null}
        <Text selectable style={[styles.text, isUser && styles.textUser]}>{message.conteudo}</Text>
        {!isUser ? <AnalysisDetails message={message} /> : null}
        {!isUser && onSuggestion ? <QuickSuggestionRail suggestions={followUps} disabled={sending} onSelect={onSuggestion} /> : null}
      </View>
      {isUser ? (
        <View style={styles.userAvatar}>
          <UserRound accessibilityLabel={t('Você')} size={15} color={nexusTheme.text} />
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { width: '100%', flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 15 },
  rowUser: { justifyContent: 'flex-end' },
  rowAssistant: { justifyContent: 'flex-start' },
  userAvatar: { width: 30, height: 30, borderRadius: 11, borderWidth: 1, borderColor: nexusTheme.lineStrong, backgroundColor: nexusTheme.surfaceAccent, alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '93%', minWidth: 0, borderRadius: 18, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 12, gap: 10 },
  bubbleAssistant: { backgroundColor: nexusTheme.surfaceRaised, borderColor: nexusTheme.line },
  bubbleUser: { backgroundColor: nexusTheme.purpleStrong, borderColor: nexusTheme.purpleLight, borderBottomRightRadius: 6 },
  headline: { color: nexusTheme.text, fontSize: 16, lineHeight: 21, fontWeight: '900' },
  summary: { gap: 6 },
  summaryRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  bullet: { width: 6, height: 6, marginTop: 7, borderRadius: 3, backgroundColor: nexusTheme.purpleLight },
  summaryText: { flex: 1, color: nexusTheme.text, fontSize: 13, lineHeight: 19, fontWeight: '600' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  metric: { minWidth: 112, flexGrow: 1, flexBasis: '46%', borderRadius: 13, borderWidth: 1, borderColor: nexusTheme.lineStrong, backgroundColor: nexusTheme.surfaceAccent, padding: 10, gap: 2 },
  metricLabel: { color: nexusTheme.purpleLight, fontSize: 9, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.5 },
  metricValue: { color: nexusTheme.text, fontSize: 19, fontWeight: '900' },
  metricDetail: { color: nexusTheme.textMuted, fontSize: 10, lineHeight: 14, fontWeight: '600' },
  text: { color: nexusTheme.textMuted, fontSize: 13, lineHeight: 20, fontWeight: '600' },
  textUser: { color: nexusTheme.text },
});

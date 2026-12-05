import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  type NativeSyntheticEvent,
  type TextInputKeyPressEventData,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SendHorizonal, Sparkles } from 'lucide-react-native';
import { AnimatedBorderTrail } from '@/components/common/AnimataPrimitives';
import { AnimatedPressable } from '@/components/common/VisualPrimitives';
import { nexusTheme } from '@/constants/nexusTheme';
import { useI18n } from '@/hooks/useI18n';

interface ChatInputProps {
  disabled?: boolean;
  draft?: string;
  onDraftConsumed?: () => void;
  onSend: (message: string) => Promise<boolean>;
}

export function ChatInput({ disabled, draft, onDraftConsumed, onSend }: ChatInputProps) {
  const { t } = useI18n();
  const inputRef = useRef<TextInput>(null);
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [focused, setFocused] = useState(false);
  const busy = Boolean(disabled || submitting);
  const canSend = value.trim().length > 0 && !busy;

  useEffect(() => {
    const nextDraft = draft?.trim();
    if (!nextDraft) return;
    setValue(nextDraft);
    onDraftConsumed?.();
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [draft, onDraftConsumed]);

  async function handleSend() {
    const message = value.trim();
    if (!message || busy) return;
    setSubmitting(true);
    try {
      const sent = await onSend(message);
      if (sent) {
        setValue('');
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleKeyPress(event: NativeSyntheticEvent<TextInputKeyPressEventData>) {
    if (Platform.OS !== 'web') return;
    const nativeEvent = event.nativeEvent as TextInputKeyPressEventData & {
      shiftKey?: boolean;
      isComposing?: boolean;
    };
    if (nativeEvent.key !== 'Enter' || nativeEvent.shiftKey || nativeEvent.isComposing) return;
    event.preventDefault();
    void handleSend();
  }

  return (
    <View style={styles.shell}>
      <View style={[styles.composerLabel, focused && styles.composerLabelFocused]}>
        <Sparkles size={11} color={focused ? nexusTheme.purpleLight : nexusTheme.textSubtle} />
        <Text style={[styles.composerLabelText, focused && styles.composerLabelTextFocused]}>{t('CONVERSAR COM O NEXUS')}</Text>
      </View>
      <View style={[styles.wrap, focused && styles.wrapFocused]}>
        <AnimatedBorderTrail active={submitting} color={nexusTheme.purpleLight} borderRadius={17} />
        <TextInput
          ref={inputRef}
          style={styles.input}
          accessibilityLabel={t('Mensagem para o Nexus')}
          placeholder={t('Pergunte ao Nexus sobre este recorte...')}
          placeholderTextColor={nexusTheme.textSubtle}
          value={value}
          onChangeText={setValue}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          multiline
          maxLength={1800}
          editable={!busy}
          returnKeyType={Platform.OS === 'web' ? 'send' : 'default'}
          onKeyPress={handleKeyPress}
        />
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={t('Enviar mensagem')}
          disabled={!canSend}
          style={[
            styles.sendButton,
            {
              backgroundColor: canSend ? nexusTheme.purpleStrong : nexusTheme.surfaceSoft,
              borderColor: canSend ? nexusTheme.purpleLight : nexusTheme.line,
            },
          ]}
          onPress={handleSend}
        >
          {busy ? <ActivityIndicator size="small" color={nexusTheme.textMuted} /> : <SendHorizonal size={18} color={canSend ? nexusTheme.text : nexusTheme.textSubtle} />}
        </AnimatedPressable>
      </View>
      {value.length >= 1500 ? (
        <Text accessibilityLiveRegion="polite" style={styles.counter}>{value.length}/1800</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { gap: 5 },
  composerLabel: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 4 },
  composerLabelFocused: { opacity: 1 },
  composerLabelText: { color: nexusTheme.textSubtle, fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  composerLabelTextFocused: { color: nexusTheme.purpleLight },
  wrap: {
    minHeight: 54,
    maxHeight: 116,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: nexusTheme.line,
    backgroundColor: nexusTheme.surfaceRaised,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  wrapFocused: { borderColor: nexusTheme.purple, backgroundColor: nexusTheme.surfaceAccent },
  input: {
    flex: 1,
    minHeight: 36,
    maxHeight: 92,
    fontSize: 13,
    lineHeight: 18,
    paddingVertical: 8,
    color: nexusTheme.text,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counter: { alignSelf: 'flex-end', color: nexusTheme.textMuted, fontSize: 10, fontWeight: '700', paddingRight: 4 },
});

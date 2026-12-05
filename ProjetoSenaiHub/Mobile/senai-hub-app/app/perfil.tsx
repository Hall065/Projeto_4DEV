import { useState, type ReactNode } from 'react';
import Constants from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';
import { ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Camera, Check, ChevronDown, ChevronRight, CreditCard, KeyRound, Languages, LogOut, Mail, Moon, Palette, Phone, ShieldCheck, Smartphone, Sparkles, Sun, UserRound, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimataPressable } from '@/components/common/AnimataPrimitives';
import { AppButton, FeedbackMessage } from '@/components/common/VisualPrimitives';
import { colors } from '@/constants/colors';
import { preloadTranslationsForLanguage, useI18n } from '@/hooks/useI18n';
import { useThemeColors } from '@/hooks/useThemeColors';
import { getPostLoginRoute } from '@/lib/permissions';
import { supabase } from '@/lib/supabase';
import { fetchUserApplications, fetchUserProfile, updateUserProfile } from '@/services/hub.service';
import { uploadService } from '@/services/upload.service';
import { APP_LANGUAGE_OPTIONS, getAppLanguageOption, useAppStore, type AppLanguage } from '@/stores/app.store';
import { useAuthStore } from '@/stores/auth.store';

export default function PerfilScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, setSession, logout } = useAuthStore();
  const theme = useThemeColors();
  const { language, t } = useI18n();
  const { themeMode, toggleThemeMode, setLanguage } = useAppStore();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<AppLanguage>(language);
  const [languageApplying, setLanguageApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [values, setValues] = useState({
    nome: session?.perfil?.nome ?? '',
    email_institucional: session?.perfil?.email_institucional ?? session?.email ?? '',
    telefone: session?.perfil?.telefone ?? '',
    cpf: session?.perfil?.cpf ?? '',
    senhaAtual: '',
  });

  const perfil = session?.perfil;
  const currentLanguage = getAppLanguageOption(language);
  const draftLanguage = getAppLanguageOption(selectedLanguage);
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const applications = session?.aplicacoes ?? [];
  const initials = perfil?.nome?.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() ?? 'SH';
  const profileEmail = perfil?.email_institucional ?? session?.email ?? t('E-mail não informado');
  const profileRole = perfil?.tipo ? t(perfil.tipo) : t('Sem perfil');

  const refreshSession = async () => {
    if (!session?.email) return;
    const [updatedPerfil, aplicacoes] = await Promise.all([
      fetchUserProfile(session.email),
      fetchUserApplications(session.userId),
    ]);
    setSession({ ...session, perfil: updatedPerfil, aplicacoes });
  };

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(getPostLoginRoute(session) as never);
  };

  const pickPhoto = async () => {
    if (!session?.userId) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Permita acesso a galeria para atualizar a foto.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.82,
    });

    if (result.canceled || !result.assets[0]?.uri) return;

    setSaving(true);
    setError(null);
    try {
      await uploadService.uploadProfilePhoto(result.assets[0].uri, session.userId);
      await refreshSession();
      setSuccess('Foto atualizada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nao foi possivel atualizar a foto.');
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    if (!session?.email || !session.userId) return;
    if (!values.senhaAtual.trim()) {
      setError('Informe sua senha atual para confirmar.');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const { error: passwordError } = await supabase.auth.signInWithPassword({
        email: session.email,
        password: values.senhaAtual,
      });
      if (passwordError) throw new Error('Senha incorreta. Alteracoes nao salvas.');

      await updateUserProfile(session.userId, {
        nome: values.nome,
        email_institucional: values.email_institucional,
        telefone: values.telefone,
        cpf: values.cpf,
      });
      await refreshSession();
      setEditing(false);
      setValues((current) => ({ ...current, senhaAtual: '' }));
      setSuccess('Perfil atualizado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nao foi possivel salvar o perfil.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      router.replace('/login' as never);
    } finally {
      setLoggingOut(false);
    }
  };

  const openLanguageModal = () => {
    setSelectedLanguage(language);
    setLanguageModalOpen(true);
  };

  const applyLanguage = async (nextLanguage = selectedLanguage) => {
    setSelectedLanguage(nextLanguage);
    setLanguageApplying(true);
    setError(null);
    setSuccess(null);
    try {
      await preloadTranslationsForLanguage(nextLanguage);
      setLanguage(nextLanguage);
      setLanguageModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nao foi possivel alterar o idioma.');
    } finally {
      setLanguageApplying(false);
    }
  };

  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: theme.appBackground }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top + 8, 18), paddingBottom: Math.max(insets.bottom + 28, 36) },
        ]}
      >
        <View style={styles.screenHeader}>
          <AnimataPressable
            accessibilityRole="button"
            accessibilityLabel={t('Voltar')}
            onPress={goBack}
            rippleColor={theme.pressedOverlay}
            style={[styles.backButton, { backgroundColor: theme.surface, borderColor: theme.line }]}
          >
            <ArrowLeft size={20} color={theme.text} />
          </AnimataPressable>
          <View style={styles.screenTitleWrap}>
            <Text style={[styles.screenEyebrow, { color: colors.red }]}>{t('CONTA SENAI HUB')}</Text>
            <Text style={[styles.screenTitle, { color: theme.text }]}>{t('Meu perfil')}</Text>
            <Text style={[styles.screenSubtitle, { color: theme.textMuted }]}>{t('Identidade, preferências e segurança')}</Text>
          </View>
          <View style={[styles.headerSeal, { backgroundColor: theme.surfaceSoft, borderColor: theme.line }]}>
            <ShieldCheck size={21} color={colors.green} />
          </View>
        </View>

        <View style={styles.heroCard}>
          <View pointerEvents="none" style={[styles.heroGlow, styles.heroGlowRed]} />
          <View pointerEvents="none" style={[styles.heroGlow, styles.heroGlowBlue]} />
          <View style={styles.heroTopline}>
            <View style={styles.verifiedBadge}>
              <ShieldCheck size={13} color="#6EE7B7" />
              <Text style={styles.verifiedText}>{t('CONTA VERIFICADA')}</Text>
            </View>
            <Text style={styles.heroVersion}>{`${t('SENAI HUB')} · v${appVersion}`}</Text>
          </View>

          <View style={styles.profileTop}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('Trocar foto de perfil')}
              disabled={saving}
              onPress={pickPhoto}
              style={({ pressed }) => [styles.avatarFrame, pressed && styles.avatarPressed]}
            >
              <View style={styles.avatar}>
              {perfil?.foto_url ? (
                <Image source={{ uri: perfil.foto_url }} style={styles.avatarImage} accessibilityLabel={t("Foto de perfil")} />
              ) : (
                <Text style={styles.avatarText}>{initials}</Text>
              )}
              </View>
              <View style={styles.cameraBadge}>
                {saving ? <ActivityIndicator size="small" color={colors.white} /> : <Camera size={16} color={colors.white} />}
              </View>
            </Pressable>
            <View style={styles.profileBody}>
              <Text style={styles.name}>{perfil?.nome ?? t('Usuário')}</Text>
              <Text numberOfLines={1} style={styles.heroEmail}>{profileEmail}</Text>
              <View style={styles.heroBadges}>
                <View style={styles.roleBadge}>
                  <UserRound size={13} color="#BFDBFE" />
                  <Text style={styles.role}>{profileRole}</Text>
                </View>
                <View style={styles.accessBadge}>
                  <Sparkles size={12} color="#FCA5A5" />
                  <Text style={styles.accessBadgeText}>{applications.length} {t('acessos')}</Text>
                </View>
              </View>
            </View>
          </View>
          <View style={styles.heroFooter}>
            <Text style={styles.photoHint}>{t('Toque na foto para atualizar')}</Text>
            <View style={styles.sessionStatus}>
              <View style={styles.onlineDot} />
              <Text style={styles.sessionStatusText}>{t('Sessão protegida')}</Text>
            </View>
          </View>
        </View>

        <ProfileSection
          title="Preferências"
          subtitle="Personalize sua experiência no aplicativo"
          icon={<Palette size={19} color={colors.purple} />}
        >
          <View style={styles.preferenceGrid}>
            <PreferenceTile
              label="Aparência"
              value={themeMode === 'dark' ? 'Modo escuro' : 'Modo claro'}
              accent={themeMode === 'dark' ? colors.purple : colors.orange}
              icon={themeMode === 'dark' ? <Moon size={20} color={colors.purple} /> : <Sun size={20} color={colors.orange} />}
              onPress={toggleThemeMode}
            />
            <PreferenceTile
              label="Idioma"
              value={currentLanguage.label}
              accent={colors.blue}
              icon={<Languages size={20} color={colors.blue} />}
              onPress={openLanguageModal}
            />
          </View>
        </ProfileSection>

        <ProfileSection
          title="Dados pessoais"
          subtitle="Informações da sua identidade institucional"
          icon={<UserRound size={19} color={colors.blue} />}
        >
          {editing ? (
            <View style={styles.form}>
              <Field label="Nome" value={values.nome} onChangeText={(nome) => setValues((current) => ({ ...current, nome }))} />
              <Field label="E-mail institucional" value={values.email_institucional} onChangeText={(email_institucional) => setValues((current) => ({ ...current, email_institucional }))} />
              <Field label="Telefone" value={values.telefone} onChangeText={(telefone) => setValues((current) => ({ ...current, telefone }))} />
              <Field label="CPF" value={values.cpf} onChangeText={(cpf) => setValues((current) => ({ ...current, cpf }))} />
              <Field label="Senha atual" secureTextEntry value={values.senhaAtual} onChangeText={(senhaAtual) => setValues((current) => ({ ...current, senhaAtual }))} />
              <View style={styles.formActions}>
                <AppButton label="Cancelar" variant="secondary" accent={colors.navy} onPress={() => setEditing(false)} wrapperStyle={styles.formAction} />
                <AppButton label="Salvar alterações" accent={colors.red} onPress={save} loading={saving} wrapperStyle={styles.formAction} />
              </View>
            </View>
          ) : (
            <>
              <View style={[styles.infoGroup, { borderColor: theme.line }]}>
                <ProfileInfoRow label="Nome completo" value={perfil?.nome} icon={<UserRound size={18} color={colors.blue} />} />
                <ProfileInfoRow label="E-mail institucional" value={perfil?.email_institucional} icon={<Mail size={18} color={colors.green} />} divider />
                <ProfileInfoRow label="Telefone" value={perfil?.telefone} icon={<Phone size={18} color={colors.orange} />} divider />
                <ProfileInfoRow label="CPF" value={perfil?.cpf} icon={<CreditCard size={18} color={colors.red} />} divider />
              </View>
              <AppButton label="Editar informações" accent={colors.red} onPress={() => setEditing(true)} />
            </>
          )}
        </ProfileSection>

        <ProfileSection
          title="Segurança e acesso"
          subtitle="Proteção da conta e permissões ativas"
          icon={<ShieldCheck size={19} color={colors.green} />}
        >
          <ActionRow
            title="Alterar senha"
            subtitle="Recupere o acesso com um código seguro"
            icon={<KeyRound size={19} color={colors.red} />}
            accent={colors.red}
            onPress={() => router.push('/recuperar-senha' as never)}
          />

          <View style={styles.accessSummary}>
            <View style={[styles.accessSummaryItem, { backgroundColor: theme.surfaceSoft, borderColor: theme.line }]}>
              <ShieldCheck size={18} color={colors.primaryLight} />
              <View style={styles.accessSummaryCopy}>
                <Text style={[styles.accessSummaryLabel, { color: theme.textMuted }]}>{t('PERFIL DE ACESSO')}</Text>
                <Text style={[styles.accessSummaryValue, { color: theme.text }]}>{profileRole}</Text>
              </View>
            </View>
            <View style={[styles.accessSummaryItem, { backgroundColor: theme.surfaceSoft, borderColor: theme.line }]}>
              <Smartphone size={18} color={colors.orange} />
              <View style={styles.accessSummaryCopy}>
                <Text style={[styles.accessSummaryLabel, { color: theme.textMuted }]}>{t('VERSÃO DO APP')}</Text>
                <Text style={[styles.accessSummaryValue, { color: theme.text }]}>v{appVersion}</Text>
              </View>
            </View>
          </View>

          <View style={styles.appsHeader}>
            <Text style={[styles.appsTitle, { color: theme.text }]}>{t('Aplicações liberadas')}</Text>
            <View style={[styles.appsCount, { backgroundColor: theme.surfaceSoft }]}>
              <Text style={[styles.appsCountText, { color: theme.textMuted }]}>{applications.length}</Text>
            </View>
          </View>
          {applications.length > 0 ? (
            <View style={styles.applicationList}>
              {applications.map((application) => (
                <View key={application.id} style={[styles.applicationChip, { backgroundColor: theme.surfaceSoft, borderColor: theme.line }]}>
                  <ShieldCheck size={15} color={colors.primary} />
                  <Text style={[styles.applicationText, { color: theme.text }]}>{application.aplicacao_nome}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>{t("Nenhuma aplicacao vinculada.")}</Text>
          )}
        </ProfileSection>

        <ProfileSection
          title="Conta"
          subtitle="Gerencie sua sessão neste dispositivo"
          icon={<UserRound size={19} color={colors.red} />}
        >
          <View style={[styles.logoutPanel, { backgroundColor: theme.isDark ? 'rgba(227,6,19,0.08)' : '#FFF5F5', borderColor: theme.isDark ? 'rgba(227,6,19,0.28)' : '#FECACA' }]}>
            <View style={styles.logoutCopy}>
              <Text style={[styles.logoutTitle, { color: theme.text }]}>{t('Encerrar sessão')}</Text>
              <Text style={[styles.logoutSubtitle, { color: theme.textMuted }]}>{t('Você precisará entrar novamente neste dispositivo.')}</Text>
            </View>
          <AppButton
            label="Sair"
            variant="secondary"
            accent={colors.red}
            icon={<LogOut size={16} color={colors.red} />}
            onPress={handleLogout}
            loading={loggingOut}
          />
          </View>
        </ProfileSection>

        {error ? <FeedbackMessage variant="danger" message={error} /> : null}
        {success ? <FeedbackMessage variant="success" message={success} /> : null}
      </ScrollView>

      <Modal
        visible={languageModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLanguageModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setLanguageModalOpen(false)} />
          <View
            style={[
              styles.languageModal,
              {
                backgroundColor: theme.surface,
                borderColor: theme.line,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleWrap}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>{t('Selecionar idioma')}</Text>
                <Text style={[styles.modalSubtitle, { color: theme.textMuted }]}>{t("Azure Translator")}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Cancelar')}
                hitSlop={10}
                style={[styles.modalClose, { borderColor: theme.line, backgroundColor: theme.surfaceSoft }]}
                onPress={() => setLanguageModalOpen(false)}
              >
                <X size={16} color={theme.text} />
              </Pressable>
            </View>

            <View style={[styles.selectTrigger, { borderColor: theme.line, backgroundColor: theme.input }]}>
              <View style={styles.selectTextWrap}>
                <Text style={[styles.selectLabel, { color: theme.textMuted }]}>{t('Idioma de tradução')}</Text>
                <Text style={[styles.selectValue, { color: theme.text }]}>{t(draftLanguage.label)}</Text>
              </View>
              <ChevronDown size={18} color={theme.textMuted} />
            </View>

            <ScrollView style={styles.languageOptions} contentContainerStyle={styles.languageOptionsContent}>
              {APP_LANGUAGE_OPTIONS.map((option) => {
                const active = selectedLanguage === option.code;
                return (
                  <Pressable
                    key={option.code}
                    accessibilityRole="button"
                    disabled={languageApplying}
                    style={[
                      styles.languageOption,
                      languageApplying && styles.languageOptionDisabled,
                      {
                        borderColor: active ? colors.blue : theme.line,
                        backgroundColor: active ? (theme.isDark ? 'rgba(41, 98, 255, 0.2)' : '#E8F1FF') : theme.surfaceSoft,
                      },
                    ]}
                    onPress={() => void applyLanguage(option.code)}
                  >
                    <View style={styles.languageOptionText}>
                      <Text style={[styles.languageOptionLabel, { color: theme.text }]}>{t(option.label)}</Text>
                      <Text style={[styles.languageOptionMeta, { color: theme.textMuted }]}>{option.azureCode}</Text>
                    </View>
                    <View
                      style={[
                        styles.languageCheck,
                        {
                          borderColor: active ? colors.blue : theme.line,
                          backgroundColor: active ? colors.blue : 'transparent',
                        },
                      ]}
                    >
                      {active ? <Check size={13} color={colors.white} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.modalActions}>
              <AppButton
                label="Cancelar"
                variant="secondary"
                accent={colors.navy}
                disabled={languageApplying}
                onPress={() => setLanguageModalOpen(false)}
                wrapperStyle={styles.modalAction}
              />
              <AppButton
                label="Aplicar idioma"
                accent={colors.blue}
                onPress={() => void applyLanguage()}
                loading={languageApplying}
                wrapperStyle={styles.modalAction}
              />
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function ProfileSection({ title, subtitle, icon, children }: { title: string; subtitle: string; icon: ReactNode; children: ReactNode }) {
  const theme = useThemeColors();
  const { t } = useI18n();
  return (
    <View style={[styles.sectionCard, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIcon, { backgroundColor: theme.surfaceSoft, borderColor: theme.line }]}>{icon}</View>
        <View style={styles.sectionTitleWrap}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t(title)}</Text>
          <Text style={[styles.sectionSubtitle, { color: theme.textMuted }]}>{t(subtitle)}</Text>
        </View>
      </View>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

function PreferenceTile({ label, value, icon, accent, onPress }: { label: string; value: string; icon: ReactNode; accent: string; onPress: () => void }) {
  const theme = useThemeColors();
  const { t } = useI18n();
  return (
    <AnimataPressable
      accessibilityRole="button"
      accessibilityLabel={`${t(label)}: ${t(value)}`}
      onPress={onPress}
      rippleColor={`${accent}24`}
      wrapperStyle={styles.preferenceTileWrap}
      style={[styles.preferenceTile, { backgroundColor: theme.surfaceSoft, borderColor: theme.line }]}
    >
      <View style={[styles.preferenceIcon, { backgroundColor: `${accent}18` }]}>{icon}</View>
      <View style={styles.preferenceCopy}>
        <Text style={[styles.preferenceLabel, { color: theme.textMuted }]}>{t(label)}</Text>
        <Text numberOfLines={1} style={[styles.preferenceValue, { color: theme.text }]}>{t(value)}</Text>
      </View>
      <ChevronRight size={17} color={theme.textSubtle} />
    </AnimataPressable>
  );
}

function ProfileInfoRow({ label, value, icon, divider = false }: { label: string; value?: string | null; icon: ReactNode; divider?: boolean }) {
  const theme = useThemeColors();
  const { t } = useI18n();
  return (
    <View style={[styles.infoRow, divider && { borderTopWidth: 1, borderTopColor: theme.line }]}>
      <View style={[styles.infoIcon, { backgroundColor: theme.surfaceSoft }]}>{icon}</View>
      <View style={styles.infoCopy}>
        <Text style={[styles.infoLabel, { color: theme.textMuted }]}>{t(label)}</Text>
        <Text numberOfLines={2} style={[styles.infoValue, { color: theme.text }]}>{value || t('Não informado')}</Text>
      </View>
    </View>
  );
}

function ActionRow({ title, subtitle, icon, accent, onPress }: { title: string; subtitle: string; icon: ReactNode; accent: string; onPress: () => void }) {
  const theme = useThemeColors();
  const { t } = useI18n();
  return (
    <AnimataPressable
      accessibilityRole="button"
      accessibilityLabel={t(title)}
      onPress={onPress}
      rippleColor={`${accent}24`}
      style={[styles.actionRow, { backgroundColor: theme.surfaceSoft, borderColor: theme.line }]}
    >
      <View style={[styles.actionIcon, { backgroundColor: `${accent}18` }]}>{icon}</View>
      <View style={styles.actionCopy}>
        <Text style={[styles.actionTitle, { color: theme.text }]}>{t(title)}</Text>
        <Text style={[styles.actionSubtitle, { color: theme.textMuted }]}>{t(subtitle)}</Text>
      </View>
      <ChevronRight size={19} color={theme.textSubtle} />
    </AnimataPressable>
  );
}

function Field({
  label,
  value,
  onChangeText,
  secureTextEntry,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  secureTextEntry?: boolean;
}) {
  const theme = useThemeColors();
  const { t } = useI18n();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.text }]}>{t(label)}</Text>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.input,
            borderColor: theme.line,
            color: theme.text,
          },
        ]}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        placeholderTextColor={theme.textSubtle}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 16, gap: 16 },
  screenHeader: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 13 },
  backButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitleWrap: { flex: 1, minWidth: 0 },
  screenEyebrow: { fontSize: 9, lineHeight: 12, fontWeight: '900', letterSpacing: 1.7 },
  screenTitle: { marginTop: 1, fontSize: 24, lineHeight: 29, fontWeight: '900', letterSpacing: -0.6 },
  screenSubtitle: { marginTop: 2, fontSize: 12, lineHeight: 17, fontWeight: '600' },
  headerSeal: { width: 46, height: 46, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  heroCard: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#173B5F',
    backgroundColor: colors.navy,
    padding: 18,
    gap: 17,
    ...(Platform.OS === 'web'
      ? { boxShadow: '0 18px 44px rgba(2, 12, 27, 0.32)' }
      : { shadowColor: colors.black, shadowOpacity: 0.32, shadowRadius: 24, shadowOffset: { width: 0, height: 14 }, elevation: 10 }),
  },
  heroGlow: { position: 'absolute', borderRadius: 999 },
  heroGlowRed: { width: 220, height: 220, right: -115, top: -118, backgroundColor: 'rgba(227,6,19,0.23)' },
  heroGlowBlue: { width: 190, height: 190, left: -110, bottom: -138, backgroundColor: 'rgba(29,94,244,0.22)' },
  heroTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(110,231,183,0.28)',
    backgroundColor: 'rgba(16,185,129,0.12)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  verifiedText: { color: '#A7F3D0', fontSize: 8, fontWeight: '900', letterSpacing: 1.05 },
  heroVersion: { color: 'rgba(226,232,240,0.62)', fontSize: 9, fontWeight: '800' },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarFrame: { width: 102, height: 102, position: 'relative' },
  avatarPressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
  avatar: {
    width: 98,
    height: 98,
    borderRadius: 29,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.88)',
    backgroundColor: '#102C4A',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarText: { color: colors.white, fontSize: 27, fontWeight: '900', letterSpacing: 0.5 },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 36,
    height: 36,
    borderRadius: 13,
    borderWidth: 3,
    borderColor: colors.navy,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBody: { flex: 1, minWidth: 0, gap: 5 },
  name: { color: colors.white, fontSize: 25, lineHeight: 30, fontWeight: '900', letterSpacing: -0.7 },
  heroEmail: { color: 'rgba(226,232,240,0.72)', fontSize: 12, fontWeight: '600' },
  heroBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 5 },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, backgroundColor: 'rgba(59,130,246,0.16)', paddingHorizontal: 9, paddingVertical: 6 },
  role: { color: '#DBEAFE', fontSize: 10, fontWeight: '900' },
  accessBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, backgroundColor: 'rgba(227,6,19,0.14)', paddingHorizontal: 9, paddingVertical: 6 },
  accessBadgeText: { color: '#FECACA', fontSize: 10, fontWeight: '900' },
  heroFooter: { minHeight: 26, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(148,163,184,0.18)', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  photoHint: { flex: 1, color: 'rgba(203,213,225,0.62)', fontSize: 10, fontWeight: '600' },
  sessionStatus: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#34D399' },
  sessionStatusText: { color: '#A7F3D0', fontSize: 10, fontWeight: '800' },
  sectionCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 17,
    gap: 16,
    ...(Platform.OS === 'web'
      ? { boxShadow: '0 8px 26px rgba(2, 12, 27, 0.08)' }
      : { shadowColor: colors.black, shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 7 }, elevation: 3 }),
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sectionIcon: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  sectionTitleWrap: { flex: 1, minWidth: 0 },
  sectionTitle: { fontSize: 18, lineHeight: 22, fontWeight: '900', letterSpacing: -0.3 },
  sectionSubtitle: { marginTop: 3, fontSize: 11, lineHeight: 16, fontWeight: '600' },
  sectionContent: { gap: 13 },
  preferenceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  preferenceTileWrap: { flexGrow: 1, flexBasis: 150, minWidth: 0 },
  preferenceTile: { minHeight: 82, borderRadius: 18, borderWidth: 1, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  preferenceIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  preferenceCopy: { flex: 1, minWidth: 0 },
  preferenceLabel: { fontSize: 10, lineHeight: 14, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.7 },
  preferenceValue: { marginTop: 3, fontSize: 13, lineHeight: 17, fontWeight: '900' },
  infoGroup: { overflow: 'hidden', borderRadius: 18, borderWidth: 1 },
  infoRow: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 13, paddingVertical: 11 },
  infoIcon: { width: 39, height: 39, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  infoCopy: { flex: 1, minWidth: 0 },
  infoLabel: { fontSize: 10, lineHeight: 14, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.65 },
  infoValue: { marginTop: 3, fontSize: 13, lineHeight: 18, fontWeight: '800' },
  actionRow: { minHeight: 78, borderRadius: 18, borderWidth: 1, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 11 },
  actionIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  actionCopy: { flex: 1, minWidth: 0 },
  actionTitle: { fontSize: 14, lineHeight: 18, fontWeight: '900' },
  actionSubtitle: { marginTop: 3, fontSize: 11, lineHeight: 15, fontWeight: '600' },
  accessSummary: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  accessSummaryItem: { flexGrow: 1, flexBasis: 150, minHeight: 68, borderWidth: 1, borderRadius: 17, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  accessSummaryCopy: { flex: 1, minWidth: 0 },
  accessSummaryLabel: { fontSize: 8, lineHeight: 11, fontWeight: '900', letterSpacing: 0.75 },
  accessSummaryValue: { marginTop: 3, fontSize: 12, lineHeight: 16, fontWeight: '900' },
  appsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  appsTitle: { fontSize: 12, fontWeight: '900' },
  appsCount: { minWidth: 25, height: 25, borderRadius: 999, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center' },
  appsCountText: { fontSize: 10, fontWeight: '900' },
  logoutPanel: { borderWidth: 1, borderRadius: 19, padding: 14, gap: 13 },
  logoutCopy: { gap: 3 },
  logoutTitle: { fontSize: 14, fontWeight: '900' },
  logoutSubtitle: { fontSize: 11, lineHeight: 16, fontWeight: '600' },
  form: { gap: 12 },
  formActions: { flexDirection: 'row', gap: 10 },
  formAction: { flex: 1 },
  field: { gap: 6 },
  label: { color: colors.navy, fontSize: 12, fontWeight: '800' },
  input: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    color: colors.navy,
    paddingHorizontal: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(8, 18, 32, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  languageModal: {
    width: '100%',
    maxWidth: 430,
    maxHeight: '84%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 17,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  modalTitleWrap: { flex: 1, minWidth: 0 },
  modalTitle: { fontSize: 16, fontWeight: '900' },
  modalSubtitle: { marginTop: 3, fontSize: 12, fontWeight: '700' },
  modalClose: {
    width: 34,
    height: 34,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectTrigger: {
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  selectTextWrap: { flex: 1, minWidth: 0 },
  selectLabel: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
  selectValue: { marginTop: 3, fontSize: 14, fontWeight: '900' },
  languageOptions: { maxHeight: 320 },
  languageOptionsContent: { gap: 8, paddingBottom: 4 },
  languageOption: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  languageOptionDisabled: { opacity: 0.65 },
  languageOptionText: { flex: 1, minWidth: 0 },
  languageOptionLabel: { fontSize: 13, fontWeight: '900' },
  languageOptionMeta: { marginTop: 3, fontSize: 12, fontWeight: '700' },
  languageCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalAction: { flex: 1 },
  applicationList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  applicationChip: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  applicationText: { fontSize: 12, fontWeight: '800' },
  emptyText: { fontSize: 12, fontWeight: '700' },
});

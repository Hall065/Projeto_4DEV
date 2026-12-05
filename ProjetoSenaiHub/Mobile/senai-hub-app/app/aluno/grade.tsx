import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton, FeedbackMessage, ListRow, LoadingState, SurfaceCard } from '@/components/common/VisualPrimitives';
import { colors } from '@/constants/colors';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useStudentDashboard } from '@/hooks/useStudentDashboard';
import { useAuthStore } from '@/stores/auth.store';
import { useI18n } from '@/hooks/useI18n';

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default function AlunoGradeScreen() {
  const { t } = useI18n();
  const session = useAuthStore((s) => s.session);
  const theme = useThemeColors();
  const [activeDay, setActiveDay] = useState(new Date().getDay());
  const { data, loading, failed, retry } = useStudentDashboard(session?.userId);
  const aulas = (data?.frequencias ?? []).filter((item) => {
    const date = (item.data_aula ?? item.data)?.slice(0, 10);
    return date && new Date(`${date}T00:00:00Z`).getUTCDay() === activeDay;
  });

  if (loading) return <LoadingState />;
  if (failed) return (
    <View style={styles.content}>
      <FeedbackMessage variant="danger" message={t('Não foi possível carregar as aulas.')} />
      <AppButton label="Tentar novamente" onPress={retry} />
    </View>
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.appBackground }]} contentContainerStyle={styles.content}>
      <SurfaceCard title="Curso vinculado" subtitle="Informações acadêmicas do aluno">
        <ListRow
          title={data?.aluno?.curso_nome ?? 'Curso não vinculado'}
          subtitle={`${data?.aluno?.turma_nome ?? 'Turma não vinculada'} - ${data?.aluno?.status ?? 'sem status'}`}
          badge={data?.aluno?.rm ? `RM ${data.aluno.rm}` : 'Sem RM'}
          badgeVariant={data?.aluno?.status === 'ativo' ? 'success' : 'neutral'}
          initials="CR"
          accent={colors.red}
        />
        {data?.contratos[0] ? (
          <ListRow
            title={data.contratos[0].empresa_nome ?? 'Empresa não informada'}
            subtitle={`Contrato ${data.contratos[0].status ?? 'sem status'} - ${data.contratos[0].carga_horaria ?? 'carga não informada'}`}
            initials="CT"
            accent={colors.green}
          />
        ) : null}
      </SurfaceCard>

      <SurfaceCard title="Grade de aulas" subtitle="Aulas registradas e presenca">
        <View style={styles.tabs}>
          {DIAS.map((dia, index) => (
            <AppButton
              key={dia}
              label={dia}
              variant={activeDay === index ? 'primary' : 'secondary'}
              accent={colors.red}
              onPress={() => setActiveDay(index)}
              wrapperStyle={styles.tab}
            />
          ))}
        </View>
        <Text style={[styles.hint, { color: theme.textMuted }]}>{t('Registros do mês para')}{' '}{t(DIAS[activeDay])}.</Text>
      </SurfaceCard>

      <SurfaceCard title="Aulas registradas" subtitle="Data, disciplina e status">
        {aulas.map((aula) => (
          <ListRow
            key={aula.id}
            title={aula.disciplina ?? 'Aula'}
            subtitle={`${aula.data_aula ?? aula.data ?? 'Sem data'} - ${aula.turma_nome ?? data?.aluno?.turma_nome ?? 'Turma'}`}
            badge={aula.status ?? '-'}
            badgeVariant={aula.status === 'presente' ? 'success' : aula.status === 'falta_justificada' ? 'warning' : 'danger'}
            initials="AU"
            accent={colors.blue}
          />
        ))}
        {aulas.length === 0 ? <Text style={[styles.empty, { color: theme.textMuted }]}>{t("Nenhuma aula registrada ainda.")}</Text> : null}
      </SurfaceCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, paddingBottom: 24 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tab: { flexGrow: 1, flexBasis: 60 },
  hint: { color: colors.grayText, fontSize: 12, fontWeight: '700', marginTop: 12 },
  empty: { color: colors.grayText, fontSize: 12, fontWeight: '700' },
});

import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BookOpen, BriefcaseBusiness, CalendarCheck, CircleDollarSign, FileText, GraduationCap, Users } from 'lucide-react-native';
import { ChartCard, DonutStatusChart, InteractiveBarChart } from '@/components/charts';
import { AttendanceReportChart, CourseRankingChart } from '@/components/charts/ConnectReportCharts';
import { reportColors } from '@/components/charts/reportColors';
import { StatusCompositionChart } from '@/components/charts/StatusCompositionChart';
import { MetricGrid } from '@/components/common/MetricGrid';
import {
  AppButton,
  FeedbackMessage,
  ListRow,
  MetricTile,
  Pill,
  RingMetric,
  SurfaceCard,
} from '@/components/common/VisualPrimitives';
import { ModuleScreen } from '@/components/screens/ModuleScreen';
import { colors, connectTheme } from '@/constants/colors';
import { ROUTES } from '@/constants/routes';
import { useEmpresaContext } from '@/hooks/useEmpresaContext';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useAuthStore } from '@/stores/auth.store';
import {
  getEmpresaDashboardMetrics,
  listContratosByEmpresaId,
  listFrequenciasByEmpresaId,
  listSalariosByEmpresaId,
} from '@/services/empresa.service';
import { connectService } from '@/services/connect.service';
import type { ContratoAluno, Curso, FrequenciaRegistro, SalarioAluno, Turma } from '@/types/connect.types';
import { buildMonthTotals, countByStatus, percent, topGroups } from '@/utils/dashboardAnalytics';
import { useI18n } from '@/hooks/useI18n';

const reportMonthFormat = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric', timeZone: 'UTC' });

export default function ConnectDashboard() {
  const userId = useAuthStore((state) => state.session?.userId);
  return <ConnectDashboardContent key={userId} />;
}

function ConnectDashboardContent() {
  const { t } = useI18n();
  const router = useRouter();
  const theme = useThemeColors();
  const themedTone = theme.isDark ? 'dark' : 'light';
  const palette = reportColors[themedTone];
  const { isEmpresa, empresa, empresaId, loading: empresaLoading } = useEmpresaContext();
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [metrics, setMetrics] = useState({
    totalAlunos: 0,
    totalProfessores: 0,
    totalTurmas: 0,
    totalCursos: 0,
  });
  const [empresaMetrics, setEmpresaMetrics] = useState({
    totalContratos: 0,
    contratosAtivos: 0,
    totalAlunos: 0,
    totalFrequencias: 0,
    totalSalarios: 0,
  });
  const [contratos, setContratos] = useState<ContratoAluno[]>([]);
  const [frequencias, setFrequencias] = useState<FrequenciaRegistro[]>([]);
  const [salarios, setSalarios] = useState<SalarioAluno[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);

  useEffect(() => {
    if (isEmpresa && !empresaId) return;
    let active = true;

    async function load() {
      setLoading(true);
      setLoadFailed(false);
      try {
        if (isEmpresa && empresaId) {
          const [dashboardMetrics, contratosData, frequenciasData, salariosData] = await Promise.all([
            getEmpresaDashboardMetrics(empresaId),
            listContratosByEmpresaId(empresaId),
            listFrequenciasByEmpresaId(empresaId),
            listSalariosByEmpresaId(empresaId),
          ]);
          if (!active) return;
          setEmpresaMetrics(dashboardMetrics);
          setContratos(contratosData);
          setFrequencias(frequenciasData);
          setSalarios(salariosData);
          return;
        }

        const [dashboardMetrics, cursosData, turmasData, frequenciasData, contratosData, salariosData] = await Promise.all([
          connectService.getDashboardMetrics(),
          connectService.listCursos(),
          connectService.listTurmas(),
          connectService.listFrequencias(),
          connectService.listContratos(),
          connectService.listSalarios(),
        ]);
        if (!active) return;
        setMetrics(dashboardMetrics);
        setCursos(cursosData);
        setTurmas(turmasData);
        setFrequencias(frequenciasData);
        setContratos(contratosData);
        setSalarios(salariosData);
      } catch {
        if (active) setLoadFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [empresaId, isEmpresa, loadAttempt]);

  const missingCompany = isEmpresa && !empresaLoading && !empresaId;
  const screenLoading = !missingCompany && (loading || (isEmpresa && empresaLoading));
  const reportError = loadFailed ? t('Não foi possível carregar os dados do Connect.') : null;

  if (missingCompany || (reportError && !screenLoading)) {
    return (
      <ModuleScreen
        kicker="SENAI Connect"
        title={isEmpresa ? 'Portal da empresa' : 'Visão geral'}
        description="Dashboard acadêmico do SENAI Connect."
        analysis={{ error: reportError ?? t('Empresa vinculada não encontrada.') }}
        showSyncMessage={false}
      >
        <FeedbackMessage
          variant="danger"
          message={reportError ?? t('Não foi possível identificar a empresa vinculada ao seu usuário. Verifique se o e-mail de login corresponde ao cadastro da empresa.')}
        />
        {reportError ? (
          <AppButton label="Tentar novamente" variant="secondary" onPress={() => setLoadAttempt((attempt) => attempt + 1)} />
        ) : null}
      </ModuleScreen>
    );
  }

  const contratosPorStatus = [
    { label: 'Ativos', value: contratos.filter((contrato) => contrato.status === 'ativo').length, color: colors.green },
    { label: 'Pendentes', value: contratos.filter((contrato) => contrato.status === 'pendente').length, color: colors.orange },
    {
      label: 'Outros',
      value: contratos.filter((contrato) => contrato.status !== 'ativo' && contrato.status !== 'pendente').length,
      color: colors.blue,
    },
  ];

  const cursosPorPeriodo = [
    { label: t('Manhã'), value: cursos.filter((c) => c.periodo === 'manha').length },
    { label: t('Tarde'), value: cursos.filter((c) => c.periodo === 'tarde').length },
    { label: t('Noite'), value: cursos.filter((c) => c.periodo === 'noite').length },
    { label: t('Integral'), value: cursos.filter((c) => c.periodo === 'integral').length },
  ];
  const frequenciaStatus = countByStatus(frequencias.map(({ status }) => ({ status: typeof status === 'string' ? status.trim().toLowerCase() : null })), [
    { label: t('Presenças'), status: ['presente', 'p', 'present'], color: palette.present },
    { label: t('Faltas justificadas'), status: ['falta_justificada', 'fj', 'justified'], color: palette.justified },
    { label: t('Faltas injustificadas'), status: ['falta_injustificada', 'fi', 'absent'], color: palette.absent },
  ]);
  const classifiedCount = frequenciaStatus.reduce((sum, item) => sum + item.value, 0);
  const unknownCount = frequencias.length - classifiedCount;
  const presenceSummary = classifiedCount
    ? `${percent(frequenciaStatus[0].value, classifiedCount)}% ${t('de presença')} · ${classifiedCount} ${t('registros classificados')}`
    : t('Sem registros classificados');
  const attendanceSummary = `${presenceSummary}${unknownCount ? ` · ${unknownCount} ${t('sem classificação')}` : ''}`;
  const salariosPorMes = buildMonthTotals(
    salarios,
    ['mes_referencia', 'mes'],
    (item) => item.salario_final ?? item.salario_base ?? 0,
    { limit: 5, formatMonth: (month) => reportMonthFormat.format(new Date(`${month}-01T00:00:00Z`)) }
  );
  const turmasPorCurso = topGroups(turmas, (turma) => turma.curso_nome, { limit: turmas.length, fallbackLabel: t('Sem curso') });

  if (isEmpresa) {
    return (
      <ModuleScreen
        heroVariant="dashboard"
      analysis={{ datasets: { cursos, turmas, frequencias, contratos, salarios }, filters: { empresaId }, limitations: ["Totais gerais de alunos e professores do painel não estão incluídos neste recorte de registros."] }}
        kicker="SENAI Connect"
        title="Portal da empresa"
        description={`Acompanhe contratos, frequência e salários dos aprendizes de ${empresa?.nome ?? 'sua empresa'}.`}
        isLoading={screenLoading}
      >
        <SurfaceCard tone={themedTone} title={empresa?.nome ?? 'Empresa parceira'} subtitle="Resumo dos aprendizes vinculados">
          <View style={styles.heroContent}>
            <RingMetric value={empresaMetrics.totalAlunos} label="aprendizes" accent={connectTheme.accent} tone={themedTone} />
            <View style={styles.heroBody}>
              <Text style={[styles.heroTitle, { color: theme.text }]}>{t("Gestão dos seus contratos")}</Text>
              <Text style={[styles.heroText, { color: theme.textMuted }]}>
                {t("Consulte contratos, frequência e cálculo salarial apenas dos alunos vinculados à sua empresa.")}</Text>
              <View style={styles.heroPills}>
                <Pill label={`${empresaMetrics.contratosAtivos} contratos ativos`} variant="info" tone={themedTone} />
                <Pill label={`${empresaMetrics.totalFrequencias} registros`} variant="success" tone={themedTone} />
              </View>
            </View>
          </View>
        </SurfaceCard>

        <MetricGrid>
          <MetricTile label="Contratos" value={empresaMetrics.totalContratos} accent={connectTheme.accent} icon={<FileText size={16} color={connectTheme.accent} />} />
          <MetricTile label="Aprendizes" value={empresaMetrics.totalAlunos} accent={colors.blue} icon={<Users size={16} color={colors.blue} />} />
          <MetricTile label="Frequência" value={empresaMetrics.totalFrequencias} accent={colors.orange} icon={<CalendarCheck size={16} color={colors.orange} />} />
          <MetricTile label="Cálculos" value={empresaMetrics.totalSalarios} accent={colors.green} icon={<CircleDollarSign size={16} color={colors.green} />} />
        </MetricGrid>

        <ChartCard
          title="Contratos por status"
          subtitle="Distribuicao dos vinculos da empresa"
          empty={contratos.length === 0}
          summary={`${contratos.length} contratos analisados`}
        >
          <DonutStatusChart data={contratosPorStatus} />
        </ChartCard>

        <ChartCard
          title="Presenca dos aprendizes"
          subtitle="Composicao real dos lancamentos"
          reportKind="composition"
          loading={screenLoading}
          error={reportError}
          empty={classifiedCount === 0}
          emptyTitle={unknownCount ? 'Registros de frequência sem classificação' : undefined}
          emptyDescription={unknownCount ? 'Confira a classificação dos registros na tela de Frequência.' : undefined}
          summary={attendanceSummary}
        >
          <StatusCompositionChart data={frequenciaStatus} />
        </ChartCard>

        <ChartCard
          title="Fechamento salarial"
          subtitle="Total calculado por mes"
          empty={salariosPorMes.length === 0}
          summary={`${salarios.length} calculos salariais analisados`}
        >
          <InteractiveBarChart data={salariosPorMes} formatValue={(value) => `R$ ${value.toLocaleString('pt-BR')}`} />
        </ChartCard>

        <SurfaceCard title="Atalhos rápidos" subtitle="Áreas liberadas para o perfil empresa">
          <View style={styles.quickGrid}>
            <AppButton
              label="Contratos"
              variant="secondary"
              accent={connectTheme.accent}
              icon={<FileText size={16} color={connectTheme.accent} />}
              onPress={() => router.push(ROUTES.connect.contratos as never)}
              wrapperStyle={styles.quickButton}
            />
            <AppButton
              label="Frequência"
              variant="secondary"
              accent={colors.blue}
              icon={<CalendarCheck size={16} color={colors.blue} />}
              onPress={() => router.push(ROUTES.connect.gerenciarFrequencia as never)}
              wrapperStyle={styles.quickButton}
            />
            <AppButton
              label="Salário"
              variant="secondary"
              accent={colors.green}
              icon={<CircleDollarSign size={16} color={colors.green} />}
              onPress={() => router.push(ROUTES.connect.salario as never)}
              wrapperStyle={styles.quickButton}
            />
          </View>
        </SurfaceCard>

        <SurfaceCard title="Contratos recentes" subtitle="Aprendizes vinculados à empresa">
          {contratos.length === 0 ? <Text style={styles.empty}>{t("Nenhum contrato encontrado.")}</Text> : null}
          {contratos.slice(0, 5).map((contrato) => (
            <ListRow
              key={contrato.id}
              title={contrato.aluno_nome ?? contrato.aluno_id ?? 'Aluno'}
              subtitle={`${contrato.carga_horaria ?? 'carga não informada'} • ${contrato.status ?? 'ativo'}`}
              badge={contrato.status ?? 'ativo'}
              badgeVariant={contrato.status === 'ativo' ? 'success' : 'neutral'}
              initials="CT"
              accent={colors.blue}
            />
          ))}
        </SurfaceCard>
      </ModuleScreen>
    );
  }

  return (
    <ModuleScreen
      heroVariant="dashboard"
      analysis={{ datasets: { cursos, turmas, frequencias, contratos, salarios }, filters: { empresaId }, limitations: ["Totais gerais de alunos e professores do painel não estão incluídos neste recorte de registros."] }}
      kicker="SENAI Connect"
      title="Visão geral"
      description="Dashboard acadêmico do SENAI Connect."
      isLoading={screenLoading}
    >
      <SurfaceCard tone={themedTone} title="Operação acadêmica" subtitle="Resumo carregado do Supabase">
        <View style={styles.heroContent}>
          <RingMetric value={metrics.totalAlunos} label="alunos ativos" accent={connectTheme.accent} tone={themedTone} />
          <View style={styles.heroBody}>
            <Text style={[styles.heroTitle, { color: theme.text }]}>{t("Acompanhamento centralizado")}</Text>
            <Text style={[styles.heroText, { color: theme.textMuted }]}>
              {t("Cursos, turmas, professores e frequência reunidos para consulta rápida.")}</Text>
            <View style={styles.heroPills}>
              <Pill label={`${metrics.totalTurmas} turmas`} variant="info" tone={themedTone} />
              <Pill label={`${metrics.totalCursos} cursos`} variant="success" tone={themedTone} />
            </View>
          </View>
        </View>
      </SurfaceCard>

      <MetricGrid>
        <MetricTile label="Alunos ativos" value={metrics.totalAlunos} accent={connectTheme.accent} icon={<Users size={16} color={connectTheme.accent} />} />
        <MetricTile label="Professores" value={metrics.totalProfessores} accent={colors.blue} icon={<GraduationCap size={16} color={colors.blue} />} />
        <MetricTile label="Turmas" value={metrics.totalTurmas} accent={colors.orange} icon={<BookOpen size={16} color={colors.orange} />} />
        <MetricTile label="Cursos" value={metrics.totalCursos} accent={colors.green} icon={<BriefcaseBusiness size={16} color={colors.green} />} />
      </MetricGrid>

      <SurfaceCard title="Atalhos rápidos" subtitle="Ações usadas na rotina acadêmica">
        <View style={styles.quickGrid}>
          <AppButton
            label="Alunos"
            variant="secondary"
            accent={palette.muted}
            icon={<Users size={18} color={palette.muted} />}
            onPress={() => router.push(ROUTES.connect.alunos as never)}
            wrapperStyle={styles.quickButton}
          />
          <AppButton
            label="Turmas"
            variant="secondary"
            accent={palette.muted}
            icon={<GraduationCap size={18} color={palette.muted} />}
            onPress={() => router.push(ROUTES.connect.turmas as never)}
            wrapperStyle={styles.quickButton}
          />
          <AppButton
            label="Frequência"
            variant="secondary"
            accent={palette.muted}
            icon={<CalendarCheck size={18} color={palette.muted} />}
            onPress={() => router.push(ROUTES.connect.frequencia as never)}
            wrapperStyle={styles.quickButton}
          />
          <AppButton
            label="Cursos"
            variant="secondary"
            accent={palette.muted}
            icon={<BookOpen size={18} color={palette.muted} />}
            onPress={() => router.push(ROUTES.connect.cursos as never)}
            wrapperStyle={styles.quickButton}
          />
        </View>
      </SurfaceCard>

      <ChartCard
        title="Cursos por período"
        reportKind="bar"
        loading={screenLoading}
        error={reportError}
        subtitle="Distribuição real do catálogo"
        empty={cursos.length === 0}
        summary={`${cursos.length} cursos analisados por periodo`}
      >
        <InteractiveBarChart data={cursosPorPeriodo} variant="report" />
      </ChartCard>

      <ChartCard
        title="Frequência geral"
        subtitle="Presenças, justificativas e faltas"
        reportKind="composition"
        loading={screenLoading}
        error={reportError}
        empty={classifiedCount === 0}
        emptyTitle={unknownCount ? 'Registros de frequência sem classificação' : undefined}
        emptyDescription={unknownCount ? 'Confira a classificação dos registros na tela de Frequência.' : undefined}
        summary={attendanceSummary}
      >
        <StatusCompositionChart data={frequenciaStatus} />
      </ChartCard>

      <ChartCard
        title="Frequência ao longo do tempo"
        subtitle="Acompanhe os lançamentos e a taxa de presença por dia."
        reportKind="line"
        loading={screenLoading}
        error={reportError}
        empty={frequencias.length === 0}
      >
        <AttendanceReportChart records={frequencias} />
      </ChartCard>

      <ChartCard
        title="Turmas por curso"
        reportKind="bar"
        loading={screenLoading}
        error={reportError}
        subtitle="Cursos com mais turmas cadastradas"
        empty={turmasPorCurso.length === 0}
        summary={`${turmas.length} turmas analisadas`}
      >
        <CourseRankingChart data={turmasPorCurso} />
      </ChartCard>

      <ChartCard
        title="Salários por mês"
        reportKind="bar"
        loading={screenLoading}
        error={reportError}
        subtitle="Fechamentos calculados no Connect"
        empty={salariosPorMes.length === 0}
        summary={`${salarios.length} calculos salariais analisados`}
      >
        <InteractiveBarChart data={salariosPorMes} variant="columns" formatValue={(value) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} />
      </ChartCard>

      <SurfaceCard title="Turmas cadastradas" subtitle="Últimas turmas carregadas do Supabase">
        {turmas.length === 0 ? <Text style={styles.empty}>{t("Nenhum dado cadastrado ainda.")}</Text> : null}
        {turmas.slice(0, 5).map((turma) => (
          <ListRow
            key={turma.id}
            title={turma.nome}
            subtitle={`${turma.curso_nome ?? 'Curso não vinculado'} - ${turma.periodo ?? 'sem período'}`}
            badge={turma.status}
            badgeVariant={turma.status === 'ativa' ? 'success' : 'neutral'}
            initials={turma.nome.slice(0, 2).toUpperCase()}
            accent={colors.blue}
          />
        ))}
      </SurfaceCard>
    </ModuleScreen>
  );
}

const styles = StyleSheet.create({
  heroContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  heroBody: { flex: 1, minWidth: 0 },
  heroTitle: { fontSize: 16, fontWeight: '900' },
  heroText: { fontSize: 12, lineHeight: 17, marginTop: 5 },
  heroPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 11,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  metric: { width: '48%' },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickButton: { width: '48%' },
  empty: { color: colors.grayText, fontSize: 12, fontWeight: '700' },
});

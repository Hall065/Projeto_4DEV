export type AnalysisSource = 'alunos' | 'professores' | 'turmas' | 'cursos' | 'empresas' | 'frequencias' | 'contratos' | 'salarios' | 'chamados' | 'tarefas' | 'estoque' | 'usuarios' | 'autorizacoes';
export type PageAnalysis = {
  datasets?: Partial<Record<AnalysisSource, readonly { id: string }[]>>;
  filters?: Record<string, string | number | boolean | null | undefined>;
  limitations?: string[];
  error?: string | null;
};
export type AnalysisContext = {
  version: 1;
  route: string;
  title: string;
  captured_at: string;
  loading: boolean;
  filters: Record<string, string | number | boolean | null>;
  datasets: { source: AnalysisSource; ids: string[]; loaded_count: number; truncated: boolean; revision: string }[];
  limitations: string[];
  fingerprint: string;
};

export type AssistantSuggestion = {
  id: string;
  label: string;
  query: string;
  kind: 'overview' | 'risk' | 'opportunity' | 'plan';
  icon: string;
  estimated_seconds: number;
};

const LOCAL_SUGGESTIONS: Record<string, AssistantSuggestion[]> = {
  connect: [
    { id: 'connect_overview', label: 'Resumir este recorte', query: 'Resuma os principais indicadores deste recorte e destaque o que merece atenção.', kind: 'overview', icon: 'chart', estimated_seconds: 4 },
    { id: 'connect_attendance', label: 'Ver frequência', query: 'Analise a frequência disponível neste recorte, separando fatos, limitações e pontos de atenção.', kind: 'risk', icon: 'calendar', estimated_seconds: 4 },
    { id: 'connect_bottlenecks', label: 'Encontrar gargalos', query: 'Identifique gargalos acadêmicos ou administrativos sustentados pelas evidências deste recorte.', kind: 'opportunity', icon: 'search', estimated_seconds: 4 },
    { id: 'connect_plan', label: 'Criar plano priorizado', query: 'Crie um plano curto e priorizado para os riscos confirmados neste recorte, sem executar mudanças.', kind: 'plan', icon: 'checklist', estimated_seconds: 6 },
  ],
  grid: [
    { id: 'grid_overview', label: 'Resumir operação', query: 'Resuma o estado operacional deste recorte, com volume, prioridade e responsáveis quando disponíveis.', kind: 'overview', icon: 'chart', estimated_seconds: 4 },
    { id: 'grid_critical', label: 'Priorizar itens críticos', query: 'Liste os itens críticos deste recorte por impacto, urgência e esforço, sem inventar SLA.', kind: 'risk', icon: 'alert', estimated_seconds: 4 },
    { id: 'grid_unassigned', label: 'Ver pendências sem dono', query: 'Identifique chamados ou tarefas sem responsável e explique o impacto operacional observado.', kind: 'opportunity', icon: 'users', estimated_seconds: 4 },
    { id: 'grid_plan', label: 'Montar plano operacional', query: 'Monte um plano operacional priorizado para este recorte e proponha indicadores de revisão.', kind: 'plan', icon: 'checklist', estimated_seconds: 6 },
  ],
  safe: [
    { id: 'safe_overview', label: 'Resumir autorizações', query: 'Resuma as autorizações deste recorte por etapa e destaque pendências relevantes.', kind: 'overview', icon: 'shield', estimated_seconds: 4 },
    { id: 'safe_pending', label: 'Ver pendências', query: 'Identifique concentrações de pendências neste recorte sem expor motivos sensíveis.', kind: 'risk', icon: 'clock', estimated_seconds: 4 },
    { id: 'safe_flow', label: 'Melhorar o fluxo', query: 'Aponte oportunidades seguras para agilizar o fluxo de autorizações, mantendo aprovação humana.', kind: 'opportunity', icon: 'route', estimated_seconds: 4 },
    { id: 'safe_plan', label: 'Criar plano de acompanhamento', query: 'Crie um plano de acompanhamento para as pendências confirmadas, sem liberar acessos.', kind: 'plan', icon: 'checklist', estimated_seconds: 6 },
  ],
};

export function contextFingerprint(value: unknown) {
  const text = JSON.stringify(value);
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  return (hash >>> 0).toString(16);
}

// Only identifiers cross the network. Values are retrieved again by the authenticated backend.
export function buildAnalysisContext(route: string, title: string, analysis: PageAnalysis = {}, loading = false): AnalysisContext {
  const filters = Object.fromEntries(Object.entries(analysis.filters ?? {}).filter(([, value]) => value !== undefined));
  const datasets = Object.entries(analysis.datasets ?? {}).map(([source, rows]) => {
    const ids = [...new Set((rows ?? []).map((row) => row.id).filter(Boolean))].sort();
    return { revision: contextFingerprint(rows), source: source as AnalysisSource, ids: ids.slice(0, 300), loaded_count: ids.length, truncated: ids.length > 300 };
  });
  const limitations = [
    'Recorte dos registros carregados na tela; não representa necessariamente todo o banco.',
    ...(analysis.limitations ?? []),
    ...(analysis.error ? ['A tela informou falha de carregamento; os dados podem estar incompletos.'] : []),
  ];
  const body = { route, title, filters: filters as AnalysisContext['filters'], datasets, loading, limitations };
  return { version: 1, ...body, captured_at: new Date().toISOString(), fingerprint: contextFingerprint(body) };
}

export function getAssistantSuggestions(context: AnalysisContext | null): AssistantSuggestion[] {
  if (!context || context.loading || !context.datasets.some((dataset) => dataset.ids.length)) return [];
  const module = context.route.split('/').filter(Boolean)[0];
  return (LOCAL_SUGGESTIONS[module] ?? []).slice(0, 4);
}

export function getAssistantSuggestionById(id: string): AssistantSuggestion | undefined {
  return Object.values(LOCAL_SUGGESTIONS).flat().find((item) => item.id === id);
}

// Compatibilidade com testes e consumidores antigos que esperam apenas o texto enviado.
export function getAnalysisSuggestions(context: AnalysisContext | null): string[] {
  return getAssistantSuggestions(context).map((item) => item.query);
}

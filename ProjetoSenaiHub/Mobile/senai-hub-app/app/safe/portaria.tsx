import { useFocusEffect } from 'expo-router';
import { Check, X } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { AppButton, FeedbackMessage } from '@/components/common/VisualPrimitives';
import { SafeAuthorizationRow } from '@/components/safe/SafeAuthorizationRow';
import { SafeAuthorizationDetailsModal } from '@/components/safe/SafeAuthorizationDetailsModal';
import { ModuleListScreen } from '@/components/screens/ModuleListScreen';
import { colors } from '@/constants/colors';
import { useConfirmDialog } from '@/hooks/useConfirmDialog';
import { useSafeStore } from '@/stores/safe.store';
import type { SafeAuthorization } from '@/types/safe.types';

export default function SafePortariaScreen() {
  const { confirm } = useConfirmDialog();
  const [selected, setSelected] = useState<SafeAuthorization | null>(null);
  const [decisionSaved, setDecisionSaved] = useState(false);
  const queue = useSafeStore((state) => state.authorizations);
  const queueStatus = useSafeStore((state) => state.authorizationFilters?.status);
  const authorizations = queueStatus === 'liberado_portaria' ? queue : [];
  const loading = useSafeStore((state) => state.loading);
  const submittingId = useSafeStore((state) => state.submittingId);
  const error = useSafeStore((state) => state.error);
  const loadAuthorizations = useSafeStore((state) => state.loadAuthorizations);
  const loadMoreAuthorizations = useSafeStore((state) => state.loadMoreAuthorizations);
  const hasMore = useSafeStore((state) => state.hasMoreAuthorizations);
  const loadingMore = useSafeStore((state) => state.loadingMore);
  const decide = useSafeStore((state) => state.decideAsPortaria);

  const refresh = useCallback(() => loadAuthorizations({ status: 'liberado_portaria' }), [loadAuthorizations]);
  useFocusEffect(useCallback(() => {
    setDecisionSaved(false);
    void refresh();
  }, [refresh]));

  const act = async (id: string, approve: boolean) => {
    if (loading || loadingMore || submittingId || error) return;
    const confirmed = await confirm({
      title: approve ? 'Confirmar saida' : 'Recusar saida',
      message: approve
        ? 'Confirme apenas apos validar presencialmente a liberacao do aluno.'
        : 'A solicitacao sera negada e nao podera ser alterada.',
      confirmLabel: approve ? 'Confirmar' : 'Recusar',
    });
    if (confirmed) {
      setDecisionSaved(false);
      setDecisionSaved(await decide(id, approve));
    }
  };

  return (
    <>
      <ModuleListScreen
      analysis={{ datasets: { autorizacoes: authorizations }, filters: { status: 'liberado_portaria' }, error }}
      title="Portaria"
      kicker="Validacao presencial"
      description="Confirme somente saidas previamente liberadas pelo professor."
      isLoading={loading && authorizations.length === 0}
      isEmpty={!loading && !error && !decisionSaved && authorizations.length === 0}
      emptyTitle="Nenhuma saida aguardando validacao"
      data={authorizations}
      keyExtractor={(item) => item.id}
      listTitle="Saidas liberadas"
      listSubtitle={String(authorizations.length) + ' solicitacao(oes)'}
      listError={error}
      header={<>
        {decisionSaved ? <FeedbackMessage variant="success" message="Decisão registrada." /> : null}
        {error ? <AppButton label="Atualizar fila" variant="secondary" disabled={loading || Boolean(submittingId)} onPress={() => void refresh()} /> : null}
      </>}
      renderItem={({ item }) => (
        <View>
          <SafeAuthorizationRow item={item} onPress={() => setSelected(item)} />
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <AppButton label="Recusar" variant="secondary" accent={colors.red} icon={<X size={15} color={colors.red} />} onPress={() => void act(item.id, false)} disabled={loading || loadingMore || Boolean(submittingId) || Boolean(error)} loading={submittingId === item.id} wrapperStyle={{ flex: 1 }} />
            <AppButton label="Confirmar" accent={colors.green} icon={<Check size={15} color={colors.white} />} onPress={() => void act(item.id, true)} disabled={loading || loadingMore || Boolean(submittingId) || Boolean(error)} loading={submittingId === item.id} wrapperStyle={{ flex: 1 }} />
          </View>
        </View>
        )}
        footer={hasMore ? <AppButton label="Carregar mais" variant="secondary" loading={loadingMore} disabled={loading || Boolean(submittingId) || Boolean(error)} onPress={() => void loadMoreAuthorizations()} /> : null}
      />
      <SafeAuthorizationDetailsModal item={selected} onClose={() => setSelected(null)} />
    </>
  );
}

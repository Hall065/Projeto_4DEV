import { ROUTES } from '@/constants/routes';
import {
  canAccessConnect, canAccessConnectRoute, canAccessGrid, canAccessGridRoute,
} from '@/lib/permissions';
import type { useAuthStore } from '@/stores/auth.store';

type Session = ReturnType<typeof useAuthStore.getState>['session'];

export function getOperationalShortcuts(session: Session, pathname?: string) {
  if (!session?.perfil) return [];
  const { perfil, aplicacoes } = session;
  const actions = [];
  if (canAccessConnect(perfil, aplicacoes) && canAccessConnectRoute(perfil.tipo, ROUTES.connect.frequencia)) {
    actions.push({ module: 'connect', label: 'Consultar frequência', pathname: ROUTES.connect.frequencia });
  }
  if (canAccessGrid(perfil, aplicacoes) && canAccessGridRoute(perfil.tipo, ROUTES.grid.chamados)) {
    actions.push({ module: 'grid', label: 'Meus chamados', pathname: ROUTES.grid.chamados, params: { scope: 'mine' } });
  }
  return pathname ? actions.filter((action) => pathname.split('/')[1] === action.module) : actions;
}

/**
 * Navigation shell / tier for deciding when the theatrical route wipe
 * (RouteTransitionLoader) should run.
 *
 * - `public` — landing, 404, etc.
 * - `auth` — login / password / request-access
 * - `app` — any authenticated shell with sidebar (Hub + Connect/Grid/SAFE)
 */

export type NavShell = 'public' | 'auth' | 'app'

/** Authenticated product area. Hub shell pages share `hub`; modules are separate. */
export type AppModuleZone = 'hub' | 'grid' | 'connect' | 'safe' | null

const AUTH_PREFIXES = [
  '/login',
  '/recuperar-senha',
  '/redefinir-senha',
  '/solicitar-acesso',
] as const

const APP_EXACT = new Set([
  '/configuracoes',
  '/temas',
  '/perfil',
  '/acesso-negado',
  '/dashboard',
])

const APP_PREFIXES = ['/hub', '/grid', '/connect', '/safe'] as const

const PRODUCT_MODULES = new Set<AppModuleZone>(['grid', 'connect', 'safe'])

export function getNavShell(pathname: string): NavShell {
  const path = pathname.split('?')[0] || '/'

  if (path === '/' || path === '') return 'public'

  if (AUTH_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) {
    return 'auth'
  }

  if (APP_EXACT.has(path) || APP_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) {
    return 'app'
  }

  return 'public'
}

export function getAppModuleZone(pathname: string): AppModuleZone {
  const path = pathname.split('?')[0] || '/'

  if (path === '/grid' || path.startsWith('/grid/')) return 'grid'
  if (path === '/connect' || path.startsWith('/connect/')) return 'connect'
  if (path === '/safe' || path.startsWith('/safe/')) return 'safe'

  if (path === '/hub' || path.startsWith('/hub/') || APP_EXACT.has(path)) return 'hub'

  return null
}

export function isProductModuleZone(zone: AppModuleZone): boolean {
  return zone !== null && PRODUCT_MODULES.has(zone)
}

/**
 * Skip full-screen AppLoader wipe when:
 * - staying on the same module sidebar (e.g. /grid → /grid/chamados)
 * - navigating Hub shell pages among themselves (/hub ↔ /perfil)
 *
 * Show wipe when entering or leaving Connect / Grid / SAFE
 * (Hub ↔ module, module ↔ module, module ↔ perfil/temas, etc.).
 * Public/auth ↔ app still shows (caller does not skip).
 */
export function shouldSkipRouteTransitionLoader(fromPath: string, toPath: string): boolean {
  if (getNavShell(fromPath) !== 'app' || getNavShell(toPath) !== 'app') {
    return false
  }

  const fromZone = getAppModuleZone(fromPath)
  const toZone = getAppModuleZone(toPath)

  if (fromZone === toZone) return true

  // Crossing into or out of a product module → theatrical wipe
  if (isProductModuleZone(fromZone) || isProductModuleZone(toZone)) {
    return false
  }

  return true
}

export function moduleZoneAccent(zone: AppModuleZone): string {
  switch (zone) {
    case 'grid':
      return 'GRID'
    case 'connect':
      return 'CONNECT'
    case 'safe':
      return 'SAFE'
    case 'hub':
      return 'HUB'
    default:
      return 'HUB'
  }
}

export function moduleZoneBrand(zone: AppModuleZone): string {
  switch (zone) {
    case 'grid':
      return 'SENAI Grid // Módulo'
    case 'connect':
      return 'SENAI Connect // Módulo'
    case 'safe':
      return 'SENAI SAFE // Módulo'
    case 'hub':
      return 'SENAI Hub // Rota'
    default:
      return 'SENAI Hub // Rota'
  }
}

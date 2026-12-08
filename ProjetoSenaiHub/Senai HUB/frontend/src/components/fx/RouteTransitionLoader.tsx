import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AppLoader } from './AppLoader'
import { getRouteWaitFor, isMapHeavyRoute } from '../../utils/preloadAssets'
import {
  getAppModuleZone,
  isProductModuleZone,
  moduleZoneAccent,
  moduleZoneBrand,
  shouldSkipRouteTransitionLoader,
} from '../../utils/navShell'
import { useMotionPreference } from '../../motion/useMotionPreference'

/**
 * Portfolio-style wipe between routes.
 * Skipped for sidebar tabs inside the same module (Grid/Connect/SAFE)
 * and for Hub ↔ Hub shell pages. Shown when entering or leaving a module.
 */
export function RouteTransitionLoader() {
  const location = useLocation()
  const reduceMotion = useMotionPreference()
  const [visible, setVisible] = useState(false)
  const [key, setKey] = useState(0)
  const [prevPath, setPrevPath] = useState(location.pathname)
  const [activePath, setActivePath] = useState(location.pathname)
  const [fromPath, setFromPath] = useState(location.pathname)

  useEffect(() => {
    if (location.pathname === prevPath) return
    const from = prevPath
    const to = location.pathname
    setPrevPath(to)

    // Don't flash loader when arriving at marketing landing from itself
    if (to === '/' && from === '/') return

    if (shouldSkipRouteTransitionLoader(from, to)) return

    setFromPath(from)
    setActivePath(to)
    setKey((k) => k + 1)
    setVisible(true)
  }, [location.pathname, prevPath])

  const waitFor = useMemo(() => getRouteWaitFor(activePath), [activePath])
  const hide = useCallback(() => setVisible(false), [])
  const toZone = getAppModuleZone(activePath)
  const fromZone = getAppModuleZone(fromPath)
  const enteringModule = isProductModuleZone(toZone)
  const leavingModule = isProductModuleZone(fromZone) && !enteringModule

  const statusLabel = isMapHeavyRoute(activePath)
    ? 'Preparando mapa e assets'
    : enteringModule
      ? 'Entrando no módulo'
      : leavingModule
        ? 'Saindo do módulo'
        : waitFor
          ? 'Preparando módulo'
          : 'Preparando tela'

  if (!visible) return null

  return (
    <AppLoader
      key={key}
      brand={moduleZoneBrand(enteringModule ? toZone : leavingModule ? fromZone : toZone)}
      title="SENAI"
      accentTitle={moduleZoneAccent(toZone)}
      statusLabel={statusLabel}
      minDurationMs={reduceMotion ? 480 : waitFor || enteringModule ? 1100 : 950}
      waitFor={waitFor}
      compact
      onDone={hide}
    />
  )
}

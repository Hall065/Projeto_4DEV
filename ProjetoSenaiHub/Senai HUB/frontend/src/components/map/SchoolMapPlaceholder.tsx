import { Layers, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useMapState } from '../../hooks/useMapState'
import mapPlaceholder from '../../assets/map-placeholder.svg'

interface SchoolMapPlaceholderProps {
  className?: string
}

/**
 * Placeholder visual do mapa escolar 3D.
 * Substituir por SchoolMapCanvas (React Three Fiber) na proxima fase.
 */
export function SchoolMapPlaceholder({ className = '' }: SchoolMapPlaceholderProps) {
  const { t } = useTranslation()
  const { config, activeFloor, activeFloorId, setActiveFloorId } = useMapState()

  return (
    <section className={`overflow-hidden rounded-xl border border-hub-border bg-white ${className}`}>
      <div className="flex items-center justify-between border-b border-hub-border px-4 py-3">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-primary" />
          <div>
            <h3 className="font-semibold text-hub-navy">{config.name}</h3>
            <p className="text-xs text-hub-text-muted">{t('map.schoolPlaceholder.development')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-slate-400" />
          <select
            value={activeFloorId}
            onChange={(e) => setActiveFloorId(e.target.value)}
            className="rounded-lg border border-slate-200 px-2 py-1 text-sm"
          >
            {config.floors.map((floor) => (
              <option key={floor.id} value={floor.id}>
                {floor.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="relative aspect-video bg-slate-100">
        <img
          src={mapPlaceholder}
          alt={t('map.schoolPlaceholder.alt')}
          className="h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/40">
          <div className="rounded-lg border border-hub-border bg-hub-bg px-6 py-4 text-center shadow-lg">
            <p className="text-sm font-medium text-hub-navy">{t('map.schoolPlaceholder.title')}</p>
            <p className="mt-1 text-xs text-hub-text-muted">{t('map.schoolPlaceholder.subtitle')}</p>
            {activeFloor && (
              <p className="mt-2 text-xs text-primary">
                {t('map.schoolPlaceholder.activeFloor', {
                  name: activeFloor.name,
                  count: activeFloor.entities.length,
                })}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

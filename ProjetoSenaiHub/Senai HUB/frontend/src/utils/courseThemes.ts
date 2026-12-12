import i18n from '../i18n'
import type { ConnectCourse } from '../types/connect'
import {
  journeyConnectClassroom,
  journeyConnectStudents,
  journeyGridWorkshop,
  journeyHubCampus,
  journeyHubLobby,
  journeyIntroDawn,
  journeySafeEntrance,
} from '../assets/landing/journey'

/**
 * Capas locais (já no bundle) — evita depender do Unsplash/CDN externo,
 * que costuma falhar em redes do campus / offline.
 */
const THEME_IMAGES = {
  automation: journeyGridWorkshop,
  electrical: journeySafeEntrance,
  mechanicsCnc: journeyGridWorkshop,
  it: journeyConnectStudents,
  logistics: journeyHubCampus,
  jewelry: journeyHubLobby,
  welding: journeyGridWorkshop,
  chemistry: journeyConnectClassroom,
  default: journeyIntroDawn,
} as const

const CODE_MAP: Record<string, keyof typeof THEME_IMAGES> = {
  AUT: 'automation',
  ELE: 'electrical',
  MEC: 'mechanicsCnc',
  INF: 'it',
  LOG: 'logistics',
  JOA: 'jewelry',
  SOL: 'welding',
  QUI: 'chemistry',
}

function matchKeyword(text: string, keywords: string[]): boolean {
  const normalized = text.toLowerCase()
  return keywords.some((k) => normalized.includes(k))
}

export function getCourseCoverImage(course: ConnectCourse): string {
  const code = (course.code ?? '').toUpperCase().slice(0, 3)
  const mapped = CODE_MAP[code]
  if (mapped) return THEME_IMAGES[mapped]

  const blob = `${course.name} ${course.area ?? ''} ${course.description ?? ''}`.toLowerCase()

  if (matchKeyword(blob, ['joalh', 'jewel', 'ourives'])) return THEME_IMAGES.jewelry
  if (matchKeyword(blob, ['eletrot', 'elétric', 'eletric', 'instalações elétr'])) return THEME_IMAGES.electrical
  if (matchKeyword(blob, ['automação', 'automacao', 'clp', 'indústria 4', 'industria 4'])) return THEME_IMAGES.automation
  if (matchKeyword(blob, ['mecân', 'mecan', 'usinagem', 'cnc', 'solda'])) {
    return matchKeyword(blob, ['solda']) ? THEME_IMAGES.welding : THEME_IMAGES.mechanicsCnc
  }
  if (matchKeyword(blob, ['informática', 'informatica', 'ti', 'redes', 'software', 'dados'])) return THEME_IMAGES.it
  if (matchKeyword(blob, ['logíst', 'logist', 'estoque', 'transporte', 'supply'])) return THEME_IMAGES.logistics
  if (matchKeyword(blob, ['químic', 'quimic'])) return THEME_IMAGES.chemistry

  return THEME_IMAGES.default
}

/** Fallback estático se a capa temática falhar ao carregar. */
export function getDefaultCourseCoverImage(): string {
  return THEME_IMAGES.default
}

export function courseStatusLabel(status: string): string {
  const s = status.toLowerCase()
  if (s === 'active' || s.includes('ativ')) return i18n.t('courseThemes.active')
  if (s.includes('inactiv') || s.includes('inativ')) return i18n.t('courseThemes.inactive')
  return status
}

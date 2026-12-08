import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  FadeIn,
  HoverLift,
  LandingSectionIntro,
  MotionItem,
  StaggerChildren,
  TypewriterText,
  WordRise,
  useMotionPreference,
  useScrollEnterDirection,
} from '../../motion'
import {
  APP_BRAND_ASSETS,
  MODULE_BRAND_SLUGS,
  type AppBrandSlug,
} from '../../utils/appBrandAssets'
import { getApplicationCover } from '../../utils/applicationCovers'
import {
  PLATFORM_APP_CARD_CTA_CLASS,
  PlatformAppCard,
  PlatformAppCardCtaIcon,
} from '../hub/PlatformAppCard'
import { HubPreviewMockup } from './HubPreviewMockup'

const MODULE_DESC_KEYS: Record<AppBrandSlug, string> = {
  connect: 'landing.platform.connectDesc',
  grid: 'landing.platform.gridDesc',
  safe: 'landing.platform.safeDesc',
}

const MODULE_TITLE_CLASS =
  'display text-[1.35rem] leading-none tracking-tight text-hub-navy sm:text-xl'
const MODULE_BODY_CLASS =
  'mt-3.5 min-h-[4.25rem] flex-1 text-sm leading-relaxed text-[var(--ink-soft)] sm:mt-4 sm:min-h-[4.75rem] sm:text-[15px]'

function LandingModuleCard({
  slug,
  description,
  openAppLabel,
}: {
  slug: AppBrandSlug
  description: string
  openAppLabel: string
}) {
  const brand = APP_BRAND_ASSETS[slug]
  const ref = useRef<HTMLDivElement>(null)
  const { inView, direction } = useScrollEnterDirection(ref, { amount: 0.18 })
  const reduceMotion = useMotionPreference('settings')
  const incremental = !reduceMotion && direction === 'down'
  const show = inView || reduceMotion

  const nameContent =
    incremental && show ? (
      <WordRise
        as="h2"
        className={MODULE_TITLE_CLASS}
        text={brand.name}
        unit="letter"
        active
        delay={0.02}
        stagger={0.014}
        durationSec={0.34}
        yPercent={110}
      />
    ) : (
      <h2 className={`${MODULE_TITLE_CLASS}${incremental && !show ? ' invisible' : ''}`}>
        {brand.name}
      </h2>
    )

  const descriptionNode =
    incremental && show ? (
      <TypewriterText
        as="p"
        text={description}
        className={MODULE_BODY_CLASS}
        active
        charMs={9}
        delayMs={140}
      />
    ) : (
      <p className={`${MODULE_BODY_CLASS}${incremental && !show ? ' invisible' : ''}`}>
        {description}
      </p>
    )

  return (
    <div ref={ref} className="h-full min-w-0">
      <HoverLift className="h-full">
        <PlatformAppCard
          className="h-full"
          slug={slug}
          name={brand.name}
          nameContent={nameContent}
          description={descriptionNode}
          cover={getApplicationCover(slug)}
          cta={
            <Link to="/login" data-cursor className={PLATFORM_APP_CARD_CTA_CLASS}>
              {openAppLabel}
              <PlatformAppCardCtaIcon />
            </Link>
          }
        />
      </HoverLift>
    </div>
  )
}

function LandingBenefitsList({ items }: { items: string[] }) {
  const ref = useRef<HTMLUListElement>(null)
  const { inView, direction } = useScrollEnterDirection(ref, { amount: 0.2 })
  const reduceMotion = useMotionPreference('settings')
  const incremental = !reduceMotion && direction === 'down'
  const show = inView || reduceMotion

  return (
    <ul ref={ref} className="space-y-4">
      {items.map((item, i) => (
        <li key={item} className="flex items-start gap-3 text-[15px] text-[var(--ink-soft)] sm:text-base">
          <span className="mono mt-0.5 shrink-0 text-[10px] text-hub-red">
            {String(i + 1).padStart(2, '0')}
          </span>
          <span className="flex flex-1 items-center gap-3 leading-snug text-hub-navy">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-hub-red text-white">
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
            {incremental && show ? (
              <TypewriterText
                as="span"
                text={item}
                className="flex-1"
                active
                charMs={9}
                delayMs={80 + i * 120}
                showCaret={i === items.length - 1}
              />
            ) : (
              <span className={incremental && !show ? 'invisible' : undefined}>{item}</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function LandingPlatform() {
  const { t } = useTranslation()

  const benefits = [
    t('landing.platform.benefit1'),
    t('landing.platform.benefit2'),
    t('landing.platform.benefit3'),
    t('landing.platform.benefit4'),
  ]

  const openAppLabel = t('appCard.openApp')

  return (
    <section id="solucoes" className="relative section-pad bg-[var(--bg)] pb-4 sm:pb-8">
      {/* Soft handoff into #jornada full-bleed intro */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-hub-navy/25"
        aria-hidden
      />
      <div className="relative mx-auto max-w-[1200px]">
        <LandingSectionIntro
          eyebrow={t('landing.navSolutions')}
          title={t('landing.platform.title')}
          body={t('landing.platform.body')}
          titleClassName="mt-4 max-w-4xl display text-[clamp(2.4rem,6vw,4.5rem)] text-hub-navy"
          bodyClassName="mt-6 max-w-2xl text-lg leading-relaxed text-[var(--ink-soft)]"
        />

        <div className="mt-14 grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <FadeIn whenVisible tone="marketing" className="mx-auto w-full max-w-lg lg:mx-0 lg:max-w-none">
            <HubPreviewMockup />
          </FadeIn>

          <FadeIn whenVisible tone="marketing" delay={0.12}>
            <article className="rounded-[1.5rem] border border-hub-navy/[0.08] bg-white/70 p-8 shadow-[0_12px_40px_rgba(10,12,16,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl sm:p-10">
              <LandingBenefitsList items={benefits} />
              <HoverLift>
                <Link
                  to="/login"
                  data-cursor
                  className="mt-8 inline-flex items-center justify-center rounded-full bg-hub-red px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white shadow-[0_8px_28px_rgba(227,6,19,0.35)] transition hover:brightness-110"
                >
                  {t('landing.platform.exploreHub')}
                </Link>
              </HoverLift>
            </article>
          </FadeIn>
        </div>

        {/* Module cards — Connect / Grid / SAFE */}
        <StaggerChildren
          whenVisible
          tone="marketing"
          className="mt-16 grid items-stretch gap-6 sm:mt-20 md:grid-cols-2 xl:grid-cols-3"
          stagger={0.1}
        >
          {MODULE_BRAND_SLUGS.map((slug) => (
            <MotionItem key={slug} tone="marketing" className="h-full min-w-0">
              <LandingModuleCard
                slug={slug}
                description={t(MODULE_DESC_KEYS[slug])}
                openAppLabel={openAppLabel}
              />
            </MotionItem>
          ))}
        </StaggerChildren>
      </div>
    </section>
  )
}

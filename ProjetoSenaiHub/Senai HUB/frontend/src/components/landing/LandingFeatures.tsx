import { BarChart3, Headphones, LayoutGrid, Shield } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LandingCardCopy, LandingSectionIntro, MotionItem, StaggerChildren } from '../../motion'

export function LandingFeatures() {
  const { t } = useTranslation()

  const features = [
    {
      icon: LayoutGrid,
      title: t('landing.features.hubTitle'),
      description: t('landing.features.hubDesc'),
    },
    {
      icon: Headphones,
      title: t('landing.features.supportTitle'),
      description: t('landing.features.supportDesc'),
    },
    {
      icon: Shield,
      title: t('landing.features.securityTitle'),
      description: t('landing.features.securityDesc'),
    },
    {
      icon: BarChart3,
      title: t('landing.features.managementTitle'),
      description: t('landing.features.managementDesc'),
    },
  ]

  return (
    <section id="recursos" className="section-pad bg-white">
      <div className="mx-auto max-w-[1200px]">
        <LandingSectionIntro
          className="max-w-3xl"
          eyebrow={t('landing.navFeatures')}
          title={t('landing.features.title')}
          body={t('landing.features.subtitle')}
        />

        <StaggerChildren
          whenVisible
          tone="marketing"
          className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          stagger={0.1}
        >
          {features.map(({ icon: Icon, title, description }) => (
            <MotionItem key={title} tone="marketing">
              <article className="feature-chip group hairline flex h-full flex-col rounded-[1.35rem] bg-[var(--bg)] p-6">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-hub-red/10 text-hub-red transition-[background,box-shadow,transform] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:bg-hub-red/25 group-hover:shadow-[0_0_0_1px_rgba(227,6,19,0.45)]">
                  <Icon className="h-6 w-6" strokeWidth={1.75} />
                </span>
                <LandingCardCopy
                  className="mt-5 flex flex-1 flex-col"
                  title={title}
                  body={description}
                  titleClassName="display text-2xl text-hub-navy transition-colors duration-[350ms] group-hover:text-white"
                  bodyClassName="mt-3 flex-1 text-sm leading-relaxed text-[var(--ink-soft)] transition-colors duration-[350ms] group-hover:text-white/75"
                  bodyDelayMs={140}
                />
              </article>
            </MotionItem>
          ))}
        </StaggerChildren>
      </div>
    </section>
  )
}

import { Shield, Clock, FileCheck, ArrowRight, Lock, Wallet, Search, MessageSquare, TrendingUp, Activity, AlertCircle, ChevronRight } from 'lucide-react';
import { Link } from '@/lib/router';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { DemoBanner } from '@/components/DemoBanner';
import { useLang } from '@/lib/lang';

export function HomePage() {
  const { t } = useLang();
  return (
    <div className="min-h-screen bg-night-900">
      <DemoBanner />
      <Header />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute left-1/4 top-0 h-[400px] w-[400px] rounded-full bg-deep-700/20 blur-[120px]" />
          <div className="absolute right-1/4 bottom-0 h-[300px] w-[300px] rounded-full bg-btc-500/10 blur-[100px]" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-btc-500/20 bg-btc-500/5 px-4 py-1.5 text-xs font-medium text-btc-400">
              <Shield className="h-3.5 w-3.5" />
              {t('home.badge')}
            </div>

            <h1 className="text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              {t('home.heroTitle1')}
              <span className="block bg-gradient-to-r from-btc-400 to-btc-600 bg-clip-text text-transparent">{t('home.heroTitle2')}</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400">
              {t('home.heroText')}
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/assistenza-wallet" className="btn-primary w-full sm:w-auto">
                {t('home.ctaApri')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/registrazione" className="btn-secondary w-full sm:w-auto">
                {t('home.ctaCrea')}
              </Link>
            </div>

            <div className="mt-6 text-xs text-slate-500">
              {t('home.heroNote')}
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-slate-700/30 bg-night-800/50">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-10 sm:px-6 lg:grid-cols-4">
          {[
            { icon: Clock, label: t('home.statResponse'), value: t('home.statResponseVal') },
            { icon: Shield, label: t('home.statSicurezza'), value: t('home.statSicurezzaVal') },
            { icon: FileCheck, label: t('home.statPratiche'), value: t('home.statPraticheVal') },
            { icon: Activity, label: t('home.statAggiornamenti'), value: t('home.statAggiornamentiVal') },
          ].map((stat, i) => (
            <div key={i} className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-btc-500/10 ring-1 ring-btc-500/20">
                <stat.icon className="h-6 w-6 text-btc-500" />
              </div>
              <div className="text-lg font-bold text-white">{stat.value}</div>
              <div className="mt-1 text-xs text-slate-500">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">{t('home.serviziTitle')}</h2>
          <p className="mt-4 text-slate-400">{t('home.serviziText')}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Lock, title: t('home.svc1Title'), desc: t('home.svc1Desc') },
            { icon: Wallet, title: t('home.svc2Title'), desc: t('home.svc2Desc') },
            { icon: Search, title: t('home.svc3Title'), desc: t('home.svc3Desc') },
            { icon: FileCheck, title: t('home.svc4Title'), desc: t('home.svc4Desc') },
            { icon: MessageSquare, title: t('home.svc5Title'), desc: t('home.svc5Desc') },
            { icon: TrendingUp, title: t('home.svc6Title'), desc: t('home.svc6Desc') },
          ].map((service, i) => (
            <div key={i} className="card group transition-all hover:border-btc-500/30 hover:shadow-lg hover:shadow-btc-500/5">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-night-600 ring-1 ring-slate-600/30 transition-colors group-hover:bg-btc-500/10 group-hover:ring-btc-500/30">
                <service.icon className="h-6 w-6 text-btc-500" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-white">{service.title}</h3>
              <p className="text-sm text-slate-400">{service.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Process */}
      <section className="border-y border-slate-700/30 bg-night-800/50">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-white sm:text-4xl">{t('home.processTitle')}</h2>
            <p className="mt-4 text-slate-400">{t('home.processText')}</p>
          </div>

          <div className="grid gap-8 md:grid-cols-4">
            {[
              { step: '01', title: t('home.step1Title'), desc: t('home.step1Desc') },
              { step: '02', title: t('home.step2Title'), desc: t('home.step2Desc') },
              { step: '03', title: t('home.step3Title'), desc: t('home.step3Desc') },
              { step: '04', title: t('home.step4Title'), desc: t('home.step4Desc') },
            ].map((item, i) => (
              <div key={i} className="relative">
                <div className="text-4xl font-bold text-btc-500/20">{item.step}</div>
                <h3 className="mt-2 text-lg font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{item.desc}</p>
                {i < 3 && (
                  <ChevronRight className="absolute -right-4 top-8 hidden h-6 w-6 text-slate-600 md:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security warning */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="card border-amber-500/20 bg-amber-500/5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-amber-500/10 ring-1 ring-amber-500/30">
              <AlertCircle className="h-6 w-6 text-amber-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">{t('home.secTitle')}</h3>
              <p className="mt-2 text-sm text-slate-300">
                {t('home.secText')}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {[t('home.secChip1'), t('home.secChip2'), t('home.secChip3'), t('home.secChip4')].map((item) => (
                  <div key={item} className="flex items-center gap-1.5 rounded-lg bg-night-700/60 px-3 py-1.5 text-xs text-slate-300">
                    <span className="text-amber-400">✕</span>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-btc-500/20 bg-gradient-to-br from-night-800 to-deep-900 p-8 text-center sm:p-12">
          <div className="absolute right-0 top-0 h-64 w-64 rounded-full bg-btc-500/10 blur-[80px]" />
          <div className="relative">
            <h2 className="text-3xl font-bold text-white">{t('home.ctaTitle')}</h2>
            <p className="mx-auto mt-4 max-w-xl text-slate-400">
              {t('home.ctaText')}
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/assistenza-wallet" className="btn-primary w-full sm:w-auto">
                {t('home.ctaApri')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/dashboard" className="btn-secondary w-full sm:w-auto">
                {t('home.ctaDashboard')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

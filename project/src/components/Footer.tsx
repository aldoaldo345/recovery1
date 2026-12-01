import { Bitcoin } from 'lucide-react';
import { Link } from '@/lib/router';
import { useLang } from '@/lib/lang';

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="border-t border-slate-700/40 bg-night-900">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-btc-500/10 ring-1 ring-btc-500/30">
                <Bitcoin className="h-6 w-6 text-btc-500" />
              </div>
              <span className="text-lg font-bold text-white">BTC Recovery</span>
            </div>
            <p className="mt-3 text-sm text-slate-400">
              {t('footer.desc')}
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-slate-200">{t('footer.nav')}</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/" className="hover:text-btc-400">{t('nav.home')}</Link></li>
              <li><Link to="/assistenza-wallet" className="hover:text-btc-400">{t('nav.assistenza')}</Link></li>
              <li><Link to="/accedi" className="hover:text-btc-400">{t('nav.accedi')}</Link></li>
              <li><Link to="/registrazione" className="hover:text-btc-400">{t('footer.registrati')}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-slate-200">{t('footer.assistenza')}</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/assistenza-wallet" className="hover:text-btc-400">{t('footer.apriRichiesta')}</Link></li>
              <li><Link to="/dashboard" className="hover:text-btc-400">{t('footer.dashboard')}</Link></li>
              <li><Link to="/recupero-password" className="hover:text-btc-400">{t('footer.passwordDimenticata')}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-slate-200">{t('footer.sicurezza')}</h4>
            <p className="text-sm text-slate-400">
              {t('footer.sicurezzaText')}
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-700/30 pt-6 text-center text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {t('footer.copyright')}</p>
          <p className="mt-2">
            {t('footer.disclaimer')}
          </p>
        </div>
      </div>
    </footer>
  );
}

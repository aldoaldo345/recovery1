import { Bitcoin, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useRouter } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/lang';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { path } = useRouter();
  const { user } = useAuth();
  const { t } = useLang();

  const navLink = (to: string, label: string) => {
    const active = path === to;
    return (
      <Link
        to={to}
        onClick={() => setMenuOpen(false)}
        className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          active ? 'text-btc-400' : 'text-slate-300 hover:text-white hover:bg-night-600/50'
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-700/40 bg-night-900/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-btc-500/10 ring-1 ring-btc-500/30">
            <Bitcoin className="h-6 w-6 text-btc-500" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-lg font-bold tracking-tight text-white">BTC Recovery</span>
            <span className="text-[10px] uppercase tracking-widest text-slate-500">{t('header.subtitle')}</span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navLink('/', t('nav.home'))}
          {navLink('/assistenza-wallet', t('nav.assistenza'))}
          {navLink('/accedi', t('nav.accedi'))}
          <LanguageSwitcher />
        </nav>

        <div className="hidden md:block">
          <Link to="/dashboard" className="btn-primary">
            {t('nav.areaCliente')}
          </Link>
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <LanguageSwitcher compact />
          <button
            className="rounded-lg p-2 text-slate-300 hover:bg-night-600"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-700/40 bg-night-800 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {navLink('/', t('nav.home'))}
            {navLink('/assistenza-wallet', t('nav.assistenza'))}
            {navLink('/accedi', t('nav.accedi'))}
            {user && navLink('/dashboard', t('nav.areaCliente'))}
          </div>
          <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="btn-primary mt-3 w-full">
            {t('nav.areaCliente')}
          </Link>
        </div>
      )}
    </header>
  );
}

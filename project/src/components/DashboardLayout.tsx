import { LayoutDashboard, Inbox, Plus, MessageSquare, Bell, User, HelpCircle, LogOut, Bitcoin, Menu, X, Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useRouter, Link } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/lang';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export type DashboardSection = 'panoramica' | 'richieste' | 'nuova' | 'messaggi' | 'notifiche' | 'profilo' | 'assistenza';

export function DashboardLayout({
  section,
  setSection,
  unreadMessages,
  unreadNotifications,
  children,
}: {
  section: DashboardSection;
  setSection: (s: DashboardSection) => void;
  unreadMessages: number;
  unreadNotifications: number;
  children: ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { signOut, profile } = useAuth();
  const { navigate } = useRouter();
  const { t } = useLang();

  const navItems: { id: DashboardSection; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'panoramica', label: t('dl.panoramica'), icon: LayoutDashboard },
    { id: 'richieste', label: t('dl.richieste'), icon: Inbox },
    { id: 'nuova', label: t('dl.nuova'), icon: Plus },
    { id: 'messaggi', label: t('dl.messaggi'), icon: MessageSquare },
    { id: 'notifiche', label: t('dl.notifiche'), icon: Bell },
    { id: 'profilo', label: t('dl.profilo'), icon: User },
    { id: 'assistenza', label: t('dl.assistenza'), icon: HelpCircle },
  ];

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const navItem = (item: typeof navItems[0]) => {
    const active = section === item.id;
    const badge = item.id === 'messaggi' ? unreadMessages : item.id === 'notifiche' ? unreadNotifications : 0;
    return (
      <button
        key={item.id}
        onClick={() => { setSection(item.id); setSidebarOpen(false); }}
        className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-all ${
          active
            ? 'bg-btc-500/10 text-btc-400 ring-1 ring-btc-500/20'
            : 'text-slate-300 hover:bg-night-600/50 hover:text-white'
        }`}
      >
        <div className="flex items-center gap-3">
          <item.icon className="h-5 w-5" />
          {item.label}
        </div>
        {badge > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-btc-500 px-1.5 text-xs font-bold text-night-900">
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-night-900">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-slate-700/40 bg-night-900/90 backdrop-blur-xl">
        <div className="flex items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 text-slate-300 hover:bg-night-600 lg:hidden"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-btc-500/10 ring-1 ring-btc-500/30">
                <Bitcoin className="h-5 w-5 text-btc-500" />
              </div>
              <div className="hidden sm:block">
                <div className="text-sm font-bold text-white">BTC Recovery</div>
                <div className="text-[10px] uppercase tracking-widest text-slate-500">{t('dl.dashboardCliente')}</div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher compact />
            <Link to="/" className="btn-ghost text-xs">
              <Search className="h-4 w-4" />
              {t('dl.tornaSito')}
            </Link>
            <div className="flex items-center gap-2 rounded-xl border border-slate-600/40 bg-night-700/50 px-3 py-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-btc-500/10 text-xs font-bold text-btc-400">
                {(profile?.full_name || 'U')[0].toUpperCase()}
              </div>
              <span className="hidden text-sm font-medium text-slate-200 sm:block">
                {profile?.full_name || t('dl.utente')}
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        <aside className={`fixed left-0 top-[57px] z-30 h-[calc(100vh-57px)] w-64 border-r border-slate-700/40 bg-night-800 p-3 transition-transform lg:sticky lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
          <nav className="space-y-1">
            {navItems.map(navItem)}
          </nav>

          <div className="mt-6 border-t border-slate-700/30 pt-3">
            <button
              onClick={handleSignOut}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-400 transition-all hover:bg-red-500/10"
            >
              <LogOut className="h-5 w-5" />
              {t('dl.esci')}
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

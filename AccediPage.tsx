import { useState, useEffect } from 'react';
import { Bitcoin, Eye, EyeOff, Loader2, AlertCircle, Lock, Mail, LogIn } from 'lucide-react';
import { Link, useRouter } from '@/lib/router';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { DemoBanner } from '@/components/DemoBanner';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/lang';

export function AccediPage() {
  const { navigate } = useRouter();
  const { user } = useAuth();
  const { t } = useLang();

  const [form, setForm] = useState({ email: '', password: '', remember: false });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.email.trim()) return setError(t('login.valEmail'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setError(t('login.valEmailFormat'));
    if (!form.password) return setError(t('login.valPw'));

    if (!isSupabaseConfigured) {
      setError(t('login.errDemo'));
      return;
    }

    setLoading(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: form.email,
        password: form.password,
      });

      if (signInError) {
        setError(t('login.errCreds'));
        return;
      }

      navigate('/dashboard');
    } catch {
      setError(t('login.errGeneric'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-night-900">
      <DemoBanner />
      <Header />
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-btc-500/10 ring-1 ring-btc-500/30">
            <Bitcoin className="h-7 w-7 text-btc-500" />
          </div>
          <h1 className="text-2xl font-bold text-white">{t('login.title')}</h1>
          <p className="mt-2 text-sm text-slate-400">{t('login.text')}</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4">
          <div>
            <label className="label-field">{t('login.email')}</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder={t('reg.emailPh')}
                className="input-field pl-10"
              />
            </div>
          </div>

          <div>
            <label className="label-field">{t('login.password')}</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" />
              <input
                type={showPw ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={t('login.passwordPh')}
                className="input-field pl-10 pr-10"
              />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-300">
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={form.remember}
                onChange={(e) => setForm({ ...form, remember: e.target.checked })}
                className="h-4 w-4 rounded border-slate-500 bg-night-600 text-btc-500 focus:ring-btc-500/20"
              />
              {t('login.remember')}
            </label>
            <Link to="/recupero-password" className="text-sm text-btc-400 hover:underline">{t('login.forgot')}</Link>
          </div>

          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            {t('login.accedi')}
          </button>

          <div className="text-center text-sm text-slate-400">
            {t('login.noAccount')} <Link to="/registrazione" className="font-semibold text-btc-400 hover:underline">{t('login.creaAccount')}</Link>
          </div>
        </form>
      </div>
      <Footer />
    </div>
  );
}

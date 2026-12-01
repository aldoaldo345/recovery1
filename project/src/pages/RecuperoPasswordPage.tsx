import { useState } from 'react';
import { Bitcoin, Mail, Loader2, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { Link } from '@/lib/router';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { DemoBanner } from '@/components/DemoBanner';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useLang } from '@/lib/lang';

export function RecuperoPasswordPage() {
  const { t } = useLang();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) return setError(t('rp.valEmail'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError(t('rp.valEmailFormat'));

    if (!isSupabaseConfigured) {
      setError(t('rp.errDemo'));
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/#/accedi`,
      });

      if (resetError) {
        setError(resetError.message);
        return;
      }

      setSuccess(true);
    } catch {
      setError(t('rp.errGeneric'));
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
          <h1 className="text-2xl font-bold text-white">{t('rp.title')}</h1>
          <p className="mt-2 text-sm text-slate-400">{t('rp.text')}</p>
        </div>

        {success ? (
          <div className="card text-center animate-fade-in">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-green-500/10 ring-1 ring-green-500/30">
              <CheckCircle2 className="h-8 w-8 text-green-400" />
            </div>
            <h2 className="text-lg font-semibold text-white">{t('rp.successTitle')}</h2>
            <p className="mt-3 text-sm text-slate-400">
              {t('rp.successText', { email })}
            </p>
            <div className="mt-6">
              <Link to="/accedi" className="btn-secondary w-full">
                <ArrowLeft className="h-4 w-4" />
                {t('rp.tornaLogin')}
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="card space-y-4">
            <div>
              <label className="label-field">{t('rp.email')}</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('reg.emailPh')}
                  className="input-field pl-10"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                <AlertCircle className="h-5 w-5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              {t('rp.invia')}
            </button>

            <div className="text-center text-sm text-slate-400">
              <Link to="/accedi" className="font-semibold text-btc-400 hover:underline">{t('rp.tornaLogin')}</Link>
            </div>
          </form>
        )}
      </div>
      <Footer />
    </div>
  );
}

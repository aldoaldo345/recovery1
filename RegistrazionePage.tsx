import { useState } from 'react';
import { Bitcoin, Eye, EyeOff, Loader2, AlertCircle, CheckCircle2, Shield, Lock, Mail, User } from 'lucide-react';
import { Link, useRouter } from '@/lib/router';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { DemoBanner } from '@/components/DemoBanner';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useLang } from '@/lib/lang';

function passwordStrength(pw: string, t: (k: string) => string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score, label: t('reg.strengthWeak'), color: 'bg-red-500' };
  if (score <= 2) return { score, label: t('reg.strengthMed'), color: 'bg-amber-500' };
  if (score <= 3) return { score, label: t('reg.strengthGood'), color: 'bg-yellow-500' };
  return { score, label: t('reg.strengthStrong'), color: 'bg-green-500' };
}

export function RegistrazionePage() {
  const { navigate } = useRouter();
  const { t } = useLang();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm: '',
    terms: false,
  });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const strength = passwordStrength(form.password, t);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.full_name.trim()) return setError(t('reg.valName'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setError(t('reg.valEmail'));
    if (form.password.length < 8) return setError(t('reg.valPwLen'));
    if (form.password !== form.confirm) return setError(t('reg.valPwMismatch'));
    if (!form.terms) return setError(t('reg.valTerms'));

    if (!isSupabaseConfigured) {
      setError(t('reg.errDemo'));
      return;
    }

    setLoading(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: { full_name: form.full_name },
        },
      });

      if (signUpError) {
        if (signUpError.message.includes('already')) {
          setError(t('reg.errExists'));
        } else {
          setError(signUpError.message);
        }
        return;
      }

      if (data.user) {
        setSuccess(true);
        setTimeout(() => navigate('/accedi'), 3000);
      }
    } catch {
      setError(t('reg.errGeneric'));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-night-900">
        <DemoBanner />
        <Header />
        <div className="mx-auto max-w-md px-4 py-20 sm:px-6">
          <div className="card text-center animate-fade-in">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-green-500/10 ring-1 ring-green-500/30">
              <CheckCircle2 className="h-8 w-8 text-green-400" />
            </div>
            <h1 className="text-2xl font-bold text-white">{t('reg.successTitle')}</h1>
            <p className="mt-3 text-slate-400">
              {t('reg.successText')}
            </p>
            <div className="mt-6">
              <Link to="/accedi" className="btn-primary w-full">{t('reg.vaiLogin')}</Link>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-night-900">
      <DemoBanner />
      <Header />
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-btc-500/10 ring-1 ring-btc-500/30">
            <Bitcoin className="h-7 w-7 text-btc-500" />
          </div>
          <h1 className="text-2xl font-bold text-white">{t('reg.title')}</h1>
          <p className="mt-2 text-sm text-slate-400">{t('reg.text')}</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4">
          <div>
            <label className="label-field">{t('reg.fullName')}</label>
            <div className="relative">
              <User className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder={t('reg.fullNamePh')}
                className="input-field pl-10"
              />
            </div>
          </div>

          <div>
            <label className="label-field">{t('reg.email')}</label>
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
            <label className="label-field">{t('reg.password')}</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" />
              <input
                type={showPw ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={t('reg.passwordPh')}
                className="input-field pl-10 pr-10"
              />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-300">
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {form.password && (
              <div className="mt-2">
                <div className="flex gap-1">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div key={i} className={`h-1.5 flex-1 rounded-full ${i < strength.score ? strength.color : 'bg-slate-700'}`} />
                  ))}
                </div>
                <div className="mt-1 text-xs text-slate-500">{t('reg.strength')}: {strength.label}</div>
              </div>
            )}
          </div>

          <div>
            <label className="label-field">{t('reg.confirm')}</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" />
              <input
                type={showPw ? 'text' : 'password'}
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                placeholder={t('reg.confirmPh')}
                className="input-field pl-10"
              />
            </div>
            {form.confirm && form.password !== form.confirm && (
              <div className="mt-1 text-xs text-red-400">{t('reg.pwMismatch')}</div>
            )}
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-slate-600/40 bg-night-700/40 p-3">
            <input
              type="checkbox"
              checked={form.terms}
              onChange={(e) => setForm({ ...form, terms: e.target.checked })}
              className="mt-0.5 h-5 w-5 rounded border-slate-500 bg-night-600 text-btc-500 focus:ring-btc-500/20"
            />
            <label className="text-sm text-slate-300">
              {t('reg.terms')}
            </label>
          </div>

          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
            {t('reg.registrati')}
          </button>

          <div className="text-center text-sm text-slate-400">
            {t('reg.haiAccount')} <Link to="/accedi" className="font-semibold text-btc-400 hover:underline">{t('reg.accedi')}</Link>
          </div>
        </form>

        <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-300">
          <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
          <span>{t('reg.warn')}</span>
        </div>
      </div>
      <Footer />
    </div>
  );
}

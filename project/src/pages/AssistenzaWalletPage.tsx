import { useState } from 'react';
import { Shield, AlertCircle, CheckCircle2, ArrowRight, Search, ExternalLink, Loader2, Send } from 'lucide-react';
import { Link, useRouter } from '@/lib/router';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { DemoBanner } from '@/components/DemoBanner';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/lang';
import { supabase, isSupabaseConfigured, generateRequestCode, PROBLEM_TYPES } from '@/lib/supabase';

type TxData = {
  status?: { confirmed?: boolean; block_height?: number; block_time?: number };
  vout?: { value?: number; scriptpubkey_address?: string }[];
};

const localeMap: Record<string, string> = { it: 'it-IT', en: 'en-US', fr: 'fr-FR', es: 'es-ES' };

export function AssistenzaWalletPage() {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const { t, lang } = useLang();

  const [formData, setFormData] = useState({
    problem_type: '',
    wallet_name: '',
    wallet_type: '',
    device: '',
    description: '',
    txid: '',
    btc_address: '',
    approximate_date: '',
    full_name: user?.user_metadata?.full_name || '',
    email: user?.email || '',
    privacy: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ code: string } | null>(null);
  const [error, setError] = useState('');

  // TX verification
  const [txInput, setTxInput] = useState('');
  const [txResult, setTxResult] = useState<null | { status: string; data?: TxData; error?: string }>(null);
  const [txLoading, setTxLoading] = useState(false);

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((p) => ({ ...p, [field]: value }));
  };

  const validateForm = (): string | null => {
    if (!formData.problem_type) return t('aw.valProblemType');
    if (!formData.wallet_name.trim()) return t('aw.valWalletName');
    if (!formData.wallet_type) return t('aw.valWalletType');
    if (!formData.description.trim()) return t('aw.valDesc');
    if (formData.description.trim().length < 20) return t('aw.valDescLen');
    if (!formData.full_name.trim()) return t('aw.valName');
    if (!formData.email.trim()) return t('aw.valEmail');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) return t('aw.valEmailFormat');
    if (!formData.privacy) return t('aw.valPrivacy');
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (!isSupabaseConfigured) {
        setError(t('aw.errDemo'));
        setSubmitting(false);
        return;
      }

      if (!user) {
        setError(t('aw.errLogin'));
        setSubmitting(false);
        setTimeout(() => navigate('/registrazione'), 2000);
        return;
      }

      const code = generateRequestCode();

      const { data, error: insertError } = await supabase
        .from('support_requests')
        .insert({
          code,
          problem_type: formData.problem_type,
          wallet_name: formData.wallet_name,
          wallet_type: formData.wallet_type,
          device: formData.device,
          description: formData.description,
          txid: formData.txid || null,
          btc_address: formData.btc_address || null,
          approximate_date: formData.approximate_date || null,
        })
        .select()
        .single();

      if (insertError || !data) {
        throw new Error(insertError?.message || 'Error');
      }

      await supabase.from('request_updates').insert({
        request_id: data.id,
        status: 'status.ricevuta',
        description: t('update.desc'),
      });

      await supabase.from('notifications').insert({
        title: t('notif.title'),
        description: t('notif.desc', { code }),
        request_id: data.id,
      });

      setSuccess({ code });
    } catch {
      setError(t('aw.errSave'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleTxVerify = async () => {
    if (!txInput.trim()) return;
    setTxLoading(true);
    setTxResult(null);
    try {
      const res = await fetch(`https://blockstream.info/api/tx/${txInput.trim()}`);
      if (!res.ok) {
        setTxResult({ status: 'error', error: t('aw.txNotFound') });
        return;
      }
      const data = await res.json();
      setTxResult({ status: 'ok', data });
    } catch {
      setTxResult({ status: 'error', error: t('aw.txNotAvail') });
    } finally {
      setTxLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-night-900">
        <DemoBanner />
        <Header />
        <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
          <div className="card text-center animate-fade-in">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-green-500/10 ring-1 ring-green-500/30">
              <CheckCircle2 className="h-8 w-8 text-green-400" />
            </div>
            <h1 className="text-2xl font-bold text-white">{t('aw.successTitle')}</h1>
            <p className="mt-3 text-slate-400">
              {t('aw.successText')}
            </p>
            <div className="mt-6 rounded-xl border border-btc-500/30 bg-btc-500/5 p-4">
              <div className="text-xs uppercase tracking-widest text-slate-500">{t('aw.codicePratica')}</div>
              <div className="mt-1 font-mono text-2xl font-bold text-btc-400">{success.code}</div>
            </div>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/dashboard" className="btn-primary w-full sm:w-auto">
                {t('home.ctaDashboard')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/assistenza-wallet" className="btn-secondary w-full sm:w-auto" onClick={() => { setSuccess(null); }}>
                {t('aw.nuovaRichiesta')}
              </Link>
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

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white sm:text-4xl">{t('aw.title')}</h1>
          <p className="mt-3 text-slate-400">
            {t('aw.text')}
          </p>
        </div>

        {!user && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-btc-500/20 bg-btc-500/5 p-4">
            <Shield className="h-5 w-5 flex-shrink-0 text-btc-400" />
            <div className="text-sm text-slate-300">
              {t('aw.loginRequired')}{' '}
              <Link to="/registrazione" className="font-semibold text-btc-400 hover:underline">{t('aw.registrati')}</Link> {t('aw.oppure')}{' '}
              <Link to="/accedi" className="font-semibold text-btc-400 hover:underline">{t('aw.accedi')}</Link> {t('aw.loginText')}
            </div>
          </div>
        )}

        {/* Security warning */}
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <AlertCircle className="h-5 w-5 flex-shrink-0 text-amber-400" />
          <div className="text-sm text-amber-100/80">
            {t('aw.warn')}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Sezione A */}
          <div className="card">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold text-white">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-btc-500/10 text-xs font-bold text-btc-400">A</span>
              {t('aw.secA')}
            </h2>
            <p className="mb-4 text-sm text-slate-500">{t('aw.secADesc')}</p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label-field">{t('aw.problemType')}</label>
                <select
                  value={formData.problem_type}
                  onChange={(e) => handleChange('problem_type', e.target.value)}
                  className="input-field"
                >
                  <option value="">{t('aw.problemPlaceholder')}</option>
                  {PROBLEM_TYPES.map((pk) => (
                    <option key={pk} value={pk}>{t(pk)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label-field">{t('aw.walletName')}</label>
                <input
                  type="text"
                  value={formData.wallet_name}
                  onChange={(e) => handleChange('wallet_name', e.target.value)}
                  placeholder={t('aw.walletNamePh')}
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-field">{t('aw.walletType')}</label>
                <select
                  value={formData.wallet_type}
                  onChange={(e) => handleChange('wallet_type', e.target.value)}
                  className="input-field"
                >
                  <option value="">{t('aw.walletTypePh')}</option>
                  <option value="software">{t('aw.walletTypeSoftware')}</option>
                  <option value="hardware">{t('aw.walletTypeHardware')}</option>
                  <option value="custodial">{t('aw.walletTypeCustodial')}</option>
                </select>
              </div>

              <div>
                <label className="label-field">{t('aw.device')}</label>
                <input
                  type="text"
                  value={formData.device}
                  onChange={(e) => handleChange('device', e.target.value)}
                  placeholder={t('aw.devicePh')}
                  className="input-field"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="label-field">{t('aw.descLabel')}</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  rows={5}
                  placeholder={t('aw.descPh')}
                  className="input-field resize-none"
                />
                <div className="mt-1 text-xs text-slate-500">{formData.description.length} {t('aw.caratteri')}</div>
              </div>
            </div>
          </div>

          {/* Sezione B */}
          <div className="card">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold text-white">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-600/30 text-xs font-bold text-slate-300">B</span>
              {t('aw.secB')}
            </h2>
            <p className="mb-4 text-sm text-slate-500">{t('aw.secBDesc')}</p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">{t('aw.txid')}</label>
                <input
                  type="text"
                  value={formData.txid}
                  onChange={(e) => handleChange('txid', e.target.value)}
                  placeholder={t('aw.txidPh')}
                  className="input-field font-mono text-xs"
                />
              </div>

              <div>
                <label className="label-field">{t('aw.btcAddr')}</label>
                <input
                  type="text"
                  value={formData.btc_address}
                  onChange={(e) => handleChange('btc_address', e.target.value)}
                  placeholder={t('aw.btcAddrPh')}
                  className="input-field font-mono text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="label-field">{t('aw.approxDate')}</label>
                <input
                  type="date"
                  value={formData.approximate_date}
                  onChange={(e) => handleChange('approximate_date', e.target.value)}
                  className="input-field"
                />
              </div>
            </div>
          </div>

          {/* Sezione C */}
          <div className="card">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold text-white">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-600/30 text-xs font-bold text-slate-300">C</span>
              {t('aw.secC')}
            </h2>
            <p className="mb-4 text-sm text-slate-500">{t('aw.secCDesc')}</p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">{t('aw.fullName')}</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => handleChange('full_name', e.target.value)}
                  placeholder={t('aw.fullNamePh')}
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-field">{t('aw.email')}</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder={t('aw.emailPh')}
                  className="input-field"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-start gap-3 rounded-lg border border-slate-600/40 bg-night-700/40 p-3">
                  <input
                    type="checkbox"
                    checked={formData.privacy}
                    onChange={(e) => handleChange('privacy', e.target.checked)}
                    className="mt-0.5 h-5 w-5 rounded border-slate-500 bg-night-600 text-btc-500 focus:ring-btc-500/20"
                  />
                  <label className="text-sm text-slate-300">
                    {t('aw.privacyText')}
                  </label>
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('aw.invioInCorso')}
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  {t('aw.invia')}
                </>
              )}
            </button>
          </div>
        </form>

        {/* TX Verification */}
        <div className="card mt-8">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold text-white">
            <Search className="h-5 w-5 text-btc-500" />
            {t('aw.txTitle')}
          </h2>
          <p className="mb-4 text-sm text-slate-500">
            {t('aw.txText')}
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={txInput}
              onChange={(e) => setTxInput(e.target.value)}
              placeholder={t('aw.txInputPh')}
              className="input-field font-mono text-xs flex-1"
            />
            <button onClick={handleTxVerify} disabled={txLoading || !txInput.trim()} className="btn-secondary">
              {txLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {t('aw.verifica')}
            </button>
          </div>

          {txResult?.status === 'error' && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-300">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <div>
                <p>{txResult.error}</p>
                <a
                  href={`https://blockstream.info/tx/${txInput}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-btc-400 hover:underline"
                >
                  {t('aw.consultaExplorer')}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}

          {txResult?.status === 'ok' && txResult.data && (
            <div className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-600/40 bg-night-700/40 p-3">
                  <div className="text-xs uppercase tracking-wider text-slate-500">{t('aw.txStato')}</div>
                  <div className="mt-1 flex items-center gap-2">
                    {txResult.data.status?.confirmed ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-green-400" />
                        <span className="text-sm font-medium text-green-400">{t('aw.txConfermata')}</span>
                      </>
                    ) : (
                      <>
                        <div className="h-4 w-4 rounded-full border-2 border-amber-400" />
                        <span className="text-sm font-medium text-amber-400">{t('aw.txNonConfermata')}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-600/40 bg-night-700/40 p-3">
                  <div className="text-xs uppercase tracking-wider text-slate-500">{t('aw.txConferme')}</div>
                  <div className="mt-1 text-sm font-medium text-white">
                    {txResult.data.status?.confirmed ? txResult.data.status.block_height?.toString() : t('aw.txConfermeVal')}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-600/40 bg-night-700/40 p-3">
                  <div className="text-xs uppercase tracking-wider text-slate-500">{t('aw.txData')}</div>
                  <div className="mt-1 text-sm font-medium text-white">
                    {txResult.data.status?.block_time
                      ? new Date(txResult.data.status.block_time * 1000).toLocaleString(localeMap[lang] || 'it-IT')
                      : t('aw.txNonDisponibile')}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-600/40 bg-night-700/40 p-3">
                  <div className="text-xs uppercase tracking-wider text-slate-500">{t('aw.txImporto')}</div>
                  <div className="mt-1 text-sm font-medium text-white">
                    {txResult.data.vout
                      ? `${(txResult.data.vout.reduce((sum: number, v) => sum + (v.value || 0), 0) / 100000000).toFixed(8)} BTC`
                      : t('aw.txNonDisponibile')}
                  </div>
                </div>
              </div>

              {txResult.data.vout && txResult.data.vout.length > 0 && (
                <div className="rounded-lg border border-slate-600/40 bg-night-700/40 p-3">
                  <div className="mb-2 text-xs uppercase tracking-wider text-slate-500">{t('aw.txOutput')}</div>
                  {txResult.data.vout.map((vout, i) => (
                    <div key={i} className="font-mono text-xs text-slate-300 break-all">
                      {vout.scriptpubkey_address || t('aw.txAddrNotAvail')}
                    </div>
                  ))}
                </div>
              )}

              <a
                href={`https://blockstream.info/tx/${txInput}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-btc-400 hover:underline"
              >
                {t('aw.vediExplorer')}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}

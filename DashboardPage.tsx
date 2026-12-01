import { useState, useEffect, useCallback } from 'react';
import { Loader2, AlertCircle, Search, Filter, ArrowLeft, Plus, Send, Bell, MessageSquare, CheckCircle2, Clock, Inbox, TrendingUp, ExternalLink, User as UserIcon, Trash2, Save, Lock, Mail, Upload, FileText, MapPin, CreditCard, CalendarDays, X } from 'lucide-react';
import { DashboardLayout, type DashboardSection } from '@/components/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { useRouter } from '@/lib/router';
import { supabase, generateRequestCode, PROBLEM_TYPES, REQUEST_STATUSES, type SupportRequest, type RequestUpdate, type Message, type Notification, type ProfileDocument } from '@/lib/supabase';
import { DemoBanner } from '@/components/DemoBanner';
import { useLang } from '@/lib/lang';

const localeMap: Record<string, string> = { it: 'it-IT', en: 'en-US', fr: 'fr-FR', es: 'es-ES' };

export function DashboardPage() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const { navigate } = useRouter();
  const { t, lang } = useLang();

  const [section, setSection] = useState<DashboardSection>('panoramica');
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [documents, setDocuments] = useState<ProfileDocument[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<SupportRequest | null>(null);
  const [requestUpdates, setRequestUpdates] = useState<RequestUpdate[]>([]);
  const [requestMessages, setRequestMessages] = useState<Message[]>([]);

  const [searchCode, setSearchCode] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [sortByDate, setSortByDate] = useState<'asc' | 'desc'>('desc');

  const [newRequest, setNewRequest] = useState({
    problem_type: '',
    wallet_name: '',
    description: '',
    txid: '',
    btc_address: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [newRequestError, setNewRequestError] = useState('');
  const [newRequestSuccess, setNewRequestSuccess] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [profileForm, setProfileForm] = useState({ full_name: '', address_line: '', city: '', postal_code: '', country: '', document_type: '', document_number: '', document_expiry: '', notify_on_status_change: true, notify_on_message: true, notify_on_request_created: true });
  const [profileSaved, setProfileSaved] = useState(false);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [documentError, setDocumentError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    try {
      const [reqRes, msgRes, notifRes, docRes] = await Promise.all([
        supabase.from('support_requests').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('messages').select('*, request:request_id(code)').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('profile_documents').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      ]);

      setRequests((reqRes.data as SupportRequest[]) || []);
      setMessages((msgRes.data as Message[]) || []);
      setNotifications((notifRes.data as Notification[]) || []);
      setDocuments((docRes.data as ProfileDocument[]) || []);
    } catch {
      // data load error — keep empty
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/accedi');
    }
    if (user) {
      loadData();
    }
  }, [user, loading, navigate, loadData]);

  useEffect(() => {
    if (profile) {
      setProfileForm({
        full_name: profile.full_name,
        address_line: profile.address_line || '',
        city: profile.city || '',
        postal_code: profile.postal_code || '',
        country: profile.country || '',
        document_type: profile.document_type || '',
        document_number: profile.document_number || '',
        document_expiry: profile.document_expiry || '',
        notify_on_status_change: profile.notify_on_status_change,
        notify_on_message: profile.notify_on_message,
        notify_on_request_created: profile.notify_on_request_created,
      });
    }
  }, [profile]);

  const unreadMessages = messages.filter((m) => !m.read && m.from_support).length;
  const unreadNotifications = notifications.filter((n) => !n.read).length;

  const openRequest = async (req: SupportRequest) => {
    setSelectedRequest(req);
    const [updRes, msgRes] = await Promise.all([
      supabase.from('request_updates').select('*').eq('request_id', req.id).order('created_at', { ascending: true }),
      supabase.from('messages').select('*').eq('request_id', req.id).order('created_at', { ascending: true }),
    ]);
    setRequestUpdates((updRes.data as RequestUpdate[]) || []);
    setRequestMessages((msgRes.data as Message[]) || []);
  };

  const filteredRequests = requests
    .filter((r) => !searchCode || r.code.toLowerCase().includes(searchCode.toLowerCase()))
    .filter((r) => !filterStatus || r.status === filterStatus)
    .sort((a, b) => {
      const cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sortByDate === 'desc' ? -cmp : cmp;
    });

  const counts = {
    aperte: requests.filter((r) => ['status.ricevuta', 'status.attesaVerifica'].includes(r.status)).length,
    inAnalisi: requests.filter((r) => r.status === 'status.inAnalisi').length,
    inAttesa: requests.filter((r) => r.status === 'status.attesaInfo').length,
    completate: requests.filter((r) => ['status.completata', 'status.chiusa'].includes(r.status)).length,
  };

  const handleNewRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewRequestError('');
    if (!newRequest.problem_type) return setNewRequestError(t('db.valProblemType'));
    if (!newRequest.wallet_name.trim()) return setNewRequestError(t('db.valWalletName'));
    if (newRequest.description.trim().length < 20) return setNewRequestError(t('db.valDescLen'));

    setSubmitting(true);
    try {
      const code = generateRequestCode();
      const { data, error: insertError } = await supabase
        .from('support_requests')
        .insert({
          code,
          problem_type: newRequest.problem_type,
          wallet_name: newRequest.wallet_name,
          description: newRequest.description,
          txid: newRequest.txid || null,
          btc_address: newRequest.btc_address || null,
        })
        .select()
        .single();

      if (insertError || !data) throw new Error(insertError?.message);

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

      setNewRequestSuccess(code);
      setNewRequest({ problem_type: '', wallet_name: '', description: '', txid: '', btc_address: '' });
      await loadData();
    } catch {
      setNewRequestError(t('db.errSave'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async () => {
    if (!replyText.trim() || !selectedRequest) return;
    try {
      await supabase.from('messages').insert({
        request_id: selectedRequest.id,
        body: replyText.trim(),
        from_support: false,
      });
      setReplyText('');
      const { data } = await supabase.from('messages').select('*').eq('request_id', selectedRequest.id).order('created_at', { ascending: true });
      setRequestMessages((data as Message[]) || []);
      await loadData();
    } catch {
      // ignore
    }
  };

  const markNotificationRead = async (id: string) => {
    await supabase.from('notifications').update({ read: true }).eq('id', id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markMessageRead = async (id: string) => {
    await supabase.from('messages').update({ read: true }).eq('id', id);
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read: true } : m)));
  };

  const handleUploadDocument = async (file: File | undefined) => {
    if (!user || !file) return;
    setDocumentError('');
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setDocumentError(t('db.errDocFormat'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setDocumentError(t('db.errDocSize'));
      return;
    }

    setUploadingDocument(true);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${user.id}/${crypto.randomUUID()}-${safeName}`;
    try {
      const { error: uploadError } = await supabase.storage.from('identity-documents').upload(storagePath, file, {
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) throw uploadError;

      const { data, error: metadataError } = await supabase.from('profile_documents').insert({
        document_type: profileForm.document_type || t('db.docIdentita'),
        original_name: file.name,
        storage_path: storagePath,
        mime_type: file.type,
        file_size: file.size,
      }).select().maybeSingle();
      if (metadataError || !data) {
        await supabase.storage.from('identity-documents').remove([storagePath]);
        throw metadataError || new Error('Document not registered');
      }
      setDocuments((previous) => [data as ProfileDocument, ...previous]);
    } catch {
      setDocumentError(t('db.errDocUpload'));
    } finally {
      setUploadingDocument(false);
    }
  };

  const handleViewDocument = async (document: ProfileDocument) => {
    const { data, error } = await supabase.storage.from('identity-documents').createSignedUrl(document.storage_path, 300);
    if (error || !data?.signedUrl) {
      setDocumentError(t('db.errDocOpen'));
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDeleteDocument = async (document: ProfileDocument) => {
    const { error: storageError } = await supabase.storage.from('identity-documents').remove([document.storage_path]);
    if (storageError) return setDocumentError(t('db.errDocDelete'));
    const { error: metadataError } = await supabase.from('profile_documents').delete().eq('id', document.id);
    if (metadataError) return setDocumentError(t('db.errDocList'));
    setDocuments((previous) => previous.filter((item) => item.id !== document.id));
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    await supabase.from('profiles').update({
      full_name: profileForm.full_name,
      address_line: profileForm.address_line,
      city: profileForm.city,
      postal_code: profileForm.postal_code,
      country: profileForm.country,
      document_type: profileForm.document_type,
      document_number: profileForm.document_number,
      document_expiry: profileForm.document_expiry || null,
      notify_on_status_change: profileForm.notify_on_status_change,
      notify_on_message: profileForm.notify_on_message,
      notify_on_request_created: profileForm.notify_on_request_created,
    }).eq('id', user.id);
    await refreshProfile();
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  const handleDeleteAccount = async () => {
    if (!user || !deleteConfirm) return;
    await supabase.from('profiles').delete().eq('id', user.id);
    await supabase.auth.signOut();
    navigate('/');
  };

  const formatDate = (d: string): string =>
    new Date(d).toLocaleDateString(localeMap[lang] || 'it-IT', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const statusColor = (status: string): string => {
    switch (status) {
      case 'status.ricevuta': return 'bg-blue-500/15 text-blue-400 border border-blue-500/30';
      case 'status.attesaVerifica': return 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30';
      case 'status.inAnalisi': return 'bg-amber-500/15 text-amber-400 border border-amber-500/30';
      case 'status.attesaInfo': return 'bg-orange-500/15 text-orange-400 border border-orange-500/30';
      case 'status.completata': return 'bg-green-500/15 text-green-400 border border-green-500/30';
      case 'status.chiusa': return 'bg-slate-500/15 text-slate-400 border border-slate-500/30';
      default: return 'bg-slate-500/15 text-slate-400 border border-slate-500/30';
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-night-900">
        <Loader2 className="h-8 w-8 animate-spin text-btc-500" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-night-900">
      <DemoBanner />
      <DashboardLayout
        section={section}
        setSection={setSection}
        unreadMessages={unreadMessages}
        unreadNotifications={unreadNotifications}
      >
        {/* PANORAMICA */}
        {section === 'panoramica' && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <h1 className="text-2xl font-bold text-white">{t('db.welcome')}</h1>
              <p className="mt-2 text-slate-400">{t('db.welcomeText')}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: t('db.richAperte'), value: counts.aperte, icon: Inbox, color: 'text-blue-400 bg-blue-500/10' },
                { label: t('db.inAnalisi'), value: counts.inAnalisi, icon: TrendingUp, color: 'text-amber-400 bg-amber-500/10' },
                { label: t('db.inAttesa'), value: counts.inAttesa, icon: Clock, color: 'text-orange-400 bg-orange-500/10' },
                { label: t('db.completate'), value: counts.completate, icon: CheckCircle2, color: 'text-green-400 bg-green-500/10' },
              ].map((stat, i) => (
                <div key={i} className="card">
                  <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${stat.color}`}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                  <div className="text-3xl font-bold text-white">{stat.value}</div>
                  <div className="mt-1 text-xs text-slate-500">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button onClick={() => setSection('nuova')} className="btn-primary">
                <Plus className="h-4 w-4" />
                {t('db.creaNuova')}
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {/* Ultime richieste */}
              <div className="card lg:col-span-2">
                <h3 className="mb-4 text-lg font-semibold text-white">{t('db.ultimeRichieste')}</h3>
                {requests.length === 0 ? (
                  <EmptyState icon={Inbox} text={t('db.nessunaRichiesta')} />
                ) : (
                  <div className="space-y-2">
                    {requests.slice(0, 5).map((r) => (
                      <button
                        key={r.id}
                        onClick={() => { openRequest(r); setSection('richieste'); }}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-700/40 bg-night-700/40 p-3 text-left transition-all hover:border-btc-500/30"
                      >
                        <div>
                          <div className="font-mono text-sm font-medium text-btc-400">{r.code}</div>
                          <div className="text-xs text-slate-500">{formatDate(r.created_at)}</div>
                        </div>
                        <span className={`badge ${statusColor(r.status)}`}>{t(r.status)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Ultimi aggiornamenti */}
              <div className="card">
                <h3 className="mb-4 text-lg font-semibold text-white">{t('db.ultimiAggiornamenti')}</h3>
                {notifications.length === 0 ? (
                  <EmptyState icon={Bell} text={t('db.nessunAggiornamento')} />
                ) : (
                  <div className="space-y-3">
                    {notifications.slice(0, 5).map((n) => (
                      <div key={n.id} className="flex items-start gap-2 border-b border-slate-700/20 pb-2 last:border-0">
                        <div className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${n.read ? 'bg-slate-600' : 'bg-btc-500'}`} />
                        <div>
                          <div className="text-sm font-medium text-slate-200">{n.title}</div>
                          <div className="text-xs text-slate-500">{formatDate(n.created_at)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Ultimi messaggi */}
            <div className="card">
              <h3 className="mb-4 text-lg font-semibold text-white">{t('db.ultimiMessaggi')}</h3>
              {messages.filter((m) => m.from_support).length === 0 ? (
                <EmptyState icon={MessageSquare} text={t('db.nessunMessaggio')} />
              ) : (
                <div className="space-y-2">
                  {messages.filter((m) => m.from_support).slice(0, 3).map((m) => (
                    <div key={m.id} className="rounded-xl border border-slate-700/40 bg-night-700/40 p-3">
                      <div className="text-sm text-slate-200">{m.body}</div>
                      <div className="mt-1 text-xs text-slate-500">{formatDate(m.created_at)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="text-xs text-slate-500">
              {t('db.ultimoAggiornamento')} {requests[0] ? formatDate(requests[0].updated_at) : t('db.nessunaAttivita')}
            </div>
          </div>
        )}

        {/* LE MIE RICHIESTE — list */}
        {section === 'richieste' && !selectedRequest && (
          <div className="space-y-6 animate-fade-in">
            <h1 className="text-2xl font-bold text-white">{t('db.richiesteTitle')}</h1>

            <div className="card">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    value={searchCode}
                    onChange={(e) => setSearchCode(e.target.value)}
                    placeholder={t('db.cercaCodice')}
                    className="input-field pl-10"
                  />
                </div>
                <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input-field sm:w-56">
                  <option value="">{t('db.tuttiStati')}</option>
                  {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{t(s)}</option>)}
                </select>
                <button onClick={() => setSortByDate(sortByDate === 'desc' ? 'asc' : 'desc')} className="btn-secondary text-xs">
                  <Filter className="h-4 w-4" />
                  {sortByDate === 'desc' ? t('db.piùRecenti') : t('db.menoRecenti')}
                </button>
              </div>

              {dataLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-btc-500" /></div>
              ) : filteredRequests.length === 0 ? (
                <EmptyState icon={Inbox} text={t('db.nessunaTrovata')} />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-700/40 text-left text-xs uppercase tracking-wider text-slate-500">
                        <th className="pb-3 pr-4">{t('db.colCodice')}</th>
                        <th className="pb-3 pr-4">{t('db.colDataApertura')}</th>
                        <th className="pb-3 pr-4">{t('db.colCategoria')}</th>
                        <th className="pb-3 pr-4">{t('db.colTxid')}</th>
                        <th className="pb-3 pr-4">{t('db.colStato')}</th>
                        <th className="pb-3 pr-4">{t('db.colUltimoAgg')}</th>
                        <th className="pb-3">{t('db.colAzione')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRequests.map((r) => (
                        <tr key={r.id} className="border-b border-slate-700/20 hover:bg-night-700/30">
                          <td className="py-3 pr-4 font-mono text-xs font-medium text-btc-400">{r.code}</td>
                          <td className="py-3 pr-4 text-xs text-slate-400">{formatDate(r.created_at)}</td>
                          <td className="py-3 pr-4 text-xs text-slate-300">{t(r.problem_type)}</td>
                          <td className="py-3 pr-4 font-mono text-xs text-slate-500">{r.txid ? `${r.txid.slice(0, 10)}...` : '—'}</td>
                          <td className="py-3 pr-4"><span className={`badge ${statusColor(r.status)}`}>{t(r.status)}</span></td>
                          <td className="py-3 pr-4 text-xs text-slate-400">{formatDate(r.updated_at)}</td>
                          <td className="py-3">
                            <button onClick={() => openRequest(r)} className="btn-ghost text-xs">
                              {t('db.visualizzaDettagli')}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* DETTAGLIO PRATICA */}
        {section === 'richieste' && selectedRequest && (
          <div className="space-y-6 animate-fade-in">
            <button onClick={() => setSelectedRequest(null)} className="btn-ghost text-sm">
              <ArrowLeft className="h-4 w-4" />
              {t('db.tornaRichieste')}
            </button>

            <div className="card">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="font-mono text-2xl font-bold text-btc-400">{selectedRequest.code}</div>
                  <div className="mt-1 text-sm text-slate-500">{t('db.apertaIl')} {formatDate(selectedRequest.created_at)}</div>
                </div>
                <span className={`badge ${statusColor(selectedRequest.status)} px-4 py-2 text-sm`}>{t(selectedRequest.status)}</span>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="text-xs uppercase tracking-wider text-slate-500">{t('db.tipoProblema')}</div>
                  <div className="mt-1 text-sm text-slate-200">{t(selectedRequest.problem_type)}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-slate-500">{t('db.wallet')}</div>
                  <div className="mt-1 text-sm text-slate-200">{selectedRequest.wallet_name} {selectedRequest.wallet_type && `(${selectedRequest.wallet_type})`}</div>
                </div>
                {selectedRequest.txid && (
                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-500">{t('db.txid')}</div>
                    <div className="mt-1 break-all font-mono text-xs text-slate-300">{selectedRequest.txid}</div>
                    <a href={`https://blockstream.info/tx/${selectedRequest.txid}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-btc-400 hover:underline">
                      {t('db.vediExplorer')} <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
                {selectedRequest.btc_address && (
                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-500">{t('db.indirizzoPubblico')}</div>
                    <div className="mt-1 break-all font-mono text-xs text-slate-300">{selectedRequest.btc_address}</div>
                  </div>
                )}
              </div>

              <div className="mt-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">{t('db.descInviata')}</div>
                <div className="mt-1 rounded-lg border border-slate-600/40 bg-night-700/40 p-3 text-sm text-slate-200">{selectedRequest.description}</div>
              </div>

              <div className="mt-4 text-xs text-slate-500">
                {t('db.ultimoAgg')} {formatDate(selectedRequest.updated_at)}
              </div>
            </div>

            {/* Cronologia */}
            <div className="card">
              <h3 className="mb-4 text-lg font-semibold text-white">{t('db.cronologia')}</h3>
              {requestUpdates.length === 0 ? (
                <p className="text-sm text-slate-500">{t('db.nessunEvento')}</p>
              ) : (
                <div className="space-y-4">
                  {requestUpdates.map((u) => (
                    <div key={u.id} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="h-3 w-3 rounded-full bg-btc-500 ring-4 ring-btc-500/10" />
                        <div className="h-full w-px bg-slate-700" />
                      </div>
                      <div className="pb-4">
                        <span className={`badge ${statusColor(u.status)} mb-1`}>{t(u.status)}</span>
                        <div className="text-sm text-slate-300">{u.description}</div>
                        <div className="mt-1 text-xs text-slate-500">{formatDate(u.created_at)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Messaggi del supporto */}
            <div className="card">
              <h3 className="mb-4 text-lg font-semibold text-white">{t('db.messaggiSupporto')}</h3>
              {requestMessages.length === 0 ? (
                <p className="text-sm text-slate-500">{t('db.nessunMsg')}</p>
              ) : (
                <div className="space-y-3">
                  {requestMessages.map((m) => (
                    <div key={m.id} className={`rounded-xl p-3 ${m.from_support ? 'border border-btc-500/20 bg-btc-500/5' : 'border border-slate-600/40 bg-night-700/40'}`}>
                      <div className="mb-1 text-xs font-medium text-slate-400">
                        {m.from_support ? t('db.supporto') : t('db.tu')} · {formatDate(m.created_at)}
                      </div>
                      <div className="text-sm text-slate-200">{m.body}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleReply()}
                  placeholder={t('db.rispondi')}
                  className="input-field flex-1"
                />
                <button onClick={handleReply} disabled={!replyText.trim()} className="btn-primary">
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* NUOVA RICHIESTA */}
        {section === 'nuova' && (
          <div className="space-y-6 animate-fade-in">
            <h1 className="text-2xl font-bold text-white">{t('db.nuovaTitle')}</h1>

            {newRequestSuccess ? (
              <div className="card text-center">
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-green-500/10 ring-1 ring-green-500/30">
                  <CheckCircle2 className="h-8 w-8 text-green-400" />
                </div>
                <h2 className="text-xl font-bold text-white">{t('db.nuovaSuccessTitle')}</h2>
                <p className="mt-3 text-slate-400">{t('db.nuovaSuccessText')}</p>
                <div className="mt-3 font-mono text-2xl font-bold text-btc-400">{newRequestSuccess}</div>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row justify-center">
                  <button onClick={() => { setNewRequestSuccess(null); setSection('richieste'); }} className="btn-primary">
                    {t('db.vaiRichieste')}
                  </button>
                  <button onClick={() => setNewRequestSuccess(null)} className="btn-secondary">
                    {t('db.altraRichiesta')}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleNewRequest} className="card space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-300">
                  <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  <span>{t('db.warnNew')}</span>
                </div>

                <div>
                  <label className="label-field">{t('aw.problemType')}</label>
                  <select value={newRequest.problem_type} onChange={(e) => setNewRequest({ ...newRequest, problem_type: e.target.value })} className="input-field">
                    <option value="">{t('aw.problemPlaceholder')}</option>
                    {PROBLEM_TYPES.map((pk) => <option key={pk} value={pk}>{t(pk)}</option>)}
                  </select>
                </div>

                <div>
                  <label className="label-field">{t('db.walletUsato')}</label>
                  <input type="text" value={newRequest.wallet_name} onChange={(e) => setNewRequest({ ...newRequest, wallet_name: e.target.value })} placeholder={t('db.walletUsatoPh')} className="input-field" />
                </div>

                <div>
                  <label className="label-field">{t('db.descProblema')}</label>
                  <textarea value={newRequest.description} onChange={(e) => setNewRequest({ ...newRequest, description: e.target.value })} rows={5} placeholder={t('db.descProblemaPh')} className="input-field resize-none" />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-field">{t('db.txidOpt')}</label>
                    <input type="text" value={newRequest.txid} onChange={(e) => setNewRequest({ ...newRequest, txid: e.target.value })} placeholder={t('db.txidOptPh')} className="input-field font-mono text-xs" />
                  </div>
                  <div>
                    <label className="label-field">{t('db.addrOpt')}</label>
                    <input type="text" value={newRequest.btc_address} onChange={(e) => setNewRequest({ ...newRequest, btc_address: e.target.value })} placeholder={t('db.addrOptPh')} className="input-field font-mono text-xs" />
                  </div>
                </div>

                {newRequestError && (
                  <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                    <AlertCircle className="h-5 w-5 flex-shrink-0" />
                    <span>{newRequestError}</span>
                  </div>
                )}

                <div className="flex justify-end gap-3">
                  <button type="button" onClick={() => setNewRequest({ problem_type: '', wallet_name: '', description: '', txid: '', btc_address: '' })} className="btn-secondary">
                    {t('db.annulla')}
                  </button>
                  <button type="submit" disabled={submitting} className="btn-primary">
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    {t('db.inviaRichiesta')}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* MESSAGGI */}
        {section === 'messaggi' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-white">{t('db.messaggiTitle')}</h1>
              {unreadMessages > 0 && (
                <span className="badge bg-btc-500/15 text-btc-400 border border-btc-500/30">
                  {unreadMessages} {t('db.nonLetti')}
                </span>
              )}
            </div>

            <div className="card">
              {messages.length === 0 ? (
                <EmptyState icon={MessageSquare} text={t('db.nessunMsgList')} />
              ) : (
                <div className="space-y-3">
                  {messages.map((m) => {
                    const reqCode = requests.find((r) => r.id === m.request_id)?.code || '—';
                    return (
                      <div
                        key={m.id}
                        onClick={() => { if (!m.read) markMessageRead(m.id); }}
                        className={`cursor-pointer rounded-xl border p-4 transition-all ${
                          m.from_support && !m.read
                            ? 'border-btc-500/30 bg-btc-500/5'
                            : 'border-slate-700/40 bg-night-700/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2">
                            {!m.read && m.from_support && <div className="h-2 w-2 rounded-full bg-btc-500" />}
                            <span className="text-xs font-medium text-slate-400">
                              {m.from_support ? t('db.supportoShort') : t('db.tu')}
                            </span>
                            <span className="font-mono text-xs text-btc-400">· {reqCode}</span>
                          </div>
                          <span className="text-xs text-slate-500">{formatDate(m.created_at)}</span>
                        </div>
                        <div className="mt-2 text-sm text-slate-200">{m.body}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* NOTIFICHE */}
        {section === 'notifiche' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-white">{t('db.notificheTitle')}</h1>
              {unreadNotifications > 0 && (
                <span className="badge bg-btc-500/15 text-btc-400 border border-btc-500/30">
                  {unreadNotifications} {t('db.nonLette')}
                </span>
              )}
            </div>

            <div className="card">
              {notifications.length === 0 ? (
                <EmptyState icon={Bell} text={t('db.nessunaNotifica')} />
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => {
                    const req = requests.find((r) => r.id === n.request_id);
                    return (
                      <div
                        key={n.id}
                        onClick={() => { if (!n.read) markNotificationRead(n.id); if (req) { openRequest(req); setSection('richieste'); } }}
                        className={`cursor-pointer rounded-xl border p-4 transition-all ${
                          !n.read ? 'border-btc-500/30 bg-btc-500/5' : 'border-slate-700/40 bg-night-700/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            {!n.read && <div className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-btc-500" />}
                            <div>
                              <div className="text-sm font-semibold text-white">{n.title}</div>
                              <div className="mt-1 text-sm text-slate-400">{n.description}</div>
                              {req && <div className="mt-1 font-mono text-xs text-btc-400">{req.code}</div>}
                            </div>
                          </div>
                          <span className="text-xs text-slate-500">{formatDate(n.created_at)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PROFILO */}
        {section === 'profilo' && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <h1 className="text-2xl font-bold text-white">{t('db.profiloTitle')}</h1>
              <p className="mt-2 text-slate-400">{t('db.profiloText')}</p>
            </div>

            <div className="card">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-btc-500/10 text-xl font-bold text-btc-400 ring-1 ring-btc-500/30">
                  {(profileForm.full_name || 'U')[0].toUpperCase()}
                </div>
                <div>
                  <div className="text-lg font-semibold text-white">{profile?.full_name || t('db.profiloCliente')}</div>
                  <div className="text-sm text-slate-500">{t('db.registratoIl')} {profile ? formatDate(profile.created_at) : '—'}</div>
                </div>
              </div>

              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white"><UserIcon className="h-5 w-5 text-btc-500" /> {t('db.datiPersonali')}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label-field">{t('reg.fullName')}</label>
                  <div className="relative"><UserIcon className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" /><input type="text" value={profileForm.full_name} onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })} className="input-field pl-10" /></div>
                </div>
                <div>
                  <label className="label-field">{t('reg.email')}</label>
                  <div className="relative"><Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" /><input type="email" value={user.email || ''} disabled className="input-field pl-10 opacity-60" /></div>
                </div>
                <div>
                  <label className="label-field">{t('db.paese')}</label>
                  <input type="text" value={profileForm.country} onChange={(e) => setProfileForm({ ...profileForm, country: e.target.value })} className="input-field" />
                </div>
              </div>

              <h2 className="mb-4 mt-7 flex items-center gap-2 text-lg font-semibold text-white"><MapPin className="h-5 w-5 text-btc-500" /> {t('db.indirizzoResidenza')}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><label className="label-field">{t('db.indirizzo')}</label><input type="text" value={profileForm.address_line} onChange={(e) => setProfileForm({ ...profileForm, address_line: e.target.value })} placeholder={t('db.indirizzoPh')} className="input-field" /></div>
                <div><label className="label-field">{t('db.città')}</label><input type="text" value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} className="input-field" /></div>
                <div><label className="label-field">{t('db.cap')}</label><input type="text" inputMode="numeric" value={profileForm.postal_code} onChange={(e) => setProfileForm({ ...profileForm, postal_code: e.target.value })} className="input-field" /></div>
              </div>

              <h2 className="mb-4 mt-7 flex items-center gap-2 text-lg font-semibold text-white"><CreditCard className="h-5 w-5 text-btc-500" /> {t('db.docIdentita')}</h2>
              <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-sm text-amber-300">
                <AlertCircle className="h-5 w-5 flex-shrink-0" />
                <span>{t('db.docWarn')}</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label-field">{t('db.tipoDoc')}</label><select value={profileForm.document_type} onChange={(e) => setProfileForm({ ...profileForm, document_type: e.target.value })} className="input-field"><option value="">{t('db.selezionaDoc')}</option><option value={t('db.docCarta')}>{t('db.docCarta')}</option><option value={t('db.docPassaporto')}>{t('db.docPassaporto')}</option><option value={t('db.docPatente')}>{t('db.docPatente')}</option></select></div>
                <div><label className="label-field">{t('db.numDoc')}</label><input type="text" value={profileForm.document_number} onChange={(e) => setProfileForm({ ...profileForm, document_number: e.target.value })} className="input-field" /></div>
                <div><label className="label-field">{t('db.scadenza')}</label><div className="relative"><CalendarDays className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" /><input type="date" value={profileForm.document_expiry} onChange={(e) => setProfileForm({ ...profileForm, document_expiry: e.target.value })} className="input-field pl-10" /></div></div>
                <div className="flex items-end"><div className={`badge ${profile?.document_verified ? 'bg-green-500/15 text-green-400 border border-green-500/30' : 'bg-slate-500/15 text-slate-400 border border-slate-500/30'} mb-1`}>{profile?.document_verified ? t('db.docVerificato') : t('db.docInAttesa')}</div></div>
              </div>

              <div className="mt-7 border-t border-slate-700/30 pt-5">
                <h3 className="mb-3 text-sm font-semibold text-white">{t('db.prefNotifiche')}</h3>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 text-sm text-slate-300"><input type="checkbox" checked={profileForm.notify_on_request_created} onChange={(e) => setProfileForm({ ...profileForm, notify_on_request_created: e.target.checked })} className="h-5 w-5 rounded border-slate-500 bg-night-600 text-btc-500" /> {t('db.notifCreated')}</label>
                  <label className="flex items-center gap-3 text-sm text-slate-300"><input type="checkbox" checked={profileForm.notify_on_status_change} onChange={(e) => setProfileForm({ ...profileForm, notify_on_status_change: e.target.checked })} className="h-5 w-5 rounded border-slate-500 bg-night-600 text-btc-500" /> {t('db.notifStatus')}</label>
                  <label className="flex items-center gap-3 text-sm text-slate-300"><input type="checkbox" checked={profileForm.notify_on_message} onChange={(e) => setProfileForm({ ...profileForm, notify_on_message: e.target.checked })} className="h-5 w-5 rounded border-slate-500 bg-night-600 text-btc-500" /> {t('db.notifMsg')}</label>
                </div>
              </div>

              {profileSaved && <div className="mt-4 flex items-center gap-2 rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-300"><CheckCircle2 className="h-4 w-4" /> {t('db.profiloSalvato')}</div>}
              <div className="mt-6 flex justify-end"><button onClick={handleSaveProfile} className="btn-primary"><Save className="h-4 w-4" /> {t('db.salvaModifiche')}</button></div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 text-lg font-semibold text-white"><FileText className="h-5 w-5 text-btc-500" /> {t('db.documentiCaricati')}</h2><p className="mt-1 text-sm text-slate-500">{t('db.docDesc')}</p></div><label className="btn-primary cursor-pointer"><Upload className="h-4 w-4" /> {uploadingDocument ? t('db.caricamento') : t('db.caricaDoc')}<input type="file" accept="application/pdf,image/jpeg,image/png" className="hidden" disabled={uploadingDocument} onChange={(e) => { void handleUploadDocument(e.target.files?.[0]); e.currentTarget.value = ''; }} /></label></div>
              {documentError && <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"><AlertCircle className="h-4 w-4" />{documentError}</div>}
              {documents.length === 0 ? <EmptyState icon={FileText} text={t('db.nessunDoc')} /> : <div className="mt-5 space-y-2">{documents.map((document) => <div key={document.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/40 bg-night-700/40 p-3"><div className="flex min-w-0 items-center gap-3"><FileText className="h-5 w-5 flex-shrink-0 text-btc-400" /><div className="min-w-0"><div className="truncate text-sm font-medium text-slate-200">{document.original_name}</div><div className="text-xs text-slate-500">{document.document_type} · {Math.ceil(document.file_size / 1024)} KB · {formatDate(document.created_at)}</div></div></div><div className="flex flex-shrink-0 gap-2"><button onClick={() => void handleViewDocument(document)} className="btn-ghost text-xs">{t('db.apri')}</button><button onClick={() => void handleDeleteDocument(document)} className="btn-ghost text-xs text-red-400"><X className="h-4 w-4" /> {t('db.rimuovi')}</button></div></div>)}</div>}
            </div>

            <div className="card"><h3 className="mb-3 text-sm font-semibold text-white">{t('db.modificaPassword')}</h3><p className="text-sm text-slate-400">{t('db.modificaPwText')}</p><div className="mt-4"><button onClick={() => navigate('/recupero-password')} className="btn-secondary"><Lock className="h-4 w-4" /> {t('db.richiediCambio')}</button></div></div>

            <div className="card border-red-500/20 bg-red-500/5"><h3 className="mb-3 text-sm font-semibold text-red-400">{t('db.cancellazioneTitle')}</h3><p className="text-sm text-slate-400">{t('db.cancellazioneText')}</p>{!deleteConfirm ? <button onClick={() => setDeleteConfirm(true)} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-red-500/30 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /> {t('db.richiediCancellazione')}</button> : <div className="mt-4 space-y-3"><div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{t('db.confermaCancellazioneText')}</div><div className="flex gap-3"><button onClick={handleDeleteAccount} className="inline-flex items-center gap-2 rounded-xl bg-red-500/20 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-500/30"><Trash2 className="h-4 w-4" /> {t('db.confermaCancellazione')}</button><button onClick={() => setDeleteConfirm(false)} className="btn-ghost text-sm">{t('db.annulla')}</button></div></div>}</div>
          </div>
        )}

        {/* CENTRO ASSISTENZA */}
        {section === 'assistenza' && (
          <div className="space-y-6 animate-fade-in">
            <h1 className="text-2xl font-bold text-white">{t('db.assistenzaTitle')}</h1>

            <div className="card">
              <h3 className="mb-4 text-lg font-semibold text-white">{t('db.faqTitle')}</h3>
              <div className="space-y-4">
                {[
                  { q: t('db.faq1q'), a: t('db.faq1a') },
                  { q: t('db.faq2q'), a: t('db.faq2a') },
                  { q: t('db.faq3q'), a: t('db.faq3a') },
                  { q: t('db.faq4q'), a: t('db.faq4a') },
                  { q: t('db.faq5q'), a: t('db.faq5a') },
                ].map((faq, i) => (
                  <details key={i} className="group rounded-xl border border-slate-700/40 bg-night-700/40 p-4">
                    <summary className="flex cursor-pointer items-center justify-between text-sm font-medium text-slate-200">
                      {faq.q}
                      <span className="text-btc-400 group-open:rotate-180 transition-transform">▾</span>
                    </summary>
                    <p className="mt-3 text-sm text-slate-400">{faq.a}</p>
                  </details>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 className="mb-3 text-lg font-semibold text-white">{t('db.aiutoTitle')}</h3>
              <p className="text-sm text-slate-400">{t('db.aiutoText')}</p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <button onClick={() => setSection('nuova')} className="btn-primary">
                  <Plus className="h-4 w-4" />
                  {t('dl.nuova')}
                </button>
                <button onClick={() => setSection('richieste')} className="btn-secondary">
                  <Inbox className="h-4 w-4" />
                  {t('dl.richieste')}
                </button>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </div>
  );
}

function EmptyState({ icon: Icon, text }: { icon: typeof Inbox; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-night-600/50">
        <Icon className="h-6 w-6 text-slate-500" />
      </div>
      <p className="text-sm text-slate-500">{text}</p>
    </div>
  );
}

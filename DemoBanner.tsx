import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useLang } from '@/lib/lang';

export function DemoBanner() {
  const { t } = useLang();
  if (isSupabaseConfigured) return null;
  return (
    <div className="flex items-center justify-center gap-2 bg-amber-500/10 px-4 py-2 text-center text-xs font-medium text-amber-400 border-b border-amber-500/20">
      <AlertTriangle className="h-4 w-4 flex-shrink-0" />
      <span>{t('demo.text')}</span>
    </div>
  );
}

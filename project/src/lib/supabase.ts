import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export type SupportRequest = {
  id: string;
  code: string;
  user_id: string;
  problem_type: string;
  wallet_name: string;
  wallet_type: string;
  device: string;
  description: string;
  txid: string | null;
  btc_address: string | null;
  approximate_date: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

export type RequestUpdate = {
  id: string;
  request_id: string;
  status: string;
  description: string;
  created_at: string;
  created_by: string | null;
};

export type Message = {
  id: string;
  request_id: string;
  user_id: string;
  from_support: boolean;
  body: string;
  read: boolean;
  created_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  request_id: string | null;
  read: boolean;
  created_at: string;
};

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  address_line: string;
  city: string;
  postal_code: string;
  country: string;
  document_type: string;
  document_number: string;
  document_expiry: string | null;
  document_verified: boolean;
  document_verified_at: string | null;
  created_at: string;
  updated_at: string;
  notify_on_status_change: boolean;
  notify_on_message: boolean;
  notify_on_request_created: boolean;
};

export type ProfileDocument = {
  id: string;
  user_id: string;
  document_type: string;
  original_name: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  created_at: string;
};

export const REQUEST_STATUSES = [
  'status.ricevuta',
  'status.attesaVerifica',
  'status.inAnalisi',
  'status.attesaInfo',
  'status.completata',
  'status.chiusa',
] as const;

export const PROBLEM_TYPES = [
  'problem.pw',
  'problem.device',
  'problem.notOpen',
  'problem.seed',
  'problem.sync',
  'problem.verify',
  'problem.other',
] as const;

export function generateRequestCode(): string {
  const year = new Date().getFullYear();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `BTC-${year}-${random}`;
}

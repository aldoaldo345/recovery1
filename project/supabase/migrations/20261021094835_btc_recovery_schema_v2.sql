/*
# BTC Recovery — Schema completo

## Tabelle create
- `profiles`: profili cliente collegati agli account di autenticazione.
- `support_requests`: richieste di assistenza wallet con codice pratica univoco.
- `request_updates`: cronologia degli eventi per ogni richiesta.
- `messages`: messaggi tra cliente e supporto, associati a una pratica.
- `notifications`: notifiche generate da eventi effettivi per il cliente.

## Sicurezza
- RLS attivata su ogni tabella.
- Policy owner-scoped: ogni cliente vede solo le proprie righe.
- `support_requests.user_id` ha DEFAULT auth.uid() per consentire insert senza passare user_id.
- `request_updates`, `messages`, `notifications` sono scoperate tramite EXISTS su support_requests.user_id.
- Funzione SECURITY DEFINER `handle_new_user` crea automaticamente il profilo alla registrazione.
- Trigger per updated_at automatico.
- Nessuna chiave privata/seed phrase viene mai archiviata.
*/

-- =========================================================
-- profiles
-- =========================================================
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  notify_on_status_change boolean NOT NULL DEFAULT true,
  notify_on_message boolean NOT NULL DEFAULT true,
  notify_on_request_created boolean NOT NULL DEFAULT true
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

-- =========================================================
-- support_requests
-- =========================================================
CREATE TABLE IF NOT EXISTS support_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  problem_type text NOT NULL,
  wallet_name text NOT NULL DEFAULT '',
  wallet_type text NOT NULL DEFAULT '',
  device text NOT NULL DEFAULT '',
  description text NOT NULL,
  txid text,
  btc_address text,
  approximate_date date,
  status text NOT NULL DEFAULT 'Richiesta ricevuta',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE support_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_requests" ON support_requests;
CREATE POLICY "select_own_requests" ON support_requests FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_requests" ON support_requests;
CREATE POLICY "insert_own_requests" ON support_requests FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_requests" ON support_requests;
CREATE POLICY "update_own_requests" ON support_requests FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_requests" ON support_requests;
CREATE POLICY "delete_own_requests" ON support_requests FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_support_requests_user_id ON support_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_support_requests_status ON support_requests(status);
CREATE INDEX IF NOT EXISTS idx_support_requests_code ON support_requests(code);

-- =========================================================
-- request_updates (cronologia)
-- =========================================================
CREATE TABLE IF NOT EXISTS request_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES support_requests(id) ON DELETE CASCADE,
  status text NOT NULL,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid
);

ALTER TABLE request_updates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_updates" ON request_updates;
CREATE POLICY "select_own_updates" ON request_updates FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM support_requests sr WHERE sr.id = request_updates.request_id AND sr.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_updates" ON request_updates;
CREATE POLICY "insert_own_updates" ON request_updates FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM support_requests sr WHERE sr.id = request_updates.request_id AND sr.user_id = auth.uid())
  );

CREATE INDEX IF NOT EXISTS idx_request_updates_request_id ON request_updates(request_id);

-- =========================================================
-- messages
-- =========================================================
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES support_requests(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  from_support boolean NOT NULL DEFAULT false,
  body text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_messages" ON messages;
CREATE POLICY "select_own_messages" ON messages FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM support_requests sr WHERE sr.id = messages.request_id AND sr.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_own_messages" ON messages;
CREATE POLICY "insert_own_messages" ON messages FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM support_requests sr WHERE sr.id = messages.request_id AND sr.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_own_messages" ON messages;
CREATE POLICY "update_own_messages" ON messages FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM support_requests sr WHERE sr.id = messages.request_id AND sr.user_id = auth.uid())
  );

CREATE INDEX IF NOT EXISTS idx_messages_request_id ON messages(request_id);
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id);

-- =========================================================
-- notifications
-- =========================================================
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  request_id uuid REFERENCES support_requests(id) ON DELETE CASCADE,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_notifications" ON notifications;
CREATE POLICY "select_own_notifications" ON notifications FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_notifications" ON notifications;
CREATE POLICY "insert_own_notifications" ON notifications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_notifications" ON notifications;
CREATE POLICY "update_own_notifications" ON notifications FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_notifications" ON notifications;
CREATE POLICY "delete_own_notifications" ON notifications FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);

-- =========================================================
-- Funzione: crea profilo automaticamente alla registrazione
-- =========================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================================
-- Trigger: aggiorna updated_at
-- =========================================================
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  new.updated_at = now();
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS support_requests_updated_at ON support_requests;
CREATE TRIGGER support_requests_updated_at BEFORE UPDATE ON support_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

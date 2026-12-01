/*
# Profilo cliente completo e documenti privati

## Scopo
Estende il profilo cliente con i dati minimi necessari per una registrazione completa e aggiunge il caricamento sicuro dei documenti di identità.

## Modifiche a `profiles`
- `address_line`: indirizzo di residenza.
- `city`: città.
- `postal_code`: CAP.
- `country`: paese.
- `document_type`: tipo di documento.
- `document_number`: numero del documento.
- `document_expiry`: data di scadenza del documento.
- `document_verified`: stato di verifica riservato al personale autorizzato.
- `document_verified_at`: data di verifica riservata al personale autorizzato.

## Nuova tabella `profile_documents`
- Metadati dei file caricati, senza contenere il file nel database.
- Ogni riga appartiene a un solo cliente tramite `user_id`.
- `storage_path` identifica il file nell'archivio privato.
- Tipo e dimensione vengono registrati per audit e visualizzazione.

## Archivio file
- Bucket privato `identity-documents`.
- I file devono essere salvati nella cartella dell'UUID dell'utente.
- Sono ammessi PDF, JPEG e PNG, con limite di 10 MB per file.
- I file non sono pubblici e non vengono serviti tramite URL permanenti.

## Sicurezza
- RLS attiva su `profile_documents`.
- Policy CRUD limitate al proprietario autenticato.
- Il cliente può modificare solo i propri dati anagrafici e preferenze, non lo stato di verifica.
- Policy Storage limitate alla cartella dell'utente autenticato.
- Il frontend deve validare tipo e dimensione prima dell'upload; il bucket applica gli stessi limiti lato server.
*/

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS address_line text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS postal_code text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'Italia',
  ADD COLUMN IF NOT EXISTS document_type text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS document_number text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS document_expiry date,
  ADD COLUMN IF NOT EXISTS document_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS document_verified_at timestamptz;

GRANT SELECT ON public.profiles TO authenticated;
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (
  full_name, address_line, city, postal_code, country,
  document_type, document_number, document_expiry,
  notify_on_status_change, notify_on_message, notify_on_request_created
) ON public.profiles TO authenticated;

CREATE TABLE IF NOT EXISTS public.profile_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  original_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  file_size bigint NOT NULL CHECK (file_size > 0 AND file_size <= 10485760),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profile_documents ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profile_documents TO authenticated;

DROP POLICY IF EXISTS "select_own_profile_documents" ON public.profile_documents;
CREATE POLICY "select_own_profile_documents" ON public.profile_documents FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_profile_documents" ON public.profile_documents;
CREATE POLICY "insert_own_profile_documents" ON public.profile_documents FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_profile_documents" ON public.profile_documents;
CREATE POLICY "update_own_profile_documents" ON public.profile_documents FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_profile_documents" ON public.profile_documents;
CREATE POLICY "delete_own_profile_documents" ON public.profile_documents FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_profile_documents_user_id ON public.profile_documents(user_id);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'identity-documents',
  'identity-documents',
  false,
  10485760,
  ARRAY['application/pdf', 'image/jpeg', 'image/png']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png']::text[];

DROP POLICY IF EXISTS "select_own_identity_documents" ON storage.objects;
CREATE POLICY "select_own_identity_documents" ON storage.objects FOR SELECT
  TO authenticated USING (
    bucket_id = 'identity-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "insert_own_identity_documents" ON storage.objects;
CREATE POLICY "insert_own_identity_documents" ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (
    bucket_id = 'identity-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "update_own_identity_documents" ON storage.objects;
CREATE POLICY "update_own_identity_documents" ON storage.objects FOR UPDATE
  TO authenticated USING (
    bucket_id = 'identity-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  ) WITH CHECK (
    bucket_id = 'identity-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "delete_own_identity_documents" ON storage.objects;
CREATE POLICY "delete_own_identity_documents" ON storage.objects FOR DELETE
  TO authenticated USING (
    bucket_id = 'identity-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

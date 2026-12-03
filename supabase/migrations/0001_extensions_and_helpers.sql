-- 0001_extensions_and_helpers.sql
-- Ekstensi dasar dan fungsi helper untuk timestamp otomatis

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Trigger function untuk memperbarui kolom updated_at secara otomatis dalam UTC
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

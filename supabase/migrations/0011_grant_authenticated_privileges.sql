-- 0011_grant_authenticated_privileges.sql
-- Memberikan izin akses tabel & sequence di schema public kepada role authenticated
-- (RLS pada masing-masing tabel tetap membatasi akses per auth.uid() = user_id)

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Pastikan fungsi seeding SECURITY DEFINER tidak dapat dipanggil langsung oleh client
REVOKE ALL ON FUNCTION public.seed_zenith_user_workspace(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

-- Backfill aman untuk akun yang sudah dibuat sebelum trigger aktif
DO $$
DECLARE
  u record;
BEGIN
  FOR u IN SELECT id FROM auth.users LOOP
    PERFORM public.seed_zenith_user_workspace(u.id);
  END LOOP;
END;
$$;

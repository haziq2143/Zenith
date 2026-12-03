-- 0010_seed_initial_data.sql
-- Fungsi provisioning workspace privat saat akun pengguna dibuat di Supabase Auth

CREATE OR REPLACE FUNCTION public.seed_zenith_user_workspace(target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (target_user_id, '')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_settings (user_id)
  VALUES (target_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.prayer_preferences (user_id)
  VALUES (target_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.activity_categories (user_id, name, slug, color_token, is_default)
  VALUES
    (target_user_id, 'Fokus Mendalam', 'deep-work', 'navy', true),
    (target_user_id, 'Pembelajaran', 'learning', 'gold', true),
    (target_user_id, 'Kesehatan & Fisik', 'physical', 'burgundy', true),
    (target_user_id, 'Membaca & Riset', 'reading', 'slate', true),
    (target_user_id, 'Refleksi & Jurnal', 'reflection', 'stone', true),
    (target_user_id, 'Pribadi & Rutinitas', 'personal', 'ivory', true)
  ON CONFLICT (user_id, slug) DO NOTHING;

  INSERT INTO public.learning_subjects (user_id, name, slug, description, sort_order)
  VALUES
    (target_user_id, 'Data Science', 'data-science', 'Analisis data, pemodelan prediktif, dan rekayasa fitur.', 1),
    (target_user_id, 'Mathematics', 'mathematics', 'Aljabar linear, kalkulus, dan struktur matematika formal.', 2),
    (target_user_id, 'Statistics', 'statistics', 'Probabilitas, inferensi statistik, dan desain eksperimen.', 3),
    (target_user_id, 'Programming', 'programming', 'Rekayasa perangkat lunak, algoritma, dan arsitektur sistem.', 4),
    (target_user_id, 'World History', 'world-history', 'Peradaban, perubahan sosial, dan dinamika sejarah global.', 5),
    (target_user_id, 'Psychology', 'psychology', 'Kognisi, perilaku manusia, dan psikologi kebiasaan.', 6),
    (target_user_id, 'Philosophy', 'philosophy', 'Logika, epistemologi, etika, dan filsafat praktis.', 7),
    (target_user_id, 'Economics', 'economics', 'Ekonomi mikro, makro, insentif, dan kebijakan publik.', 8),
    (target_user_id, 'Politics & Geopolitics', 'politics-geopolitics', 'Sistem politik, hubungan internasional, dan strategi kawasan.', 9),
    (target_user_id, 'Science & Technology', 'science-technology', 'Perkembangan sains fundamental dan teknologi modern.', 10),
    (target_user_id, 'English', 'english', 'Kemampuan membaca kritis, menulis analitis, dan komunikasi.', 11)
  ON CONFLICT (user_id, slug) DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.seed_zenith_user_workspace(NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

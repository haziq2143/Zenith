import { describe, expect, it } from 'vitest';
import { activityInputSchema } from '@/modules/schedule/schemas';
import { bookInputSchema } from '@/modules/library/schemas';
import { prayerPreferencesSchema } from '@/modules/prayer/schemas';
import { knowledgeNoteSchema } from '@/modules/journal/schemas';
import { learningJournalLinkSchema } from '@/modules/learning/schemas';

describe('Zod domain schemas', () => {
  it('menolak aktivitas jika waktu selesai lebih awal dari waktu mulai', () => {
    const parsed = activityInputSchema.safeParse({
      title: 'Sesi Fokus',
      scheduled_date: '2026-12-02',
      start_time: '14:00',
      end_time: '13:00',
    });
    expect(parsed.success).toBe(false);
  });

  it('menolak buku jika current_page melebihi total_pages', () => {
    const parsed = bookInputSchema.safeParse({
      title: 'Buku Uji',
      author: 'Penulis',
      total_pages: 200,
      current_page: 250,
    });
    expect(parsed.success).toBe(false);
  });

  it('menolak koordinat waktu salat di luar rentang valid', () => {
    const parsed = prayerPreferencesSchema.safeParse({
      location_label: 'Invalid',
      latitude: 120,
      longitude: 106.8,
      calculation_method: 'kemenag',
      madhab: 'shafi',
      timezone: 'Asia/Jakarta',
    });
    expect(parsed.success).toBe(false);
  });

  it('memvalidasi kategori dan URL sumber pada catatan pembelajaran', () => {
    const validNote = knowledgeNoteSchema.safeParse({
      title: 'Ringkasan Artikel AI Safety',
      category: 'artikel',
      source_url: 'https://example.com/artikel',
      content_markdown: 'Poin utama artikel...',
    });
    expect(validNote.success).toBe(true);

    const invalidUrl = knowledgeNoteSchema.safeParse({
      title: 'Catatan Uji',
      category: 'belajar',
      source_url: 'bukan-url-valid',
      content_markdown: 'Isi...',
    });
    expect(invalidUrl.success).toBe(false);
  });

  it('memvalidasi link jurnal belajar per bidang', () => {
    const valid = learningJournalLinkSchema.safeParse({
      subject_id: '11111111-1111-4111-8111-111111111111',
      url: 'https://arxiv.org/abs/1706.03762',
    });
    expect(valid.success).toBe(true);

    const invalid = learningJournalLinkSchema.safeParse({
      subject_id: '11111111-1111-4111-8111-111111111111',
      url: 'not-a-url',
    });
    expect(invalid.success).toBe(false);
  });
});

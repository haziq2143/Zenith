import { describe, expect, it } from 'vitest';
import { activityInputSchema } from '@/modules/schedule/schemas';
import { bookInputSchema } from '@/modules/library/schemas';
import { prayerPreferencesSchema } from '@/modules/prayer/schemas';
import { knowledgeNoteSchema } from '@/modules/journal/schemas';
import { learningJournalLinkSchema } from '@/modules/learning/schemas';
import {
  competitionInputSchema,
  taskInputSchema,
} from '@/modules/tasks/schemas';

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

  it('memvalidasi skema lomba dan tugas termasuk URL serta relasi opsional', () => {
    const validCompetition = competitionInputSchema.safeParse({
      title: 'GEMASTIK Data Mining 2026',
      organizer: 'Kemendikbudristek',
      category: 'AI & Data',
      status: 'in_progress',
      registration_deadline: '2026-12-10',
      submission_deadline: '2026-12-20',
      event_date: '',
      team_info: 'Tim Zenith (3 orang)',
      url: 'https://gemastik.kemdikbud.go.id',
      result_notes: '',
      notes: 'Fokus eksperimen baseline dulu.',
    });
    expect(validCompetition.success).toBe(true);

    const invalidCompetition = competitionInputSchema.safeParse({
      title: 'Lomba X',
      url: 'bukan-url',
    });
    expect(invalidCompetition.success).toBe(false);

    const validTask = taskInputSchema.safeParse({
      title: 'Finalisasi paper GEMASTIK',
      description: 'Review tabel metrik dan kesimpulan',
      status: 'in_progress',
      priority: 'high',
      context_label: 'Lomba',
      due_date: '2026-12-18',
      due_time: '23:59',
      competition_id: '11111111-1111-4111-8111-111111111111',
      subject_id: '',
      submission_url: 'https://gemastik.kemdikbud.go.id/submit',
    });
    expect(validTask.success).toBe(true);

    const invalidTask = taskInputSchema.safeParse({
      title: '',
      priority: 'invalid',
    });
    expect(invalidTask.success).toBe(false);
  });
});

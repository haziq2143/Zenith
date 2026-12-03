'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, CheckCircle2, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Textarea } from '@/components/ui/input';
import { formatDurationMinutes, formatShortDate } from '@/lib/dates/timezone';
import type { AnalyticsOverview, PeriodMetrics } from '../service';
import { saveMonthlyReviewAction, saveWeeklyReviewAction } from '../actions';

interface AnalyticsClientProps {
  overview: AnalyticsOverview;
}

function DeltaLabel({ current, previous, unit = '' }: { current: number; previous: number; unit?: string }) {
  if (previous === 0 && current === 0) {
    return <span className="text-[11px] text-[var(--ink-muted)]">Belum ada data pembanding</span>;
  }
  if (previous === 0) {
    return <span className="text-[11px] text-[var(--forest-700)]">Baru tercatat periode ini</span>;
  }
  const diff = current - previous;
  const pct = Math.round((diff / previous) * 100);
  const sign = diff > 0 ? '+' : '';
  return (
    <span
      className={`text-[11px] font-mono tabular-nums ${
        diff > 0
          ? 'text-[var(--forest-700)]'
          : diff < 0
          ? 'text-[var(--burgundy-700)]'
          : 'text-[var(--ink-muted)]'
      }`}
    >
      {sign}
      {diff}
      {unit} ({sign}
      {pct}% vs periode lalu)
    </span>
  );
}

function PeriodMetricCard({
  label,
  value,
  currentNum,
  previousNum,
  unit,
  targetHint,
}: {
  label: string;
  value: string;
  currentNum: number;
  previousNum: number;
  unit?: string;
  targetHint?: string;
}) {
  return (
    <div className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 space-y-1">
      <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">{label}</p>
      <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
        {value}
      </p>
      <DeltaLabel current={currentNum} previous={previousNum} unit={unit} />
      {targetHint ? (
        <p className="text-[11px] text-[var(--ink-secondary)]">{targetHint}</p>
      ) : null}
    </div>
  );
}

export function AnalyticsClient({ overview }: AnalyticsClientProps) {
  const router = useRouter();
  const [periodTab, setPeriodTab] = React.useState<'weekly' | 'monthly'>('weekly');
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [savingReview, setSavingReview] = React.useState(false);

  const activeMetrics: PeriodMetrics =
    periodTab === 'weekly' ? overview.weekly : overview.monthly;
  const compareMetrics: PeriodMetrics =
    periodTab === 'weekly' ? overview.previousWeek : overview.previousMonth;

  const existingWeekly = overview.weeklyReviews.find(
    (r) => r.week_start_date === overview.weekly.startDate
  );
  const existingMonthly = overview.monthlyReviews.find(
    (r) => r.month_start_date === overview.monthly.startDate
  );

  // Weekly Review Form
  const [wWins, setWWins] = React.useState(existingWeekly?.wins ?? '');
  const [wChallenges, setWChallenges] = React.useState(existingWeekly?.challenges ?? '');
  const [wReflection, setWReflection] = React.useState(existingWeekly?.reflection ?? '');
  const [wNextFocus, setWNextFocus] = React.useState(existingWeekly?.next_week_focus ?? '');

  // Monthly Review Form
  const [mHighlights, setMHighlights] = React.useState(existingMonthly?.highlights ?? '');
  const [mLessons, setMLessons] = React.useState(existingMonthly?.lessons_learned ?? '');
  const [mReflection, setMReflection] = React.useState(existingMonthly?.reflection ?? '');
  const [mNextFocus, setMNextFocus] = React.useState(existingMonthly?.next_month_focus ?? '');

  const hasStudyChartData = overview.studyBySubject.some((s) => s.hours > 0);
  const hasTrendChartData = overview.weeklyTrend.some(
    (d) => d.studyMinutes > 0 || d.completedActivities > 0 || d.habitsDone > 0
  );

  async function handleSaveWeekly(e: React.FormEvent) {
    e.preventDefault();
    setSavingReview(true);
    setFeedback(null);
    const res = await saveWeeklyReviewAction({
      week_start_date: overview.weekly.startDate,
      week_end_date: overview.weekly.endDate,
      wins: wWins || null,
      challenges: wChallenges || null,
      reflection: wReflection,
      next_week_focus: wNextFocus || null,
      metrics_snapshot: overview.weekly as unknown as Record<string, unknown>,
    });
    setSavingReview(false);
    setFeedback({
      type: res.success ? 'success' : 'error',
      text: res.success ? res.message ?? 'Evaluasi mingguan disimpan.' : res.error,
    });
    router.refresh();
  }

  async function handleSaveMonthly(e: React.FormEvent) {
    e.preventDefault();
    setSavingReview(true);
    setFeedback(null);
    const res = await saveMonthlyReviewAction({
      month_start_date: overview.monthly.startDate,
      highlights: mHighlights || null,
      lessons_learned: mLessons || null,
      reflection: mReflection,
      next_month_focus: mNextFocus || null,
      metrics_snapshot: overview.monthly as unknown as Record<string, unknown>,
    });
    setSavingReview(false);
    setFeedback({
      type: res.success ? 'success' : 'error',
      text: res.success ? res.message ?? 'Evaluasi bulanan disimpan.' : res.error,
    });
    router.refresh();
  }

  const dailyPlanPct =
    overview.daily.activitiesTotal > 0
      ? Math.round(
          (overview.daily.activitiesCompleted / overview.daily.activitiesTotal) * 100
        )
      : null;

  return (
    <div className="space-y-6">
      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-[2px] border px-4 py-2.5 text-xs ${
            feedback.type === 'success'
              ? 'border-[var(--forest-700)]/30 bg-[var(--forest-100)] text-[var(--forest-700)]'
              : 'border-[var(--burgundy-700)]/30 bg-[var(--burgundy-100)] text-[var(--burgundy-700)]'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Ringkasan Hari Ini + Pemilih Periode */}
      <div className="flex flex-col gap-4 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--gold-700)]">
            Batas Periode Analisis
          </p>
          <p className="font-serif text-lg font-semibold text-[var(--navy-900)]">
            {formatShortDate(activeMetrics.startDate)} – {formatShortDate(activeMetrics.endDate)}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Hari ini ({formatShortDate(overview.todayStr)}):{' '}
            {dailyPlanPct !== null
              ? `${dailyPlanPct}% rencana harian selesai (${overview.daily.activitiesCompleted}/${overview.daily.activitiesTotal})`
              : 'Belum ada aktivitas terjadwal hari ini'}
          </p>
        </div>

        <div className="inline-flex rounded-[2px] border border-[var(--border-strong)] p-0.5 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setPeriodTab('weekly')}
            className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              periodTab === 'weekly'
                ? 'bg-[var(--navy-900)] text-white'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            Laporan Mingguan
          </button>
          <button
            type="button"
            onClick={() => setPeriodTab('monthly')}
            className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              periodTab === 'monthly'
                ? 'bg-[var(--navy-900)] text-white'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            Laporan Bulanan
          </button>
        </div>
      </div>

      {/* Grid Metrik Terukur */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <PeriodMetricCard
          label="Aktivitas Selesai"
          value={`${activeMetrics.activitiesCompleted} / ${activeMetrics.activitiesTotal}`}
          currentNum={activeMetrics.activitiesCompleted}
          previousNum={compareMetrics.activitiesCompleted}
        />
        <PeriodMetricCard
          label="Waktu Belajar Terstruktur"
          value={`${formatDurationMinutes(activeMetrics.studyMinutes)} (${activeMetrics.studySessions} sesi)`}
          currentNum={activeMetrics.studyMinutes}
          previousNum={compareMetrics.studyMinutes}
          unit=" mnt"
          targetHint={
            periodTab === 'monthly'
              ? `Target awal: ${overview.settings.monthly_learning_target} sesi/bulan`
              : undefined
          }
        />
        <PeriodMetricCard
          label="Membaca & Perpustakaan"
          value={`${activeMetrics.pagesRead} hlm · ${activeMetrics.booksCompleted} buku`}
          currentNum={activeMetrics.pagesRead}
          previousNum={compareMetrics.pagesRead}
          unit=" hlm"
          targetHint={
            periodTab === 'monthly'
              ? `Target awal: ${overview.settings.monthly_books_target} buku/bulan`
              : undefined
          }
        />
        <PeriodMetricCard
          label="Log Kebiasaan Tuntas"
          value={`${activeMetrics.habitLogsCompleted} catatan`}
          currentNum={activeMetrics.habitLogsCompleted}
          previousNum={compareMetrics.habitLogsCompleted}
        />
        <PeriodMetricCard
          label="Aktivitas Fisik"
          value={`${activeMetrics.physicalSessions} sesi · ${activeMetrics.runningKm} km`}
          currentNum={activeMetrics.physicalSessions}
          previousNum={compareMetrics.physicalSessions}
          targetHint={
            periodTab === 'monthly'
              ? `Target awal: ${overview.settings.monthly_exercise_target} sesi/bulan`
              : `${formatDurationMinutes(activeMetrics.physicalMinutes)} total durasi`
          }
        />
        <PeriodMetricCard
          label="Tulisan & Jurnal"
          value={`${activeMetrics.journalEntries} entri`}
          currentNum={activeMetrics.journalEntries}
          previousNum={compareMetrics.journalEntries}
          targetHint={
            periodTab === 'monthly'
              ? `Target awal: ${overview.settings.monthly_journal_target} entri/bulan`
              : undefined
          }
        />
      </div>

      {/* Grafik Data Nyata */}
      <div className="grid gap-6 lg:grid-cols-2">
        <EditorialPanel
          eyebrow="Akademi Belajar"
          title="Jam Belajar per Bidang (Bulan Ini)"
          subtitle="Hanya menampilkan jam belajar yang benar-benar tercatat."
        >
          {!hasStudyChartData ? (
            <EmptyState
              icon={BarChart3}
              title="Belum ada data sesi belajar bulan ini"
              description="Grafik akan terisi otomatis setelah Anda mencatat sesi belajar di Akademi Belajar."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.studyBySubject} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid stroke="#E3DCCE" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4D5361' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#4D5361' }} unit="j" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #C9BFA9',
                      borderRadius: '2px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="hours" name="Jam Belajar" fill="#14213D" radius={[1, 1, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </EditorialPanel>

        <EditorialPanel
          eyebrow="Ritme Pekan Ini"
          title="Aktivitas Selesai & Kebiasaan Harian"
          subtitle={`${formatShortDate(overview.weekly.startDate)} – ${formatShortDate(overview.weekly.endDate)}`}
        >
          {!hasTrendChartData ? (
            <EmptyState
              icon={BarChart3}
              title="Belum ada aktivitas tercatat pekan ini"
              description="Selesaikan aktivitas jadwal atau catat kebiasaan Anda untuk melihat ritme mingguan."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.weeklyTrend} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid stroke="#E3DCCE" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#4D5361' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4D5361' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #C9BFA9',
                      borderRadius: '2px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="completedActivities" name="Jadwal Selesai" fill="#14213D" radius={[1, 1, 0, 0]} />
                  <Bar dataKey="habitsDone" name="Habit Tuntas" fill="#9E7B42" radius={[1, 1, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </EditorialPanel>
      </div>

      {/* Formulir Evaluasi Mingguan / Bulanan + Arsip Review */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {periodTab === 'weekly' ? (
            <EditorialPanel
              eyebrow="Refleksi Berbasis Bukti"
              title="Evaluasi Mingguan"
              subtitle={`Periode ${formatShortDate(overview.weekly.startDate)} – ${formatShortDate(overview.weekly.endDate)}`}
              action={
                existingWeekly ? (
                  <Badge tone="forest">
                    <CheckCircle2 className="h-3 w-3" />
                    Tersimpan
                  </Badge>
                ) : null
              }
            >
              <form onSubmit={handleSaveWeekly} className="space-y-4">
                <Field label="Pencapaian Utama Pekan Ini" htmlFor="wr-wins">
                  <Textarea
                    id="wr-wins"
                    value={wWins}
                    onChange={(e) => setWWins(e.target.value)}
                    placeholder="Apa kemajuan paling berarti pekan ini?"
                  />
                </Field>
                <Field label="Hambatan & Pelajaran" htmlFor="wr-challenges">
                  <Textarea
                    id="wr-challenges"
                    value={wChallenges}
                    onChange={(e) => setWChallenges(e.target.value)}
                    placeholder="Apa yang membuat agenda tertunda atau energi terkuras?"
                  />
                </Field>
                <Field label="Refleksi Terstruktur" htmlFor="wr-reflection" required>
                  <Textarea
                    id="wr-reflection"
                    rows={4}
                    value={wReflection}
                    onChange={(e) => setWReflection(e.target.value)}
                    placeholder="Tinjau data di atas dan simpulkan kondisi perkembangan Anda pekan ini..."
                    required
                  />
                </Field>
                <Field label="Fokus Pekan Depan" htmlFor="wr-next">
                  <Textarea
                    id="wr-next"
                    value={wNextFocus}
                    onChange={(e) => setWNextFocus(e.target.value)}
                  />
                </Field>
                <Button type="submit" loading={savingReview}>
                  Simpan Evaluasi Mingguan
                </Button>
              </form>
            </EditorialPanel>
          ) : (
            <EditorialPanel
              eyebrow="Refleksi Bulanan"
              title="Evaluasi Bulanan"
              subtitle={`Periode mulai ${formatShortDate(overview.monthly.startDate)}`}
              action={
                existingMonthly ? (
                  <Badge tone="forest">
                    <CheckCircle2 className="h-3 w-3" />
                    Tersimpan
                  </Badge>
                ) : null
              }
            >
              <form onSubmit={handleSaveMonthly} className="space-y-4">
                <Field label="Sorotan Bulan Ini" htmlFor="mr-highlights">
                  <Textarea
                    id="mr-highlights"
                    value={mHighlights}
                    onChange={(e) => setMHighlights(e.target.value)}
                  />
                </Field>
                <Field label="Pelajaran Penting" htmlFor="mr-lessons">
                  <Textarea
                    id="mr-lessons"
                    value={mLessons}
                    onChange={(e) => setMLessons(e.target.value)}
                  />
                </Field>
                <Field label="Refleksi Bulanan" htmlFor="mr-reflection" required>
                  <Textarea
                    id="mr-reflection"
                    rows={4}
                    value={mReflection}
                    onChange={(e) => setMReflection(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Arah Bulan Berikutnya" htmlFor="mr-next">
                  <Textarea
                    id="mr-next"
                    value={mNextFocus}
                    onChange={(e) => setMNextFocus(e.target.value)}
                  />
                </Field>
                <Button type="submit" loading={savingReview}>
                  Simpan Evaluasi Bulanan
                </Button>
              </form>
            </EditorialPanel>
          )}
        </div>

        {/* Arsip Evaluasi */}
        <div className="lg:col-span-5">
          <EditorialPanel
            eyebrow="Arsip Evaluasi"
            title={periodTab === 'weekly' ? 'Riwayat Mingguan' : 'Riwayat Bulanan'}
          >
            {periodTab === 'weekly' ? (
              overview.weeklyReviews.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="Belum ada evaluasi mingguan"
                  description="Tulis evaluasi pertama Anda untuk membangun jejak perkembangan jangka panjang."
                />
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {overview.weeklyReviews.map((rev) => (
                    <li key={rev.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                      <p className="font-mono text-xs text-[var(--gold-700)] tabular-nums">
                        {formatShortDate(rev.week_start_date)} – {formatShortDate(rev.week_end_date)}
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--ink-primary)] line-clamp-3">
                        {rev.reflection}
                      </p>
                      {rev.next_week_focus ? (
                        <p className="text-[11px] text-[var(--ink-secondary)]">
                          Fokus berikutnya: {rev.next_week_focus}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )
            ) : overview.monthlyReviews.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="Belum ada evaluasi bulanan"
                description="Simpan evaluasi bulanan untuk merekam sintesis perkembangan tiap bulan."
              />
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {overview.monthlyReviews.map((rev) => (
                  <li key={rev.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <p className="font-mono text-xs text-[var(--gold-700)] tabular-nums">
                      Bulan {formatShortDate(rev.month_start_date)}
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--ink-primary)] line-clamp-3">
                      {rev.reflection}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </EditorialPanel>
        </div>
      </div>
    </div>
  );
}

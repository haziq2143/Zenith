'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { EditorialPanel } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { formatShortDate } from '@/lib/dates/timezone';
import type { DailyActivityTrendDatum, SubjectHoursDatum } from '../service';

interface AnalyticsChartsProps {
  studyBySubject: SubjectHoursDatum[];
  weeklyTrend: DailyActivityTrendDatum[];
  weekStartDate: string;
  weekEndDate: string;
}

export function AnalyticsCharts({
  studyBySubject,
  weeklyTrend,
  weekStartDate,
  weekEndDate,
}: AnalyticsChartsProps) {
  const hasStudyChartData = studyBySubject.some((s) => s.hours > 0);
  const hasTrendChartData = weeklyTrend.some(
    (d) => d.studyMinutes > 0 || d.completedActivities > 0 || d.habitsDone > 0
  );

  return (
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
              <BarChart
                data={studyBySubject}
                margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
              >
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
        subtitle={`${formatShortDate(weekStartDate)} – ${formatShortDate(weekEndDate)}`}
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
              <BarChart
                data={weeklyTrend}
                margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
              >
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
                <Bar
                  dataKey="completedActivities"
                  name="Jadwal Selesai"
                  fill="#14213D"
                  radius={[1, 1, 0, 0]}
                />
                <Bar
                  dataKey="habitsDone"
                  name="Habit Tuntas"
                  fill="#9E7B42"
                  radius={[1, 1, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </EditorialPanel>
    </div>
  );
}

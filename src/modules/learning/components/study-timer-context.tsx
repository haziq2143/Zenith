'use client';

import * as React from 'react';
import { getLocalDateString } from '@/lib/dates/timezone';

export type TimerMode = 'stopwatch' | 'pomodoro_25' | 'pomodoro_50';

export interface StoredTimerState {
  status: 'idle' | 'running' | 'paused';
  mode: TimerMode;
  subjectId: string;
  subjectName: string;
  startedAtMs: number | null;
  accumulatedMs: number;
  targetSeconds: number | null;
  startedDateStr: string;
}

const STORAGE_KEY = 'zenith_study_timer_v1';
const TIMER_EVENT = 'zenith-study-timer-updated';

const DEFAULT_STATE: StoredTimerState = {
  status: 'idle',
  mode: 'stopwatch',
  subjectId: '',
  subjectName: '',
  startedAtMs: null,
  accumulatedMs: 0,
  targetSeconds: null,
  startedDateStr: '',
};

let cachedRaw: string | null = null;
let cachedParsed: StoredTimerState = DEFAULT_STATE;

function getClientSnapshot(): StoredTimerState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedParsed = DEFAULT_STATE;
      return DEFAULT_STATE;
    }
    if (raw === cachedRaw) return cachedParsed;
    const parsed = JSON.parse(raw) as Partial<StoredTimerState>;
    if (!parsed || !parsed.status || parsed.status === 'idle') {
      cachedRaw = raw;
      cachedParsed = DEFAULT_STATE;
      return DEFAULT_STATE;
    }
    cachedRaw = raw;
    cachedParsed = { ...DEFAULT_STATE, ...parsed };
    return cachedParsed;
  } catch {
    return DEFAULT_STATE;
  }
}

function getServerSnapshot(): StoredTimerState {
  return DEFAULT_STATE;
}

function subscribeTimer(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(TIMER_EVENT, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(TIMER_EVENT, callback);
  };
}

function writeStoredTimer(next: StoredTimerState) {
  if (typeof window === 'undefined') return;
  if (next.status === 'idle') {
    window.localStorage.removeItem(STORAGE_KEY);
    cachedRaw = null;
    cachedParsed = DEFAULT_STATE;
  } else {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedParsed = next;
  }
  window.dispatchEvent(new Event(TIMER_EVENT));
}

interface StudyTimerContextValue {
  timer: StoredTimerState;
  elapsedSeconds: number;
  remainingSeconds: number | null;
  isFinishedCountdown: boolean;
  saveModalOpen: boolean;
  setSaveModalOpen: (open: boolean) => void;
  subjects: Array<{ id: string; name: string }>;
  timezone: string;
  startTimer: (params: {
    subjectId: string;
    subjectName: string;
    mode?: TimerMode;
  }) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  resetTimer: () => void;
}

const StudyTimerContext = React.createContext<StudyTimerContextValue | null>(null);

export function StudyTimerProvider({
  subjects,
  timezone,
  children,
}: {
  subjects: Array<{ id: string; name: string }>;
  timezone: string;
  children: React.ReactNode;
}) {
  const timer = React.useSyncExternalStore(
    subscribeTimer,
    getClientSnapshot,
    getServerSnapshot
  );
  const [nowMs, setNowMs] = React.useState<number>(() => Date.now());
  const [saveModalOpen, setSaveModalOpen] = React.useState(false);

  // Tick hanya saat timer running
  React.useEffect(() => {
    if (timer.status !== 'running') return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer.status]);

  const elapsedMs =
    timer.status === 'idle'
      ? 0
      : timer.accumulatedMs +
        (timer.status === 'running' && timer.startedAtMs
          ? Math.max(0, nowMs - timer.startedAtMs)
          : 0);

  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const remainingSeconds =
    timer.targetSeconds !== null
      ? Math.max(0, timer.targetSeconds - elapsedSeconds)
      : null;
  const isFinishedCountdown =
    timer.targetSeconds !== null && remainingSeconds === 0 && timer.status !== 'idle';

  const startTimer = React.useCallback(
    ({
      subjectId,
      subjectName,
      mode = 'stopwatch',
    }: {
      subjectId: string;
      subjectName: string;
      mode?: TimerMode;
    }) => {
      const now = Date.now();
      const targetSeconds =
        mode === 'pomodoro_25' ? 25 * 60 : mode === 'pomodoro_50' ? 50 * 60 : null;
      setNowMs(now);
      writeStoredTimer({
        status: 'running',
        mode,
        subjectId,
        subjectName,
        startedAtMs: now,
        accumulatedMs: 0,
        targetSeconds,
        startedDateStr: getLocalDateString(timezone),
      });
    },
    [timezone]
  );

  const pauseTimer = React.useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    const prev = getClientSnapshot();
    if (prev.status !== 'running' || !prev.startedAtMs) return;
    writeStoredTimer({
      ...prev,
      status: 'paused',
      accumulatedMs: prev.accumulatedMs + Math.max(0, now - prev.startedAtMs),
      startedAtMs: null,
    });
  }, []);

  const resumeTimer = React.useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    const prev = getClientSnapshot();
    if (prev.status !== 'paused') return;
    writeStoredTimer({
      ...prev,
      status: 'running',
      startedAtMs: now,
    });
  }, []);

  const resetTimer = React.useCallback(() => {
    setSaveModalOpen(false);
    writeStoredTimer(DEFAULT_STATE);
  }, []);

  return (
    <StudyTimerContext.Provider
      value={{
        timer,
        elapsedSeconds,
        remainingSeconds,
        isFinishedCountdown,
        saveModalOpen,
        setSaveModalOpen,
        subjects,
        timezone,
        startTimer,
        pauseTimer,
        resumeTimer,
        resetTimer,
      }}
    >
      {children}
    </StudyTimerContext.Provider>
  );
}

export function useStudyTimer() {
  const ctx = React.useContext(StudyTimerContext);
  if (!ctx) {
    throw new Error('useStudyTimer harus digunakan di dalam StudyTimerProvider.');
  }
  return ctx;
}

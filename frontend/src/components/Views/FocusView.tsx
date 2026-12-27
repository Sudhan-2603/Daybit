import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause, RotateCcw, Maximize2, Minimize2, Clock, CheckCircle2 } from 'lucide-react';
import type { Task } from '../../types';
import type { FocusSession } from '../../services/productivityStore';
import { getTodayKey, uid } from '../../services/productivityStore';

interface FocusViewProps {
  tasks: Task[];
  sessions: FocusSession[];
  onLogSession: (session: FocusSession) => void;
}

type FocusModeType = 'focus' | 'short-break' | 'long-break' | 'stopwatch';

const playCompletionTone = () => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.8);
  } catch {
    // ignore audio block
  }
};

export const FocusView: React.FC<FocusViewProps> = ({ tasks, sessions, onLogSession }) => {
  const [mode, setMode] = useState<FocusModeType>('focus');
  const [focusMins, setFocusMins] = useState(25);
  const [shortBreakMins, setShortBreakMins] = useState(5);
  const [longBreakMins, setLongBreakMins] = useState(15);
  const [linkedTaskId, setLinkedTaskId] = useState<string>('');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const getModeDuration = (m: FocusModeType) => {
    if (m === 'focus') return focusMins * 60;
    if (m === 'short-break') return shortBreakMins * 60;
    if (m === 'long-break') return longBreakMins * 60;
    return 0;
  };

  const switchMode = (m: FocusModeType) => {
    setRunning(false);
    setMode(m);
    if (m === 'stopwatch') {
      setElapsedSeconds(0);
    } else {
      setSecondsLeft(getModeDuration(m));
    }
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (mode === 'stopwatch') {
        setElapsedSeconds((s) => s + 1);
      } else {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setRunning(false);
            playCompletionTone();
            const task = tasks.find((t) => t.id === linkedTaskId);
            onLogSession({
              id: uid('focus'),
              taskId: task?.id || null,
              taskName: task?.name || null,
              mode,
              durationMinutes: mode === 'focus' ? focusMins : mode === 'short-break' ? shortBreakMins : longBreakMins,
              completedAt: new Date().toISOString(),
            });
            // Auto switch to break after focus
            const nextMode: FocusModeType = mode === 'focus' ? 'short-break' : 'focus';
            setMode(nextMode);
            return nextMode === 'focus' ? focusMins * 60 : shortBreakMins * 60;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, focusMins, shortBreakMins, longBreakMins, linkedTaskId, tasks, onLogSession]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const todayKey = getTodayKey();
  const todayMinutes = useMemo(
    () =>
      sessions
        .filter((s) => s.completedAt.slice(0, 10) === todayKey && s.mode !== 'short-break' && s.mode !== 'long-break')
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [sessions, todayKey]
  );

  const weekMinutes = useMemo(() => {
    const cutoff = Date.now() - 7 * 86400000;
    return sessions
      .filter((s) => new Date(s.completedAt).getTime() >= cutoff && s.mode !== 'short-break' && s.mode !== 'long-break')
      .reduce((sum, s) => sum + s.durationMinutes, 0);
  }, [sessions]);

  const displayTime = mode === 'stopwatch' ? formatTime(elapsedSeconds) : formatTime(secondsLeft);

  const handleSaveStopwatch = () => {
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    const task = tasks.find((t) => t.id === linkedTaskId);
    onLogSession({
      id: uid('focus'),
      taskId: task?.id || null,
      taskName: task?.name || null,
      mode: 'stopwatch',
      durationMinutes: mins,
      completedAt: new Date().toISOString(),
    });
    setRunning(false);
    setElapsedSeconds(0);
  };

  return (
    <div
      ref={containerRef}
      className={`max-w-[1000px] mx-auto w-full px-4 sm:px-6 py-6 space-y-6 animate-module-enter ${
        isFullscreen ? 'bg-white dark:bg-black flex flex-col justify-center min-h-screen' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-black dark:text-white">Focus Mode</h1>
          <p className="text-xs text-zinc-500 mt-1">Pomodoro timer, stopwatch, and task-linked deep work sessions.</p>
        </div>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:text-black dark:hover:text-white"
          title="Toggle fullscreen"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Main Timer Card */}
      <div className="p-8 sm:p-12 rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col items-center text-center shadow-xs">
        <div className="w-full max-w-md inline-flex flex-nowrap justify-between gap-0.5 sm:gap-1 p-1 rounded-full bg-zinc-100 dark:bg-zinc-800 mb-6 sm:mb-8 overflow-x-auto no-scrollbar">
          {([
            ['focus', 'Focus'],
            ['short-break', 'Short'],
            ['long-break', 'Long'],
            ['stopwatch', 'Stopwatch'],
          ] as [FocusModeType, string][]).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`flex-1 whitespace-nowrap px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all ${
                mode === m
                  ? 'bg-black text-white dark:bg-white dark:text-black shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="text-6xl sm:text-8xl font-extrabold tracking-tight tabular-nums text-black dark:text-white select-none">
          {displayTime}
        </div>

        {/* Linked Task */}
        <select
          value={linkedTaskId}
          onChange={(e) => setLinkedTaskId(e.target.value)}
          className="mt-6 w-full max-w-xs px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs text-black dark:text-white focus:outline-none"
        >
          <option value="">Link to a task (optional)</option>
          {tasks
            .filter((t) => t.status !== 'Complete')
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
        </select>

        {/* Controls */}
        <div className="mt-8 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-black text-white dark:bg-white dark:text-black text-sm font-semibold hover:opacity-90 active:scale-95 transition-all"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{running ? 'Pause' : 'Start'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRunning(false);
              if (mode === 'stopwatch') setElapsedSeconds(0);
              else setSecondsLeft(getModeDuration(mode));
            }}
            className="p-3 rounded-full border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {mode === 'stopwatch' && elapsedSeconds >= 10 && (
            <button
              type="button"
              onClick={handleSaveStopwatch}
              className="px-4 py-3 rounded-full bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold hover:bg-zinc-200 dark:hover:bg-zinc-700"
            >
              Log Session
            </button>
          )}
        </div>

        {/* Custom Durations — single line on all viewports */}
        {mode !== 'stopwatch' && (
          <div className="mt-7 pt-5 border-t border-zinc-100 dark:border-zinc-800 w-full flex flex-nowrap items-center justify-center gap-2 sm:gap-5 text-[11px] sm:text-xs text-zinc-500">
            <label className="flex items-center gap-1 whitespace-nowrap">
              <span>Focus</span>
              <input
                type="number"
                min={1}
                max={120}
                value={focusMins}
                onChange={(e) => {
                  const v = Math.max(1, Number(e.target.value) || 25);
                  setFocusMins(v);
                  if (mode === 'focus' && !running) setSecondsLeft(v * 60);
                }}
                className="w-11 sm:w-14 px-1.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-black dark:text-white text-center"
              />
              <span>m</span>
            </label>
            <label className="flex items-center gap-1 whitespace-nowrap">
              <span>Short</span>
              <input
                type="number"
                min={1}
                max={30}
                value={shortBreakMins}
                onChange={(e) => {
                  const v = Math.max(1, Number(e.target.value) || 5);
                  setShortBreakMins(v);
                  if (mode === 'short-break' && !running) setSecondsLeft(v * 60);
                }}
                className="w-11 sm:w-14 px-1.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-black dark:text-white text-center"
              />
              <span>m</span>
            </label>
            <label className="flex items-center gap-1 whitespace-nowrap">
              <span>Long</span>
              <input
                type="number"
                min={1}
                max={60}
                value={longBreakMins}
                onChange={(e) => {
                  const v = Math.max(1, Number(e.target.value) || 15);
                  setLongBreakMins(v);
                  if (mode === 'long-break' && !running) setSecondsLeft(v * 60);
                }}
                className="w-11 sm:w-14 px-1.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-black dark:text-white text-center"
              />
              <span>m</span>
            </label>
          </div>
        )}
      </div>

      {/* Stats: Today (left) | Last 7 Days (center) | Sessions Logged (right) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="p-3 sm:p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-left">
          <div className="flex items-center gap-1 text-[10px] sm:text-xs text-zinc-500">
            <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="truncate">Today</span>
          </div>
          <p className="mt-1 text-base sm:text-2xl font-bold text-black dark:text-white tabular-nums">{todayMinutes}m</p>
        </div>
        <div className="p-3 sm:p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] sm:text-xs text-zinc-500">
            <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="truncate">Last 7 Days</span>
          </div>
          <p className="mt-1 text-base sm:text-2xl font-bold text-black dark:text-white tabular-nums">{weekMinutes}m</p>
        </div>
        <div className="p-3 sm:p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-right">
          <div className="flex items-center justify-end gap-1 text-[10px] sm:text-xs text-zinc-500">
            <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="truncate">Sessions</span>
          </div>
          <p className="mt-1 text-base sm:text-2xl font-bold text-black dark:text-white tabular-nums">{sessions.length}</p>
        </div>
      </div>

      {sessions.length > 0 && (
        <div className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <h2 className="text-sm font-bold text-black dark:text-white mb-3">Recent Sessions</h2>
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {sessions.slice(0, 12).map((s) => (
              <div key={s.id} className="flex items-center justify-between text-xs py-1.5 border-b border-zinc-100 dark:border-zinc-800/80 last:border-0">
                <div>
                  <span className="font-semibold text-black dark:text-white">{s.taskName || 'Focus session'}</span>
                  <span className="ml-2 text-[10px] uppercase text-zinc-400">{s.mode}</span>
                </div>
                <span className="text-zinc-500 tabular-nums">{s.durationMinutes} min</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

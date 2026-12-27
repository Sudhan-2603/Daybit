import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  Plus,
  Flame,
  Timer,
  Calendar,
  ArrowRight,
  Mic,
  MicOff,
  Sparkles,
} from 'lucide-react';
import type { Task, User } from '../../types';
import type { Habit, FocusSession, TaskMeta } from '../../services/productivityStore';
import { getTodayKey, getDateOffsetKey } from '../../services/productivityStore';
import { HabitIcon } from '../HabitIcon';

interface MyDayViewProps {
  user: User | null;
  tasks: Task[];
  habits: Habit[];
  focusSessions: FocusSession[];
  taskMeta: Record<string, TaskMeta>;
  onQuickAddTask: (name: string) => void;
  onToggleComplete: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onToggleHabitToday: (habitId: string) => void;
  onOpenFocus: () => void;
  onOpenHabits: () => void;
  onOpenAssistant: () => void;
}

export const MyDayView: React.FC<MyDayViewProps> = ({
  user,
  tasks,
  habits,
  focusSessions,
  taskMeta,
  onQuickAddTask,
  onToggleComplete,
  onEditTask,
  onToggleHabitToday,
  onOpenFocus,
  onOpenHabits,
  onOpenAssistant,
}) => {
  const [quickTitle, setQuickTitle] = useState('');
  const [listening, setListening] = useState(false);

  const now = new Date();
  const todayKey = getTodayKey(now);
  const tomorrowKey = getDateOffsetKey(1);

  const greeting = useMemo(() => {
    const h = now.getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, [now]);

  const userName = user?.email ? user.email.split('@')[0] : 'there';

  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const todayTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (!t.due_at) return false;
      return t.due_at.slice(0, 10) === todayKey;
    });
  }, [tasks, todayKey]);

  const overdueTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (t.status === 'Complete' || !t.due_at) return false;
      return t.due_at.slice(0, 10) < todayKey;
    });
  }, [tasks, todayKey]);

  const tomorrowTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (!t.due_at) return false;
      return t.due_at.slice(0, 10) === tomorrowKey;
    });
  }, [tasks, tomorrowKey]);

  const completedToday = todayTasks.filter((t) => t.status === 'Complete').length;
  const totalToday = todayTasks.length;
  const progressPct = totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0;

  const topPriorities = useMemo(() => {
    const weight: Record<string, number> = { Urgent: 4, High: 3, Medium: 2, Low: 1 };
    return [...tasks]
      .filter((t) => t.status !== 'Complete')
      .sort((a, b) => {
        const pa = weight[taskMeta[a.id]?.priority || 'Medium'] || 2;
        const pb = weight[taskMeta[b.id]?.priority || 'Medium'] || 2;
        if (pb !== pa) return pb - pa;
        const da = a.due_at || '9999-12-31';
        const db = b.due_at || '9999-12-31';
        return da.localeCompare(db);
      })
      .slice(0, 3);
  }, [tasks, taskMeta]);

  const todayFocusMinutes = useMemo(() => {
    return focusSessions
      .filter((s) => s.completedAt.slice(0, 10) === todayKey && s.mode !== 'short-break' && s.mode !== 'long-break')
      .reduce((sum, s) => sum + s.durationMinutes, 0);
  }, [focusSessions, todayKey]);

  const completedHabitsToday = habits.filter((h) => h.completedDates.includes(todayKey)).length;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    onQuickAddTask(trimmed);
    setQuickTitle('');
  };

  const handleVoiceCapture = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListening(true);
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) setQuickTitle((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const supportsVoice =
    typeof window !== 'undefined' &&
    Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  return (
    <div className="max-w-[1280px] mx-auto w-full px-4 sm:px-6 py-6 space-y-6 animate-module-enter">
      {/* Header Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {dateLabel}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-black dark:text-white">
            {greeting}, {userName}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenFocus}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
          >
            <Timer className="w-3.5 h-3.5" />
            <span>Start Focus</span>
          </button>
          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Plan with AI</span>
          </button>
        </div>
      </div>

      {/* Quick Add Bar */}
      <form
        onSubmit={handleQuickAdd}
        className="flex items-center gap-2 p-2 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs"
      >
        <Plus className="w-4 h-4 text-zinc-400 ml-2 shrink-0" />
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Add a task for today..."
          className="flex-1 bg-transparent py-1.5 text-sm text-black dark:text-white placeholder:text-zinc-400 focus:outline-none"
        />
        {supportsVoice && (
          <button
            type="button"
            onClick={handleVoiceCapture}
            title="Voice-to-task"
            className={`p-2 rounded-xl transition-colors ${
              listening
                ? 'bg-rose-500 text-white animate-pulse'
                : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        )}
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold hover:opacity-90 transition-opacity"
        >
          Add
        </button>
      </form>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Today&apos;s Tasks</span>
            <Calendar className="w-4 h-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-black dark:text-white">{totalToday}</p>
          <p className="text-[11px] text-zinc-400 mt-0.5">{completedToday} completed</p>
        </div>

        <div className="p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Overdue</span>
            <AlertCircle className={`w-4 h-4 ${overdueTasks.length > 0 ? 'text-rose-500' : ''}`} />
          </div>
          <p className={`mt-2 text-2xl font-bold ${overdueTasks.length > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-black dark:text-white'}`}>
            {overdueTasks.length}
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">Needs attention</p>
        </div>

        <div className="p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Focus Time</span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-black dark:text-white">{todayFocusMinutes}m</p>
          <p className="text-[11px] text-zinc-400 mt-0.5">Logged today</p>
        </div>

        <div className="p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Habits</span>
            <Flame className="w-4 h-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-black dark:text-white">
            {completedHabitsToday}/{habits.length}
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">Done today</p>
        </div>
      </div>

      {/* Daily Progress Bar */}
      <div className="p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="flex items-center justify-between text-xs font-semibold mb-2">
          <span className="text-zinc-700 dark:text-zinc-300">Daily Progress</span>
          <span className="text-black dark:text-white">{progressPct}%</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-black dark:bg-white transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Top 3 Priorities + Schedule */}
        <div className="lg:col-span-2 space-y-5">
          <section className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <h2 className="text-sm font-bold text-black dark:text-white mb-3">Top 3 Priorities</h2>
            {topPriorities.length === 0 ? (
              <p className="text-xs text-zinc-400 py-4 text-center">All caught up! Add a task above to plan your day.</p>
            ) : (
              <div className="space-y-2">
                {topPriorities.map((task, idx) => {
                  const priority = taskMeta[task.id]?.priority || 'Medium';
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => onToggleComplete(task)}
                          className="text-zinc-400 hover:text-black dark:hover:text-white shrink-0"
                        >
                          {task.status === 'Complete' ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className="text-left min-w-0"
                        >
                          <p className="text-sm font-semibold text-black dark:text-white truncate">
                            <span className="text-zinc-400 mr-1.5">#{idx + 1}</span>
                            {task.name}
                          </p>
                          <p className="text-[11px] text-zinc-500">{task.place} · {task.status}</p>
                        </button>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          priority === 'Urgent'
                            ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300'
                            : priority === 'High'
                              ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300'
                              : 'border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                        }`}
                      >
                        {priority}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Today's Timeline */}
          <section className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <h2 className="text-sm font-bold text-black dark:text-white mb-3">Today&apos;s Schedule</h2>
            {todayTasks.length === 0 ? (
              <p className="text-xs text-zinc-400 py-4 text-center">No tasks scheduled specifically for today yet.</p>
            ) : (
              <div className="space-y-2.5">
                {todayTasks.map((task) => {
                  const time = task.due_at && task.due_at.includes('T')
                    ? new Date(task.due_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : 'Anytime';
                  return (
                    <div
                      key={task.id}
                      onClick={() => onEditTask(task)}
                      className="flex items-center gap-3 p-2.5 rounded-xl cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                    >
                      <span className="w-16 shrink-0 text-[11px] font-semibold text-zinc-400 tabular-nums">
                        {time}
                      </span>
                      <div className="w-1.5 h-1.5 rounded-full bg-black dark:bg-white shrink-0" />
                      <span className={`text-xs font-medium flex-1 truncate ${task.status === 'Complete' ? 'line-through text-zinc-400' : 'text-zinc-800 dark:text-zinc-200'}`}>
                        {task.name}
                      </span>
                      <span className="text-[10px] text-zinc-400">{taskMeta[task.id]?.estimatedMinutes || 30}m</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right: Habit Checklist + Tomorrow Preview */}
        <div className="space-y-5">
          <section className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-black dark:text-white">Daily Habits</h2>
              <button
                type="button"
                onClick={onOpenHabits}
                className="text-[11px] font-semibold text-zinc-500 hover:text-black dark:hover:text-white flex items-center gap-1"
              >
                <span>Manage</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            {habits.length === 0 ? (
              <p className="text-xs text-zinc-400 py-4 text-center">No habits yet. Create your first habit to build streaks.</p>
            ) : (
              <div className="space-y-2">
                {habits.map((habit) => {
                  const done = habit.completedDates.includes(todayKey);
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => onToggleHabitToday(habit.id)}
                      className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-xl border text-left transition-colors ${
                        done
                          ? 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60'
                          : 'border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <HabitIcon name={habit.icon} className="w-4 h-4 shrink-0" color={habit.color} />
                        <span className={`text-xs font-medium truncate ${done ? 'line-through text-zinc-400' : 'text-black dark:text-white'}`}>
                          {habit.name}
                        </span>
                      </span>
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-300 dark:text-zinc-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <h2 className="text-sm font-bold text-black dark:text-white mb-3">Tomorrow&apos;s Preview</h2>
            {tomorrowTasks.length === 0 ? (
              <p className="text-xs text-zinc-400 py-3 text-center">Nothing scheduled for tomorrow yet.</p>
            ) : (
              <div className="space-y-2">
                {tomorrowTasks.slice(0, 5).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onEditTask(task)}
                    className="w-full text-left px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 truncate">{task.name}</p>
                    <p className="text-[10px] text-zinc-400">{task.place}</p>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

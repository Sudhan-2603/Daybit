import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calculator, CalendarDays, CheckCircle2, Clock3, ListTodo, RotateCcw } from 'lucide-react';
import type { DashboardStats, Task, User } from '../../types';

interface DashboardViewProps {
  stats: DashboardStats | null;
  tasks: Task[];
  user?: User | null;
  onRefresh: () => void;
  onOpenCalendar?: () => void;
  onOpenCalculator?: () => void;
}
const panel = 'rounded-2xl border border-zinc-200/80 bg-white/75 shadow-sm backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/65';

const toDateKey = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getContributionLevelClass = (count: number, isLoggedInDay = false) => {
  if (count <= 0) {
    if (isLoggedInDay) {
      return 'bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-300/80 dark:border-emerald-800/80';
    }
    return 'bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800/80';
  }
  if (count === 1) {
    return 'bg-[#9be9a8] dark:bg-[#0e4429] border border-[#84d993] dark:border-[#165937]';
  }
  if (count === 2) {
    return 'bg-[#40c463] dark:bg-[#006d32] border border-[#34b155] dark:border-[#05823d]';
  }
  if (count === 3) {
    return 'bg-[#30a14e] dark:bg-[#26a641] border border-[#288c42] dark:border-[#32ba4f]';
  }
  return 'bg-[#216e39] dark:bg-[#39d353] border border-[#1b5b2f] dark:border-[#4be364]';
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  tasks,
  user,
  onRefresh,
  onOpenCalendar,
  onOpenCalculator,
}) => {
  const [hoveredCell, setHoveredCell] = useState<{ key: string; count: number; label: string; isLoggedInDay?: boolean } | null>(null);

  const [today] = useState(() => new Date());
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDate = today.getDate();
  const todayKey = toDateKey(today);
  const isOfflineSession = Boolean(
    user?.id?.startsWith('local_') || user?.email?.endsWith('.local')
  );
  const isLoggedIn = Boolean(user?.id) && !isOfflineSession;

  // Record & load login dates for the authenticated user
  const loginDates = useMemo(() => {
    if (!user?.id) return [];
    const storageKey = `daybit.login_dates.${user.id}`;
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed: string[] = raw ? JSON.parse(raw) : [];
      const next = Array.isArray(parsed) ? [...parsed] : [];
      if (!next.includes(todayKey)) {
        next.push(todayKey);
      }
      return next;
    } catch {
      return [todayKey];
    }
  }, [user?.id, todayKey]);

  useEffect(() => {
    if (!user?.id || loginDates.length === 0) return;
    try {
      localStorage.setItem(`daybit.login_dates.${user.id}`, JSON.stringify(loginDates));
    } catch {}
  }, [user?.id, loginDates]);
  const dayStart = new Date(todayYear, todayMonth, todayDate).getTime();
  const complete = tasks.filter((task) => task.status === 'Complete');
  const active = tasks.filter((task) => task.status !== 'Complete');
  const overdue = active.filter((task) => task.due_at && new Date(task.due_at).getTime() < dayStart);
  const noDueDate = tasks.filter((task) => !task.due_at);

  const weekStart = new Date(today);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekDays = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + index);
    const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
    return { date, label: dayName, day: date.getDate(), today: date.toDateString() === today.toDateString() };
  });

  // Build GitHub-style 52-week contribution heatmap for completed tasks marked by login status
  const { weeks, monthLabels, totalYearCompleted } = useMemo(() => {
    const countsByDay = new Map<string, number>();
    const loginSet = new Set(loginDates);

    if (isLoggedIn) {
      complete.forEach((task) => {
        const raw = task.updated_at || task.created_at;
        if (!raw) return;
        const d = new Date(raw);
        if (isNaN(d.getTime())) return;
        const key = toDateKey(d);
        countsByDay.set(key, (countsByDay.get(key) || 0) + 1);
      });
    }

    const endOfToday = new Date(todayYear, todayMonth, todayDate);
    // Align grid end to the Saturday of the current week
    const endSaturday = new Date(endOfToday);
    endSaturday.setDate(endSaturday.getDate() + (6 - endSaturday.getDay()));

    const totalWeeks = 52;
    const gridStart = new Date(endSaturday);
    gridStart.setDate(gridStart.getDate() - (totalWeeks * 7 - 1));

    const builtWeeks: { key: string; count: number; label: string; isFuture: boolean; isToday: boolean; isLoggedInDay: boolean }[][] = [];
    const builtMonths: { weekIndex: number; label: string }[] = [];
    let lastMonth = -1;
    let yearTotal = 0;

    const currentDayKey = toDateKey(endOfToday);

    for (let w = 0; w < totalWeeks; w++) {
      const weekCol: { key: string; count: number; label: string; isFuture: boolean; isToday: boolean; isLoggedInDay: boolean }[] = [];
      for (let d = 0; d < 7; d++) {
        const cellDate = new Date(gridStart);
        cellDate.setDate(gridStart.getDate() + w * 7 + d);
        const key = toDateKey(cellDate);
        const isFuture = cellDate.getTime() > endOfToday.getTime();
        const count = !isFuture && isLoggedIn ? (countsByDay.get(key) || 0) : 0;
        const isLoggedInDay = !isFuture && isLoggedIn && loginSet.has(key);
        if (!isFuture && isLoggedIn) yearTotal += count;

        if (d === 0 && cellDate.getMonth() !== lastMonth) {
          lastMonth = cellDate.getMonth();
          builtMonths.push({
            weekIndex: w,
            label: cellDate.toLocaleDateString(undefined, { month: 'short' }),
          });
        }

        weekCol.push({
          key,
          count,
          label: cellDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }),
          isFuture,
          isToday: key === currentDayKey,
          isLoggedInDay,
        });
      }
      builtWeeks.push(weekCol);
    }

    return { weeks: builtWeeks, monthLabels: builtMonths, totalYearCompleted: yearTotal };
  }, [complete, todayYear, todayMonth, todayDate, isLoggedIn, loginDates]);

  const dueTasks = tasks.filter((task) => task.due_at && task.status !== 'Complete');
  const upcoming = [...dueTasks].sort((a, b) => new Date(a.due_at!).getTime() - new Date(b.due_at!).getTime()).slice(0, 5);
  const metrics = [
    { title: 'Active tasks', value: active.length, note: `${complete.length} completed`, icon: <ListTodo className="h-4 w-4" />, tint: 'text-sky-700 dark:text-sky-300' },
    { title: 'Overdue tasks', value: overdue.length, note: 'Need attention', icon: <AlertTriangle className="h-4 w-4" />, tint: 'text-rose-700 dark:text-rose-300' },
    { title: 'Completed tasks', value: complete.length, note: `${stats?.completed_percentage.toFixed(0) ?? 0}% completion rate`, icon: <CheckCircle2 className="h-4 w-4" />, tint: 'text-emerald-700 dark:text-emerald-300' },
    { title: 'Without due dates', value: noDueDate.length, note: 'No deadline set', icon: <CalendarDays className="h-4 w-4" />, tint: 'text-amber-700 dark:text-amber-300' },
  ];

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 sm:py-7">
      <header style={{ animationDelay: '0ms' }} className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-module-enter">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">Daybit overview</p>
          <h1 className="mt-1 text-xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-2xl">Dashboard</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenCalendar && (
            <button onClick={onOpenCalendar} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white/70 px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-200 dark:hover:bg-zinc-800">
              <CalendarDays className="h-3.5 w-3.5" />Calendar
            </button>
          )}
          {onOpenCalculator && (
            <button onClick={onOpenCalculator} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white/70 px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-200 dark:hover:bg-zinc-800">
              <Calculator className="h-3.5 w-3.5" />Calculator
            </button>
          )}
          <button onClick={onRefresh} className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white/70 px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-200 dark:hover:bg-zinc-800">
            <RotateCcw className="h-3.5 w-3.5" />Refresh
          </button>
        </div>
      </header>

      {/* Small metric cards arranged left and right vertically (2 columns on mobile) */}
      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        {metrics.map((metric, index) => (
          <article key={metric.title} style={{ animationDelay: `${45 + index * 45}ms` }} className={`${panel} min-w-0 animate-module-enter p-3 sm:p-5`}>
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] sm:text-[11px] font-semibold capitalize text-zinc-500 dark:text-zinc-400 truncate">{metric.title}</span>
              <span className={`flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-900 shrink-0 ${metric.tint}`}>{metric.icon}</span>
            </div>
            <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">{metric.value}</span>
              <span className="text-[10px] text-zinc-500">tasks</span>
            </div>
            <p className="mt-1 text-[9.5px] sm:text-[10px] text-zinc-500 dark:text-zinc-400 truncate">{metric.note}</p>
          </article>
        ))}
      </div>

      <div className="space-y-4">
        {/* Full-width GitHub-Style Tasks Completed Trends */}
        <article style={{ animationDelay: '220ms' }} className={`${panel} animate-module-enter p-4 sm:p-5 w-full`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Tasks completed trends</h2>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                {isLoggedIn ? (
                  <>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">{totalYearCompleted}</span>{' '}
                    {totalYearCompleted === 1 ? 'task' : 'tasks'} completed in the last year ·{' '}
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">{loginDates.length}</span>{' '}
                    {loginDates.length === 1 ? 'login day' : 'login days'}
                  </>
                ) : (
                  'Sign in to mark and sync your completed task trends'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {hoveredCell && (
                <span className="hidden sm:inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/70 px-2.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                  {hoveredCell.count} {hoveredCell.count === 1 ? 'task' : 'tasks'} on {hoveredCell.label}
                  {hoveredCell.isLoggedInDay ? ' · Signed in' : ''}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold border ${
                  isLoggedIn
                    ? 'bg-emerald-50/90 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70'
                    : 'bg-amber-50/90 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${isLoggedIn ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {isLoggedIn
                  ? `Signed in · ${user?.email}`
                  : isOfflineSession
                    ? 'Offline workspace'
                    : 'Guest · Not logged in'}
              </span>
              <span className="rounded-full bg-zinc-100 px-3 py-1 text-[10px] font-medium text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
                52 weeks
              </span>
            </div>
          </div>

          {/* GitHub Contribution Heatmap */}
          <div className="w-full overflow-x-auto pb-2 no-scrollbar">
            <div className="inline-flex flex-col min-w-max">
              {/* Month Labels */}
              <div className="flex items-center mb-1.5 pl-8">
                <div className="relative h-3.5 w-full">
                  {monthLabels.map((m, idx) => (
                    <span
                      key={`${m.label}-${idx}`}
                      style={{ left: `${m.weekIndex * 15}px` }}
                      className="absolute top-0 text-[10px] font-medium text-zinc-400 dark:text-zinc-500"
                    >
                      {m.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Day Labels + Heatmap Columns */}
              <div className="flex items-start gap-2">
                <div className="grid grid-rows-7 gap-[3px] text-[9.5px] font-medium text-zinc-400 dark:text-zinc-500 pr-1 select-none">
                  <span className="h-[12px] leading-[12px]" />
                  <span className="h-[12px] leading-[12px]">Mon</span>
                  <span className="h-[12px] leading-[12px]" />
                  <span className="h-[12px] leading-[12px]">Wed</span>
                  <span className="h-[12px] leading-[12px]" />
                  <span className="h-[12px] leading-[12px]">Fri</span>
                  <span className="h-[12px] leading-[12px]" />
                </div>

                <div className="flex gap-[3px]">
                  {weeks.map((week, wIdx) => (
                    <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                      {week.map((day) => (
                        <div
                          key={day.key}
                          title={
                            day.isFuture
                              ? ''
                              : isLoggedIn
                              ? `${day.count} ${day.count === 1 ? 'task' : 'tasks'} completed on ${day.label}${day.isLoggedInDay ? ' · Signed in' : ''}`
                              : `Sign in to mark trends (${day.label})`
                          }
                          onMouseEnter={() =>
                            !day.isFuture &&
                            setHoveredCell({
                              key: day.key,
                              count: day.count,
                              label: day.label,
                              isLoggedInDay: day.isLoggedInDay,
                            })
                          }
                          onMouseLeave={() => setHoveredCell(null)}
                          className={`w-[12px] h-[12px] rounded-[3px] transition-transform duration-150 ${
                            day.isFuture
                              ? 'opacity-0 pointer-events-none'
                              : `${getContributionLevelClass(day.count, day.isLoggedInDay)} hover:scale-125 hover:z-10 cursor-pointer ${
                                  day.isToday ? 'ring-1 ring-zinc-900 dark:ring-white ring-offset-1 dark:ring-offset-zinc-950' : ''
                                }`
                          }`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* GitHub-style Footer Legend */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-900 text-[10px] text-zinc-500 dark:text-zinc-400">
            <span>
              {hoveredCell
                ? isLoggedIn
                  ? `${hoveredCell.count} ${hoveredCell.count === 1 ? 'task' : 'tasks'} completed on ${hoveredCell.label}${hoveredCell.isLoggedInDay ? ' · Logged in' : ''}`
                  : `Sign in to mark trends (${hoveredCell.label})`
                : isLoggedIn
                ? 'Daily completed task & login activity'
                : 'Sign in to mark your daily completed task trends'}
            </span>
            <div className="flex items-center gap-1.5">
              <span>Less</span>
              {[0, 1, 2, 3, 4].map((lvl) => (
                <span
                  key={lvl}
                  className={`inline-block w-[10px] h-[10px] rounded-[2px] ${getContributionLevelClass(lvl)}`}
                />
              ))}
              <span>More</span>
            </div>
          </div>
        </article>

        {/* Under trends: Left side Tasks calendar and Right side Tasks overview */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 items-start">
          {/* Left Side: Tasks calendar */}
          <article style={{ animationDelay: '280ms' }} className={`${panel} animate-module-enter p-4 sm:p-5 flex flex-col h-full`}>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Tasks calendar</h2>
                <p className="mt-0.5 text-[10px] text-zinc-500">Your next deadlines</p>
              </div>
              <Clock3 className="h-4 w-4 text-zinc-500" />
            </div>
            <div className="mb-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
              {weekDays.map((day) => (
                <div
                  key={day.date.toISOString()}
                  className={`shrink-0 w-11 rounded-xl py-2 text-center transition-all cursor-pointer ${
                    day.today
                      ? 'bg-black text-white dark:bg-white dark:text-black font-bold shadow-xs'
                      : 'bg-zinc-50 text-zinc-500 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span className="block text-[8.5px] uppercase tracking-wider">{day.label}</span>
                  <span className="text-xs font-bold mt-0.5 block">{day.day}</span>
                </div>
              ))}
            </div>
            <div className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
              {upcoming.length ? (
                upcoming.map((task) => (
                  <div key={task.id} className="rounded-xl border border-zinc-100 bg-white/70 p-3 transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700">
                    <p className="line-clamp-1 text-xs font-semibold text-zinc-900 dark:text-white">{task.name}</p>
                    <p className="mt-1 text-[10px] text-zinc-500">
                      {new Date(task.due_at!).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} · {task.status}
                    </p>
                  </div>
                ))
              ) : (
                <p className="rounded-xl bg-zinc-50 p-4 text-xs text-zinc-500 dark:bg-zinc-900/60">No upcoming deadlines.</p>
              )}
            </div>
          </article>

          {/* Right Side: Tasks overview */}
          <article style={{ animationDelay: '340ms' }} className={`${panel} animate-module-enter overflow-hidden p-4 sm:p-5 flex flex-col h-full`}>
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Tasks overview</h2>
                <p className="mt-0.5 text-[10px] text-zinc-500">Latest updates across your workspace</p>
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-500">{tasks.length} total</span>
            </div>
            <div className="overflow-x-auto -mx-4 sm:mx-0 mt-2">
              <table className="w-full min-w-[500px] text-left text-xs">
                <thead className="bg-zinc-50/80 text-[10px] uppercase tracking-wide text-zinc-500 dark:bg-zinc-900/70">
                  <tr>
                    <th className="px-3.5 py-2 font-semibold">Task name</th>
                    <th className="px-3.5 py-2 font-semibold">Place</th>
                    <th className="px-3.5 py-2 font-semibold">Due date</th>
                    <th className="px-3.5 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {tasks.slice(0, 7).map((task) => (
                    <tr key={task.id} className="transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-900/50">
                      <td className="max-w-[180px] truncate px-3.5 py-2.5 font-medium text-zinc-900 dark:text-white">{task.name}</td>
                      <td className="px-3.5 py-2.5 text-zinc-500">{task.place}</td>
                      <td className="px-3.5 py-2.5 text-zinc-500">{task.due_at ? new Date(task.due_at).toLocaleDateString(undefined, { day: '2-digit', month: 'short' }) : '—'}</td>
                      <td className="px-3.5 py-2.5">
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[9.5px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">{task.status}</span>
                      </td>
                    </tr>
                  ))}
                  {!tasks.length && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">No tasks to show yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
